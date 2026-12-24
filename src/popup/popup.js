import { MessageType } from '../shared/constants.js';
import { getSettings } from '../shared/storage.js';
import { isDiscardableTab, filterInactiveDiscardableTabs } from '../shared/tabs.js';

const settingsBtn = document.getElementById('settings-btn');
const discardInactiveBtn = document.getElementById('discard-inactive');
const discardAllBtn = document.getElementById('discard-all');
const versionEl = document.getElementById('extension-version');

const manifest = chrome.runtime.getManifest();
if (versionEl) versionEl.textContent = `v${manifest.version}`;

// Count tabs eligible for discard, based on the message type
async function countTargets(messageType) {
  if (messageType === MessageType.DISCARD_ALL) {
    const tabs = await chrome.tabs.query({ discarded: false });
    return tabs.filter(isDiscardableTab).length;
  }

  const [settings, tabs] = await Promise.all([
    getSettings(),
    chrome.tabs.query({}),
  ]);
  return filterInactiveDiscardableTabs(tabs, settings).length;
}

function sendDiscard(messageType) {
  chrome.runtime.sendMessage({ type: messageType }).catch((err) => {
    console.error(`Failed to send ${messageType}:`, err);
  });
  window.close();
}

const resetConfirms = [];

// First click arms the button, second click sends discard message. Resets after 3s or blur.
function setupConfirmButton(button, label, messageType) {
  let armed = false;
  let busy = false;  // In case double-click or something triggers twice before first one is processed
  let resetTimer = null;

  function reset() {
    armed = false;
    clearTimeout(resetTimer);
    button.classList.remove('confirming');
    button.textContent = label;
  }

  resetConfirms.push(reset);
  button.addEventListener('blur', reset);

  button.addEventListener('click', async () => {
    if (armed) {
      sendDiscard(messageType);
      return;
    }
    if (busy) return;

    busy = true;
    try {
      const count = await countTargets(messageType);
      resetConfirms.forEach((resetOther) => resetOther());

      if (count === 0) {
        button.textContent = 'No tabs';
        resetTimer = setTimeout(reset, 1500);
        return;
      }

      armed = true;
      button.textContent = `Discard ${count}?`;
      button.classList.add('confirming');
      resetTimer = setTimeout(reset, 3000);
    } finally {
      busy = false;
    }
  });
}

setupConfirmButton(discardInactiveBtn, 'Discard Inactive', MessageType.DISCARD_INACTIVE);
setupConfirmButton(discardAllBtn, 'Discard All', MessageType.DISCARD_ALL);

settingsBtn.addEventListener('click', () => {
  if (chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  } else {
    window.open(chrome.runtime.getURL('options/options.html'));
  }
});
