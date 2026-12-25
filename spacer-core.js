// Core logic for Bookmark Bar Spacer (DOM-free, also loadable in Node for tests).
var SpacerCore = (() => {
  const BAR_ID = "1"; // Bookmarks Bar root folder in Chromium
  const SPACER_URL = "https://example.com/";
  const CHUNK = 8; // ideographic spaces per spacer bookmark (~8em of blank width)
  const EM_PX = 16; // approx width of one ideographic space at default font

  async function findSpacerIds(chromeApi) {
    const ids = new Set();
    const stored = await chromeApi.storage.local.get("spacerIds");
    for (const id of stored.spacerIds || []) ids.add(id);
    const children = await chromeApi.bookmarks.getChildren(BAR_ID).catch(() => []);
    for (const child of children || []) {
      if (child.url === SPACER_URL && child.title && child.title.startsWith("\u3000")) {
        ids.add(child.id);
      }
    }
    return [...ids];
  }

  async function removeSpacers(chromeApi) {
    const ids = await findSpacerIds(chromeApi);
    for (const id of ids) {
      await chromeApi.bookmarks.remove(id).catch(() => {});
    }
    await chromeApi.storage.local.remove("spacerIds");
    return ids.length;
  }

  async function applySpaces(chromeApi, n) {
    await removeSpacers(chromeApi);
    const created = [];
    const chunks = Math.ceil(n / CHUNK);
    for (let i = 0; i < chunks; i++) {
      const last = Math.min(CHUNK, n - i * CHUNK);
      const node = await chromeApi.bookmarks.create({
        parentId: BAR_ID,
        index: i,
        title: "\u3000".repeat(last),
        url: SPACER_URL,
      });
      created.push(node.id);
    }
    await chromeApi.storage.local.set({ spacerIds: created, spaces: n });
    return created.length;
  }

  async function estimateCenterSpaces(chromeApi) {
    // getLastFocused (not getCurrent, which in a popup returns the popup itself)
    const win = await chromeApi.windows.getLastFocused({ populate: false });
    const width = (win && win.width) || 1600;
    return Math.max(0, Math.min(64, Math.round((width - 700) / 2 / EM_PX)));
  }

  return { BAR_ID, SPACER_URL, findSpacerIds, removeSpacers, applySpaces, estimateCenterSpaces };
})();
