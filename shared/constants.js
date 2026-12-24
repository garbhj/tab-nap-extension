// Single source of truth for settings: enums, schema, defaults, and UI options.
// Logic (background/), validation (storage.js) and UI (options/) all import from here.
// Add a new setting by adding one entry to SETTINGS_SCHEMA.

export const JumpStrategy = Object.freeze({
  NEAREST: "nearest",
  LEFT: "left",
  RIGHT: "right",
  FIRST: "first",
  LAST: "last",
});

export const ReplaceFaviconMode = Object.freeze({
  OFF: "off",
  SAFE: "safe",
  RELAXED: "relaxed",
});

export const SleepingFaviconStyle = Object.freeze({
  DOT: "dot",
  SHRUNK: "shrunk",
});

export const MessageType = Object.freeze({
  DISCARD_ALL: "DISCARD_ALL",
  DISCARD_INACTIVE: "DISCARD_INACTIVE",
});

export const SETTINGS_SCHEMA = Object.freeze({
  fallbackUrls: Object.freeze({
    type: "stringArray",
    default: Object.freeze([
      "https://www.google.com/*",
      "https://www.google.com",
      "chrome://newtab/*",
      "chrome://newtab"
    ]),
  }),
  skipDiscarded: Object.freeze({
    type: "boolean",
    default: true,                              // do not jump to a tab that is already discarded
  }),
  inactiveMinutes: Object.freeze({
    type: "number",
    default: 10,
    min: 1,
    max: 1440,
    integer: true,
    notches: Object.freeze([1, 5, 10, 15, 30, 60, 120, 240, 720, 1440]),
  }),
  jumpStrategy: Object.freeze({
    type: "enum",
    default: JumpStrategy.NEAREST,
    options: Object.freeze([
      { value: JumpStrategy.NEAREST, label: "Nearest", desc: "Closest fallback tab to the discarded one." },
      { value: JumpStrategy.LEFT, label: "Left", desc: "Nearest fallback tab to the left." },
      { value: JumpStrategy.RIGHT, label: "Right", desc: "Nearest fallback tab to the right." },
      { value: JumpStrategy.FIRST, label: "First", desc: "Leftmost fallback tab." },
      { value: JumpStrategy.LAST, label: "Last", desc: "Rightmost fallback tab." },
    ]),
  }),
  replaceFaviconMode: Object.freeze({
    type: "enum",
    default: ReplaceFaviconMode.SAFE,
    options: Object.freeze([
      { value: ReplaceFaviconMode.OFF, label: "Off", desc: "Don't replace favicons." },
      { value: ReplaceFaviconMode.SAFE, label: "Standard", desc: "Replace all except restricted pages and default icons." },
      { value: ReplaceFaviconMode.RELAXED, label: "Relaxed", desc: "Replace default icons too; only skip restricted pages." },
    ]),
  }),
  sleepingFaviconStyle: Object.freeze({
    type: "enum",
    default: SleepingFaviconStyle.DOT,
    options: Object.freeze([
      { value: SleepingFaviconStyle.DOT, label: "Faded + dot", desc: "Faded icon with a grey dot." },
      { value: SleepingFaviconStyle.SHRUNK, label: "Shrunk + dot", desc: "Smaller faded icon with a grey dot." },
    ]),
  }),
});

export const DEFAULT_SETTINGS = Object.freeze(
  Object.fromEntries(
    Object.entries(SETTINGS_SCHEMA).map(([key, schema]) => [key, schema.default])
  )
);
