// content.js runs on every web page you open.
// If the page's site is on the user's list, it shows a gentle reminder overlay.
// Everything is wrapped in a function so our variables don't leak into anything else.

(async function () {
  const hostname = location.hostname.toLowerCase().replace(/\.$/, "");

  const { blockedSites = [] } = await chrome.storage.local.get("blockedSites");

  // Match the site itself or any subdomain of it.
  // The "." is important: "notyoutube.com" must NOT match "youtube.com".
  const matchedSite = blockedSites.find(
    (site) => hostname === site || hostname.endsWith("." + site)
  );
  if (!matchedSite) return;

  // If the user already clicked "Continue" for this site in this tab, don't ask again.
  const continueKey = "breakfree-continue:" + matchedSite;
  if (readSession(continueKey)) return;

  showReminder(matchedSite, continueKey);
})();

// sessionStorage lasts until the tab is closed. It can throw on a few
// locked-down pages, so these helpers fail quietly.
function readSession(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Ignore: worst case the reminder shows again on the next page load.
  }
}

function showReminder(site, continueKey) {
  // A host element with a Shadow DOM, so the website's CSS can't change our overlay.
  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "closed" });

  const style = document.createElement("style");
  style.textContent = `
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(30, 45, 40, 0.55);
      backdrop-filter: blur(6px);
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    }
    .card {
      max-width: 380px;
      margin: 16px;
      padding: 28px 28px 24px;
      border-radius: 16px;
      background: #f7faf8;
      color: #2d3a35;
      text-align: center;
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
    }
    .emoji { font-size: 36px; }
    h2 {
      margin: 8px 0;
      font-size: 22px;
      color: #2f6f5e;
    }
    p {
      margin: 0 0 20px;
      font-size: 15px;
      line-height: 1.5;
    }
    strong { color: #2f6f5e; }
    .buttons {
      display: flex;
      gap: 10px;
      justify-content: center;
    }
    button {
      padding: 10px 18px;
      border-radius: 10px;
      font-size: 15px;
      font-family: inherit;
      cursor: pointer;
    }
    .leave {
      border: none;
      background: #2f6f5e;
      color: white;
    }
    .leave:hover { background: #275c4e; }
    .continue {
      border: 1px solid #c9d6d0;
      background: white;
      color: #4a5a54;
    }
    .continue:hover { background: #eef3f1; }
  `;

  const backdrop = document.createElement("div");
  backdrop.className = "backdrop";

  const card = document.createElement("div");
  card.className = "card";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "breakfree-title");

  const emoji = document.createElement("div");
  emoji.className = "emoji";
  emoji.textContent = "🌿";

  const title = document.createElement("h2");
  title.id = "breakfree-title";
  title.textContent = "Take a breath";

  const text = document.createElement("p");
  const siteName = document.createElement("strong");
  siteName.textContent = site; // textContent, never innerHTML, for user data.
  text.append(
    "You asked for a break from ",
    siteName,
    ". Is this visit on purpose?"
  );

  const leaveButton = document.createElement("button");
  leaveButton.className = "leave";
  leaveButton.textContent = "Leave";

  const continueButton = document.createElement("button");
  continueButton.className = "continue";
  continueButton.textContent = "Continue";

  const buttons = document.createElement("div");
  buttons.className = "buttons";
  buttons.append(leaveButton, continueButton);

  card.append(emoji, title, text, buttons);
  backdrop.append(card);
  shadow.append(style, backdrop);

  // Stop the page behind from scrolling while the reminder is up.
  const previousOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = "hidden";

  // Attach to <html> rather than <body>, so it still works if a site replaces <body>.
  document.documentElement.append(host);
  leaveButton.focus();

  continueButton.addEventListener("click", () => {
    writeSession(continueKey, "yes");
    host.remove();
    document.documentElement.style.overflow = previousOverflow;
  });

  leaveButton.addEventListener("click", async () => {
    try {
      // Content scripts can't close their own tab, so ask background.js to.
      await chrome.runtime.sendMessage({ action: "closeTab" });
    } catch {
      // If the extension was reloaded, the message fails. Leave the page instead.
      location.href = "about:blank";
    }
  });
}
