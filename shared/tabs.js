const OPTIONS_PAGE_URL = chrome.runtime.getURL("options/options.html");

// Tabs eligible for batch discard. Right-click discard currently bypasses this filter.
// Placeholder for user-configurable discard protections (pinned, audible, etc.).
export function isDiscardableTab(tab) {
  if (!tab?.id) return false;

  // Never batch-discard our own options tab; since it shares the extension's render process.
  const url = tab.url?.split(/[?#]/)[0];
  return url !== OPTIONS_PAGE_URL;
}
