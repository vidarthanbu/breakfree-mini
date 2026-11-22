# Breakfree

A Manifest V3 Chrome extension that shows a gentle reminder when you visit a site you want a break from.

## Install

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.
4. Pin the extension from the puzzle-piece menu so its icon is easy to reach.

## Use

1. Click the extension icon and add a site, e.g. `youtube.com`. You can paste a full URL too: `https://www.youtube.com/watch?v=…` is saved as `youtube.com`.
2. Visit that site, or any subdomain (`www.youtube.com`, `m.youtube.com`). A reminder appears with two choices:
   - **Leave**: closes the tab.
   - **Continue**: hides the reminder. It stays hidden for that site until you close the tab.
3. Click **Remove** in the popup to take a site off the list.

## How it works

| File | Role |
|------|------|
| `manifest.json` | Declares the popup, the content script, the service worker and the `storage` permission. |
| `popup.html` / `popup.css` / `popup.js` | The popup UI. Cleans up what you type into a plain hostname and saves the list in `chrome.storage.local` under `blockedSites`. |
| `content.js` | Runs on each page load. Compares `location.hostname` with the list and, on a match, draws the overlay inside a Shadow DOM so the site's CSS can't affect it. |
| `background.js` | Service worker that closes the tab when **Leave** is clicked (content scripts can't close their own tab). |

**Subdomain matching:** a page matches a listed `site` when `hostname === site` or `hostname.endsWith("." + site)`. The leading dot means `notyoutube.com` does not match `youtube.com`.

## Permissions

- **`storage`**: the only API permission. It saves the site list on your computer. No data leaves the browser and there's no backend.
- **Content script on `http://*/*` and `https://*/*`**: the extension needs to check which site you're on, and the sites are chosen by you at runtime. That's why Chrome shows a "read and change data on websites" warning at install. The script reads only the hostname and does nothing on sites that aren't listed.
- No `tabs`, `activeTab`, `scripting` or `webNavigation` permissions. Closing a tab with `chrome.tabs.remove` doesn't need them.

## Known limitations

- The check runs on full page loads. That's enough here because the reminder applies to the whole site, not to individual pages.
- Tabs that were already open when you add a site show the reminder only after they reload.
- "Continue" is remembered per tab and per exact origin (via `sessionStorage`). Moving from `www.youtube.com` to `m.youtube.com` shows the reminder again.
- The page loads briefly under the overlay (`run_at: document_idle`), so audio or video can start before the overlay appears.
- Chrome doesn't let extensions run on `chrome://` pages or the Chrome Web Store.

## With more time

- Run at `document_start` to hide the page before it renders and pause any media.
- An optional "remind me again in N minutes" timer after Continue.
- Sync the list across devices with `chrome.storage.sync`.
- Automated tests for the hostname clean-up and matching functions.
