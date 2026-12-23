import { isFallbackTab } from "../shared/url.js";
import { JumpStrategy, DEFAULT_SETTINGS } from "../shared/constants.js";

const JUMP_STRATEGIES = {
  [JumpStrategy.NEAREST]: (candidates, activeTab) =>
    [...candidates].sort((a, b) => Math.abs(a.index - activeTab.index) - Math.abs(b.index - activeTab.index))[0],

  [JumpStrategy.LEFT]: (candidates, activeTab) => candidates.filter((t) => t.index < activeTab.index).pop(),

  [JumpStrategy.RIGHT]: (candidates, activeTab) => candidates.find((t) => t.index > activeTab.index),

  // Fallback default
  [JumpStrategy.FIRST]: (candidates) => candidates[0],

  [JumpStrategy.LAST]: (candidates) => candidates[candidates.length - 1],
};


// Find suitable tab to focus on based on settings.
export function findFallbackTab(activeTab, allTabs, excludedTabIds, settings) {
  const candidates = allTabs.filter(tab => {
    if (excludedTabIds.has(tab.id)) return false;
    if (settings.skipDiscarded && tab.discarded) return false;
    return isFallbackTab(tab.url, settings.fallbackUrls);
  });

  if (candidates.length === 0) return null;

  const strategy = JUMP_STRATEGIES[settings.jumpStrategy] || JUMP_STRATEGIES[DEFAULT_SETTINGS.jumpStrategy];
  return strategy(candidates, activeTab) || candidates[0];
}


// Move focus away from every active target tab (one per window), redirecting within its window.
export async function handleActiveTabFocus(targetTabs, settings) {
  const activeTabsByWindow = new Map();
  for (const tab of targetTabs) {
    if (tab.active) activeTabsByWindow.set(tab.windowId, tab);  // One per window
  }
  if (activeTabsByWindow.size === 0) return;

  const excludedIds = new Set(targetTabs.map((t) => t.id));  // Cannot redirect to tabs being discarded

  await Promise.all([...activeTabsByWindow.values()].map(async (activeTab) => {
    const windowTabs = await chrome.tabs.query({ windowId: activeTab.windowId });
    const nextTab = findFallbackTab(activeTab, windowTabs, excludedIds, settings);

    if (nextTab) {
      await chrome.tabs.update(nextTab.id, { active: true });
    } else {
      // If no candidate tabs are available, create a new tab to hold focus
      await chrome.tabs.create({ windowId: activeTab.windowId, active: true });
    }
  }));
}
