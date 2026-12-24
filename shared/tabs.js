const OPTIONS_PAGE_URL = chrome.runtime.getURL("options/options.html");

// Tabs eligible for batch discard. Right-click discard currently bypasses this filter.
// Placeholder for user-configurable discard protections (pinned, audible, etc.).
export function isDiscardableTab(tab) {
  if (!tab?.id) return false;

  // Never batch-discard our own options tab; since it shares the extension's render process.
  const url = tab.url?.split(/[?#]/)[0];
  return url !== OPTIONS_PAGE_URL;
}

// Tabs eligible for "Discard Inactive", using the shared inactivity cutoff setting.
export function filterInactiveDiscardableTabs(tabs, settings, now = Date.now()) {
  const cutoffTime = now - settings.inactiveMinutes * 60 * 1000;
  return tabs.filter((tab) => isDiscardableTab(tab)
    && !tab.active
    && !tab.discarded
    && !tab.pinned
    && !tab.audible
    && tab.autoDiscardable !== false
    && typeof tab.lastAccessed === "number"
    && tab.lastAccessed < cutoffTime);
}
