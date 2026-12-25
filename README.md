# Tab Stasis

## The Plan

A while back, I noticed that many of the existing extensions I've tried (e.g. The Great Suspender, Auto Tab Discard, Tab Suspender, The Great-er Tab Discarder, etc.) are all a bit sub-optimal. Most of them:
- Don't offer a right-click tab-strip context menu addition for easy access and multi-tab selection (which is expected, since the "tab" option was only added to `chrome.contextMenus` with Chrome 150, less than 2 months ago as of writing this). This was my first target feature.
- Use a placeholder page rather than the native `chrome.tabs.discard` API, which may allow for easier customizability but leaves behind a 40-50 MB render process.
- Have kind of poor UI (not that I have good UI design, but still).

My original idea had the additional goal of actually intelligently managing memory by looking at the memory footprints of different tabs, but I'm leaving that for later since the `chrome.processes` API is not available on the stable release.

Nonetheless, I'm deciding to make my own, starting from the basics. This one requires Chrome 150 or higher to work fully due to using the "tab" context menu.

## Development

To try it out, clone this repo, go to `chrome://extensions/`, click **Load unpacked**, and select the `src/` directory (which contains `manifest.json`).

To build a release ZIP, commit your changes and run `scripts/package.sh`. It requires a clean working tree, packages only the committed `src/` tree with `manifest.json` at the ZIP root, writes `dist/tab-stasis-v<version>.zip`, and prints the commit hash, SHA-256 checksum, and file list. Since there is no build/transpilation step, the committed source and the packaged extension are the same files.

## Current State

The first checkpoint is done (v1.1.0, December 24, 2026). Right now the extension supports:

- Right-clicking one or more selected tabs in the tab strip and choosing **Discard Selected Tabs**.
- Popup batch actions: **Discard Inactive** and **Discard All**, with inline two-click confirmation and the expected tab count.
- A configurable inactivity cutoff (1 minute to 24 hours, default 10 minutes) with a notched slider and number input in options.
- Optional sleeping favicons before discarding: Off, Standard, or Relaxed replacement modes, with faded+dot or shrunk+dot icon styles.
- Focus redirection when the active tab is discarded: nearest/left/right/first/last fallback strategy, optional skipping of already-discarded tabs, and customizable fallback URL patterns. Focus is moved within each affected window.
- Schema-validated settings persisted with `chrome.storage.sync`, plus a reset-to-defaults button in options.

Batch discard skips the extension's own options tab, and **Discard Inactive** skips active, already-discarded, pinned, audible, non-autoDiscardable tabs and tabs with invalid `lastAccessed` timestamps. Manual right-click discard still attempts whatever you explicitly select. Favicon replacement skips restricted URLs and the Chrome Web Store.

## Status

- 22/08/2026 - Basic feature, tab discard selection works.
- 24/12/2026 - First checkpoint reached (v1.1.0): popup batch discarding, configurable inactive cutoff, sleeping favicons, options page, focus redirection, packaging script, privacy policy, and MIT license.

## Next Checkpoint

Auto-discard has been moved to the next checkpoint:

- [ ] Auto-discard working: NO tab weighting or prediction yet, just `Inactive ___ min -> discard if (total active) > (set number)`.
- [ ] Options page: auto-discard settings (inactive threshold and max active tabs).
- [ ] Popup toggle for auto-discard.
- [ ] Make pinned/audible/autoDiscardable protections configurable instead of hardcoded in the inactive batch filter.
- [ ] Finish store review prep: images, privacy policy, etc.

## Later / Speculative

- More flexible new tab behaviour (can be `chrome://newtab`).
- Better indication for tabs that have been offloaded; a shrunk logo with a dotted circular outline like the native Chrome memory manager would be nice. The current sleeping favicon is a lightweight approximation.
- Settings export/import.
- Simple in-browser machine learning model, rl-inspired but probably simpler.

## Structure

```text
tab-nap-extension/
├── src/                      # unpacked extension; packaged ZIP root
│   ├── manifest.json
│   ├── background/
│   │   ├── background.js     # onInstalled, context menu, message handling
│   │   ├── discard.js        # discard flows and sleeping favicons
│   │   └── navigation.js     # focus redirection
│   ├── shared/
│   │   ├── constants.js      # schema, defaults, message types
│   │   ├── storage.js        # schema-driven settings storage
│   │   ├── tabs.js           # tab eligibility filters
│   │   └── url.js            # pattern matching and URL restrictions
│   ├── favicon/
│   │   ├── generate.js       # generateSleepingFavicon
│   │   └── inject.js         # injectFavicon
│   ├── popup/
│   │   ├── popup.html
│   │   ├── popup.js
│   │   └── popup.css
│   ├── options/
│   │   ├── options.html
│   │   ├── options.js
│   │   └── options.css
│   └── icons/
├── docs/
│   └── privacy.html          # privacy policy (GitHub Pages)
├── scripts/
│   └── package.sh            # reproducible ZIP from committed src/
├── README.md
└── LICENSE
```

## Permissions & Privacy

Tab Stasis processes everything locally and does not collect, sell, or transmit user data. It uses `tabs` to inspect/discard tabs and redirect focus, `storage` for synced settings, `favicon` + `scripting` + `*://*/*` host permission to generate and inject sleeping favicons only on tabs you choose to discard, and `contextMenus` for the tab right-click action. No analytics, remote code, or external requests to the developer.

Privacy policy: [docs/privacy.html](docs/privacy.html) or https://garbhj.github.io/tab-nap-extension/privacy.html

## Other

If anyone has feedback, feel free to open an issue or something.

## License

MIT - see [LICENSE](LICENSE).

## Credits

Some icons used in this project are provided by:
- Feather Icons, which is licensed under the MIT License.
- Lucide icons, which is licensed under the ISC License.
