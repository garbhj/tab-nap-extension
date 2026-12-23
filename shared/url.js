export function matchesPattern(url = "", pattern = "") {
  if (pattern.trim() === "*") return true;
  const regexPattern = "^" + pattern
    .trim()
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&") // Escape special regex chars
    .replace(/\*/g, ".*") + "$";           // Convert '*' wildcards
  return new RegExp(regexPattern, "i").test(url);
}

export function isFallbackTab(url, fallbackUrls) {
  return fallbackUrls.some(pattern => matchesPattern(url, pattern));
}

// Scripting is only permitted on regular http(s) pages and is blocked on the Chrome Web Store.
export function isRestrictedUrl(urlString) {
  try {
    const url = new URL(urlString);
    if (url.protocol !== "http:" && url.protocol !== "https:") return true;
    if (url.hostname === "chromewebstore.google.com") return true;
    if (url.hostname === "chrome.google.com" && url.pathname.startsWith("/webstore")) return true;
    return false;
  } catch {
    return true;
  }
}
