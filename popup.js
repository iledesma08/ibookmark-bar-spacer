// Bookmark Bar Spacer — pushes bookmarks-bar items right by inserting
// spacer bookmarks (titles made of ideographic spaces) at the bar's start.
// Chromium bookmark bars have no native alignment setting; this is the
// same trick closed-source extensions use, minus the black box.

const BAR_ID = "1"; // Bookmarks Bar root folder in Chromium
const SPACER_URL = "https://example.com/";
const CHUNK = "\u3000".repeat(8); // ~8em of blank width per spacer item
const EM_PX = 16; // approx width of one ideographic space at default font

const slider = document.getElementById("spaces");
const countOut = document.getElementById("count");
const status = document.getElementById("status");

async function findSpacerIds() {
  const ids = new Set();
  const stored = await chrome.storage.local.get("spacerIds");
  for (const id of stored.spacerIds || []) ids.add(id);
  const [bar] = await chrome.bookmarks.getChildren(BAR_ID).catch(() => []);
  for (const child of bar || []) {
    if (child.url === SPACER_URL && child.title.startsWith("\u3000")) ids.add(child.id);
  }
  return [...ids];
}

async function removeSpacers() {
  const ids = await findSpacerIds();
  for (const id of ids) {
    await chrome.bookmarks.remove(id).catch(() => {});
  }
  await chrome.storage.local.remove("spacerIds");
  return ids.length;
}

async function applySpaces(n) {
  await removeSpacers();
  const created = [];
  const chunks = Math.ceil(n / 8);
  for (let i = 0; i < chunks; i++) {
    const last = Math.min(8, n - i * 8);
    const node = await chrome.bookmarks.create({
      parentId: BAR_ID,
      index: i,
      title: "\u3000".repeat(last),
      url: SPACER_URL,
    });
    created.push(node.id);
  }
  await chrome.storage.local.set({ spacerIds: created, spaces: n });
  return created.length;
}

function say(msg) {
  status.textContent = msg;
}

slider.addEventListener("input", () => {
  countOut.textContent = slider.value;
});

document.getElementById("apply").addEventListener("click", async () => {
  const n = Number(slider.value);
  const made = await applySpaces(n);
  say(n === 0 ? "Spacers removed." : `Applied ${n} spaces (${made} spacer bookmarks).`);
});

document.getElementById("center").addEventListener("click", async () => {
  // Estimate: half the leftover width once a typical bar of content (~700px) is subtracted.
  const win = await chrome.windows.getCurrent();
  const width = win.width || 1600;
  const n = Math.max(0, Math.min(64, Math.round((width - 700) / 2 / EM_PX)));
  slider.value = n;
  countOut.textContent = n;
  await applySpaces(n);
  say(`Auto-center applied ${n} spaces for a ${width}px window. Nudge the slider if off.`);
});

document.getElementById("clear").addEventListener("click", async () => {
  const removed = await removeSpacers();
  say(removed ? `Removed ${removed} spacer(s).` : "No spacers found.");
});

// restore last used count
chrome.storage.local.get("spaces").then((data) => {
  if (typeof data.spaces === "number") {
    slider.value = data.spaces;
    countOut.textContent = data.spaces;
  }
});
