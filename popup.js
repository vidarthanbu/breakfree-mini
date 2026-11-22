// popup.js runs inside the popup window (popup.html).
// It lets the user add and remove sites, and saves the list in chrome.storage.local.

const STORAGE_KEY = "blockedSites";

const form = document.getElementById("add-form");
const input = document.getElementById("site-input");
const message = document.getElementById("message");
const list = document.getElementById("site-list");
const emptyState = document.getElementById("empty-state");

// Turn whatever the user typed into a plain hostname.
// "https://www.YouTube.com/watch?v=1"  ->  "youtube.com"
// Returns null if the input isn't a usable website.
function normalizeSite(text) {
  text = text.trim();
  if (!text) return null;

  // The URL class needs a protocol, so add one if it's missing.
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) {
    text = "https://" + text;
  }

  let hostname;
  try {
    // new URL() does the hard work: lowercases, drops path, query and port.
    hostname = new URL(text).hostname;
  } catch {
    return null; // Not a valid URL (e.g. contains spaces).
  }

  hostname = hostname.replace(/^www\./, "").replace(/\.$/, "");

  // Require a dot so "youtube" alone is rejected.
  if (!hostname.includes(".")) return null;
  return hostname;
}

// Read the saved list. Returns [] if nothing is saved yet.
async function getSites() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || [];
}

async function saveSites(sites) {
  await chrome.storage.local.set({ [STORAGE_KEY]: sites });
}

function showMessage(text) {
  message.textContent = text;
}

// Draw the list of sites, each with a Remove button.
function render(sites) {
  list.replaceChildren(); // Clear the old list.

  for (const site of sites) {
    const item = document.createElement("li");

    const name = document.createElement("span");
    name.className = "site-name";
    name.textContent = site; // textContent is safe: it never runs HTML.
    name.title = site;

    const removeButton = document.createElement("button");
    removeButton.className = "remove-button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => removeSite(site));

    item.append(name, removeButton);
    list.append(item);
  }

  emptyState.hidden = sites.length > 0;
}

async function addSite(text) {
  const site = normalizeSite(text);
  if (!site) {
    showMessage("Please enter a website like youtube.com");
    return;
  }

  const sites = await getSites();
  if (sites.includes(site)) {
    showMessage(`${site} is already on your list.`);
    return;
  }

  sites.push(site);
  await saveSites(sites);
  render(sites);
  showMessage("");
  input.value = "";
}

async function removeSite(site) {
  const sites = (await getSites()).filter((s) => s !== site);
  await saveSites(sites);
  render(sites);
  showMessage("");
}

form.addEventListener("submit", (event) => {
  event.preventDefault(); // Stop the form from reloading the popup.
  addSite(input.value);
});

// When the popup opens, show the saved list.
getSites().then(render);
