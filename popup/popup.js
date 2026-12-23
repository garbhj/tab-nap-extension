import { isDiscardableTab } from '../shared/tabs.js';

const settings = document.getElementById('settings-btn')
const discardInactiveBtn = document.getElementById('discard-inactive')
const discardAllBtn = document.getElementById('discard-all')
const versionEl = document.getElementById('extension-version')
const manifest = chrome.runtime.getManifest();
if (versionEl) versionEl.textContent = `v${manifest.version}`;

discardAllBtn.addEventListener('click', async () => {
  const activeMemoryTabs = (await chrome.tabs.query({ discarded: false })).filter(isDiscardableTab);
  const tabCount = activeMemoryTabs.length;
  if (!confirm(`Discard all ${tabCount} tabs? You may lose unsaved data.`)) return;

  await chrome.runtime.sendMessage({ type: 'DISCARD_ALL' });
  window.close();
});

discardInactiveBtn.addEventListener('click', async () => {
  if (!confirm(`Discard inactive tabs? You may lose unsaved data.`)) return;

  await chrome.runtime.sendMessage({ type: 'DISCARD_INACTIVE' });
  window.close();
});

settings.addEventListener('click', () => {
  if (chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  } else {
    window.open(chrome.runtime.getURL('options/options.html'));
  }
});
