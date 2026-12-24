import { SETTINGS_SCHEMA } from '../shared/constants.js';
import { getSettings, updateSettings, resetSettings } from '../shared/storage.js';

// DOM elements
const versionEl = document.getElementById('extension-version');
const jumpStrategyEl = document.getElementById('jumpStrategy');
const replaceFaviconModeEl = document.getElementById('replaceFaviconMode');
const sleepingFaviconStyleEl = document.getElementById('sleepingFaviconStyle');
const skipDiscardedEl = document.getElementById('skipDiscarded');
const inactiveMinutesEl = document.getElementById('inactiveMinutes');
const inactiveMinutesRangeEl = document.getElementById('inactiveMinutesRange');
const inactiveMinutesNotchesEl = document.getElementById('inactiveMinutesNotches');
const fallbackUrlsEl = document.getElementById('fallbackUrls');
const resetEl = document.getElementById('reset');
const statusEl = document.getElementById('status');

const manifest = chrome.runtime.getManifest();
if (versionEl) versionEl.textContent = `v${manifest.version}`;

// Setting state
const ENUM_SELECTS = [
  [jumpStrategyEl, 'jumpStrategy'],
  [replaceFaviconModeEl, 'replaceFaviconMode'],
  [sleepingFaviconStyleEl, 'sleepingFaviconStyle'],
];

const inactiveMinutesSchema = SETTINGS_SCHEMA.inactiveMinutes;
const inactiveNotches = inactiveMinutesSchema.notches;
let savedInactiveMinutes = inactiveMinutesSchema.default;
let saveTimer = null;

// Shared UI helpers
function showStatus(message) {
  statusEl.textContent = message;
  statusEl.classList.add('visible');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { 
    statusEl.classList.remove('visible');
  }, 2000);
}

function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours}h` : `${hours}h${remainder}m`;
}

// Inactive cutoff: slider + number field
function nearestNotchIndex(minutes) {
  let nearestIndex = 0;
  let nearestDistance = Infinity;
  inactiveNotches.forEach((notch, index) => {
    const distance = Math.abs(notch - minutes);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });
  return nearestIndex;
}

function clampInactiveMinutes(value) {
  const rounded = Math.round(value);
  return Math.min(inactiveMinutesSchema.max, Math.max(inactiveMinutesSchema.min, rounded));
}

function parseInactiveMinutesInput() {
  const raw = inactiveMinutesEl.value.trim();
  if (raw === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? clampInactiveMinutes(value) : null;
}

function updateRangeAria(minutes) {  // Format: "10 minutes" or "1 minute"
  inactiveMinutesRangeEl.setAttribute('aria-valuetext', `${minutes} minute${minutes === 1 ? '' : 's'}`);
}

function setRangeForMinutes(minutes) {  // Set slider position to match a given minute value
  inactiveMinutesRangeEl.value = String(nearestNotchIndex(minutes));
  updateRangeAria(minutes);
}

function setInactiveControls(minutes) {
  inactiveMinutesEl.value = String(minutes);
  setRangeForMinutes(minutes);
}

function renderInactiveControls() {
  const { min, max, notches } = inactiveMinutesSchema;
  inactiveMinutesEl.min = String(min);
  inactiveMinutesEl.max = String(max);
  inactiveMinutesEl.step = '1';

  // Fine-grained step lets the thumb follow the cursor; snap on release.
  inactiveMinutesRangeEl.min = '0';
  inactiveMinutesRangeEl.max = String(notches.length - 1);
  inactiveMinutesRangeEl.step = '0.01';

  inactiveMinutesNotchesEl.textContent = '';
  const lastIndex = notches.length - 1;
  notches.forEach((minutes, index) => {
    const label = document.createElement('span');
    label.className = 'notch-label';
    label.style.left = `${(index / lastIndex) * 100}%`;
    label.textContent = formatMinutes(minutes);
    inactiveMinutesNotchesEl.appendChild(label);
  });
}

async function saveInactiveMinutes(minutes) {
  savedInactiveMinutes = minutes;
  setInactiveControls(minutes);
  await updateSettings({ inactiveMinutes: minutes });
  showStatus('Saved');
}

inactiveMinutesRangeEl.addEventListener('input', () => {
  const index = Math.round(Number(inactiveMinutesRangeEl.value));  // Snaps number to nearest notch index
  const minutes = inactiveNotches[index];
  inactiveMinutesEl.value = String(minutes);
  updateRangeAria(minutes);
});

inactiveMinutesRangeEl.addEventListener('change', async () => {
  const index = Math.round(Number(inactiveMinutesRangeEl.value));
  await saveInactiveMinutes(inactiveNotches[index]);
});

inactiveMinutesRangeEl.addEventListener('keydown', async (event) => {
  let index = Math.round(Number(inactiveMinutesRangeEl.value));

  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowDown':
      index -= 1;
      break;
    case 'ArrowRight':
    case 'ArrowUp':
      index += 1;
      break;
    case 'Home':
      index = 0;
      break;
    case 'End':
      index = inactiveNotches.length - 1;
      break;
    default:
      return;
  }

  event.preventDefault();
  const nextIndex = Math.min(inactiveNotches.length - 1, Math.max(0, index));
  await saveInactiveMinutes(inactiveNotches[nextIndex]);
});

inactiveMinutesEl.addEventListener('input', () => {
  const minutes = parseInactiveMinutesInput();
  if (minutes === null) return;
  setRangeForMinutes(minutes);
});

inactiveMinutesEl.addEventListener('change', async () => {
  const minutes = parseInactiveMinutesInput() ?? savedInactiveMinutes;
  await saveInactiveMinutes(minutes);
});

// Enum select dropdowns (single source of truth in constants.js)
function populateSelects() {
  for (const [selectEl, key] of ENUM_SELECTS) {
    selectEl.textContent = '';
    for (const { value, label, desc } of SETTINGS_SCHEMA[key].options) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      if (desc) option.title = desc;
      selectEl.appendChild(option);
    }
  }
}

for (const [selectEl, key] of ENUM_SELECTS) {
  selectEl.addEventListener('change', async () => {
    await updateSettings({ [key]: selectEl.value });
    showStatus('Saved');
  });
}

skipDiscardedEl.addEventListener('change', async () => {
  await updateSettings({ skipDiscarded: skipDiscardedEl.checked });
  showStatus('Saved');
});

// Fallback URL patterns
function toLines(list) {
  return (list || []).join('\n');
}

function fromLines(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

// Save fallback patterns on change (avoids writing half-typed lines on every keystroke).
fallbackUrlsEl.addEventListener('change', async () => {
  const lines = fromLines(fallbackUrlsEl.value);
  await updateSettings({ fallbackUrls: lines });
  // Normalize display (trims whitespace, drops blank lines).
  fallbackUrlsEl.value = toLines(lines);
  showStatus('Saved');
});

// Initialization & reset
async function init() {
  const settings = await getSettings();  // getSettings() sanitizes values
  jumpStrategyEl.value = settings.jumpStrategy;
  replaceFaviconModeEl.value = settings.replaceFaviconMode;
  sleepingFaviconStyleEl.value = settings.sleepingFaviconStyle;
  skipDiscardedEl.checked = Boolean(settings.skipDiscarded);
  savedInactiveMinutes = settings.inactiveMinutes;
  setInactiveControls(settings.inactiveMinutes);
  fallbackUrlsEl.value = toLines(settings.fallbackUrls);
}

resetEl.addEventListener('click', async () => {
  await resetSettings();
  await init();
  showStatus('Reset to defaults');
});

renderInactiveControls();
populateSelects();
init();
