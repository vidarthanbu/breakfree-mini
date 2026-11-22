// background.js is the extension's service worker. It runs in the background,
// separate from any web page. Its only job: close the tab when the user clicks "Leave".
// chrome.tabs.remove() does not need the "tabs" permission.

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.action === "closeTab" && sender.tab) {
    sendResponse({ ok: true }); // Reply first, so content.js knows the message arrived.
    chrome.tabs.remove(sender.tab.id);
  }
});
