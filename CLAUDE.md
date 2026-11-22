# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

A take-home assignment for **Breakfree**: a **Manifest V3 Chrome extension** that gently reminds the user when they visit a site they want to avoid.

- **Popup:** the user adds and removes websites (e.g. `youtube.com`). The list is saved in `chrome.storage.local`.
- **Reminder:** when the user visits a listed site **or any of its subdomains** (`youtube.com`, `www.youtube.com`, `m.youtube.com`), a calm full-page overlay appears with two buttons:
  - **Continue**: dismisses the overlay and lets them use the site.
  - **Leave**: takes them away from the site (closes the tab).
- **Constraints:** plain JavaScript, HTML and CSS. No frameworks, no build step, no npm, no backend. Ask for as few permissions as possible. Time budget is about **3 hours**, so keep it simple and finished rather than ambitious.

## About the user: how to work with them

The user is a **beginner** who knows **Python and Java** but is new to JavaScript and Chrome extensions.

- **One small step at a time.** Do only the current step from the plan below, then stop. Don't write files for later steps ahead of time.
- **Explain simply.** Before or after writing code, say in plain words what it does and why. Compare to Python or Java where it helps. For example:
  - JS objects ≈ Python dicts; JS arrays ≈ Python lists / Java `ArrayList`.
  - `const` / `let` ≈ declaring a variable (`const` can't be reassigned, like Java `final`).
  - `async`/`await` ≈ Python's `async`/`await`; a `Promise` is like a Java `Future`.
  - `addEventListener("click", fn)` ≈ registering a callback / listener in Java Swing.
- **Always end a step with "How to test this step"**: exact clicks, what they should see, and what to do if it doesn't work.
- **Keep code short and readable.** Prefer clear names and a few comments over clever one-liners. Avoid features a beginner would trip on unless needed.
- **Wait for the user** to confirm a step works before moving on.
- Don't build the whole extension in one go, even if asked to "continue". Do the next step.

## Planned file layout

```
breakfree/
├── manifest.json   # Extension config: name, version, permissions, which files run where
├── popup.html      # The small window shown when you click the extension icon
├── popup.css       # Popup styles
├── popup.js        # Add/remove/list sites; reads and writes chrome.storage.local
├── content.js      # Runs on web pages; checks the hostname and shows the reminder overlay
├── background.js   # Service worker; closes the tab when "Leave" is clicked
└── README.md       # How to install, how it works, design decisions, known limitations
```

No other files are needed. Icons are optional (Chrome shows a default letter icon).

## Key design decisions

### Permissions (keep minimal)
- `"permissions": ["storage"]`: the only API permission.
- The content script is declared in `manifest.json` with `"matches": ["<all_urls>"]` so it can check every page. It does nothing unless the hostname is on the list. This shows the "read and change data on all websites" warning at install, which is unavoidable for a blocker that works on any user-chosen site without extra prompts. Mention this trade-off in the README.
- **Do not** add `tabs`, `activeTab`, `scripting`, `webNavigation`, or `host_permissions`. `chrome.tabs.remove(tabId)` works **without** the `tabs` permission.

### Storing sites
- Key: `blockedSites`, value: an array of plain hostnames, e.g. `["youtube.com", "reddit.com"]`.
- **Normalize input** before saving: trim, lowercase, strip `http://` / `https://`, strip a leading `www.`, drop any path, query or port. So `https://www.YouTube.com/watch?v=1` → `youtube.com`.
- Ignore empty input and duplicates. Show a short message for invalid input.

### Matching subdomains (important and easy to get wrong)
A hostname matches a listed site if:

```js
hostname === site || hostname.endsWith("." + site)
```

The `"."` matters: `notyoutube.com` must **not** match `youtube.com`.

### The overlay
- Built by `content.js` with DOM APIs (`document.createElement`), not `innerHTML` with user data.
- Put it inside a **Shadow DOM** so the website's CSS can't break its look, and give it a very high `z-index` so it covers the page.
- Run the content script at `"run_at": "document_start"` or `"document_idle"`. Start with `document_idle` (simpler, `document.body` exists). Switching to `document_start` to avoid a flash of content is an optional polish step.
- Tone: gentle and kind, e.g. "Hey, this is one of the sites you wanted a break from. Still want to go in?"

### Buttons
- **Continue:** remove the overlay. Remember the choice in `sessionStorage` (per tab and per site) so the reminder doesn't reappear on every page load within that site during this visit.
- **Leave:** `chrome.runtime.sendMessage({ action: "closeTab" })`. `background.js` listens and calls `chrome.tabs.remove(sender.tab.id)`. (A content script can't close its own tab; `window.close()` doesn't work on tabs the user opened.)

### Known limitations (document in README, don't over-engineer)
- Single-page apps that change URL without reloading (e.g. navigating within YouTube) only trigger the check on full page loads. That's fine because the check runs per site, not per page.
- Adding a site doesn't affect tabs that are already open until they reload.
- Doesn't run on `chrome://` pages or the Chrome Web Store (Chrome blocks extensions there).

## Step-by-step plan

Each step should take roughly 10–30 minutes. Do one, test it, then move on.

0. **Setup:** `git init`, create an empty `README.md`. Explain what an unpacked extension is.
1. **Minimal manifest:** `manifest.json` with `manifest_version: 3`, name, version, description. Load it in Chrome.
2. **Empty popup:** `popup.html` with a heading; wire it up with `"action": { "default_popup": "popup.html" }`.
3. **Popup UI:** text input, "Add" button, empty list (`<ul>`). Basic `popup.css`. No logic yet.
4. **Save a site:** `popup.js` reads the input, normalizes it, and saves it to `chrome.storage.local`. Add the `storage` permission.
5. **Show the list:** load sites on popup open and render them.
6. **Remove a site:** a "Remove" button next to each item.
7. **Detect a listed site:** `content.js` reads the list and checks the hostname with the subdomain rule. Only `console.log` the result at first.
8. **Show the overlay:** build the overlay (Shadow DOM) with the message and two buttons.
9. **Continue button:** dismiss and remember via `sessionStorage`.
10. **Leave button:** add `background.js` service worker and the message to close the tab.
11. **Polish:** nicer styles, Enter key adds a site, edge cases (duplicates, empty input, `notyoutube.com`).
12. **README:** install steps, how it works, permissions explanation, limitations, what I'd do with more time.

## How to test (general)

There are no automated tests. Testing is manual in Chrome:

- **Load the extension:** open `chrome://extensions`, turn on **Developer mode** (top right), click **Load unpacked**, select the `breakfree` folder.
- **After changing any file:** click the **reload ↻** icon on the extension's card in `chrome://extensions`, then reload any web page you're testing. Popup changes show the next time you open the popup.
- **Errors:** an **Errors** button appears on the extension card if something breaks. Check it first.
- **Debug the popup:** right-click inside the open popup → **Inspect** → Console tab.
- **Debug the content script:** on the web page, open DevTools (Cmd+Option+I) → Console. `console.log` from `content.js` shows here.
- **Debug the service worker:** on the extension card, click **"service worker"** next to "Inspect views".
- **See what's saved:** in the popup's DevTools console, run
  `chrome.storage.local.get(null).then(console.log)`
- **Subdomain checklist:** with `youtube.com` listed, `youtube.com`, `www.youtube.com`, `m.youtube.com` should show the reminder; `notyoutube.com` and `google.com` should not.

## Conventions

- Plain modern JavaScript (ES2020+). Use `const`/`let`, never `var`.
- Use the promise form of Chrome APIs with `async`/`await`, e.g. `const { blockedSites = [] } = await chrome.storage.local.get("blockedSites");`.
- 2-space indentation, double quotes, semicolons.
- No external libraries, CDNs, or remote code (MV3 forbids remote code anyway).
- Commit after each working step with a short message describing it.
