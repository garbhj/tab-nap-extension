import { SETTINGS_SCHEMA, DEFAULT_SETTINGS } from "./constants.js";

// Validate/sanitize one setting value according to its schema. Returns undefined if invalid.
function sanitizeSettingValue(schema, value) {
  switch (schema.type) {
    case "boolean":
      return typeof value === "boolean" ? value : undefined;

    case "number": {  // integer, min, max
      if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
      if (schema.integer && !Number.isInteger(value)) return undefined;
      if (schema.min !== undefined && value < schema.min) return undefined;
      if (schema.max !== undefined && value > schema.max) return undefined;
      return value;
    }

    case "enum":  // must match one of the schema's options
      return schema.options.some((option) => option.value === value) ? value : undefined;

    case "stringArray":  // drops non-string entries
      return Array.isArray(value)
        ? value.filter((entry) => typeof entry === "string")
        : undefined;

    default:
      return undefined;
  }
}

function cloneDefault(schema) {
  return Array.isArray(schema.default) ? [...schema.default] : schema.default;
}

// Ensure settings object valid (read path): known keys only, invalid values fall back to defaults.
export function sanitizeSettings(settings = {}) {
  const result = {};
  for (const [key, schema] of Object.entries(SETTINGS_SCHEMA)) {
    const sanitized = sanitizeSettingValue(schema, settings?.[key]);
    result[key] = (sanitized !== undefined) ? sanitized : cloneDefault(schema);
  }
  return result;
}

// Sanitize partial patch (write path): drop unknown keys and invalid/undefined values.
export function sanitizePatch(patch) {
  const clean = {};
  if (!patch || typeof patch !== "object") return clean;

  for (const [key, value] of Object.entries(patch)) {
    if (!Object.hasOwn(SETTINGS_SCHEMA, key)) continue;
    const sanitized = sanitizeSettingValue(SETTINGS_SCHEMA[key], value);
    if (sanitized !== undefined) clean[key] = sanitized;
  }
  return clean;
}

export async function getSettings() {
  const stored = await chrome.storage.sync.get();
  return sanitizeSettings(stored);
}

export async function updateSettings(options) {
  const clean = sanitizePatch(options);
  if (Object.keys(clean).length === 0) return;
  await chrome.storage.sync.set(clean);
}

export async function resetSettings() {
  await chrome.storage.sync.set(DEFAULT_SETTINGS);
}

export function onSettingsChange(callback) {
  const listener = async (changes, areaName) => {
    if (areaName !== "sync") return;

    const freshSettings = await getSettings();
    callback(freshSettings, changes);
  };

  chrome.storage.onChanged.addListener(listener);
  // Cleanup unsubscribe function
  return () => chrome.storage.onChanged.removeListener(listener);
}
