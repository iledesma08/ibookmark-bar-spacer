// Core logic for Bookmark Bar Spacer (DOM-free, also loadable in Node for tests).
var SpacerCore = (() => {
  const BAR_ID = "1"; // Bookmarks Bar root folder in Chromium
  // 8 stays safely under Chromium's per-item width cap (~140px in the bookmarks bar);
  // larger chunks truncate and the offset stops growing linearly with the slider.
  const CHUNK = 8;
  const EM_PX = 20; // measured: one ideographic space in the bookmarks bar renders ~20px wide
  const LEGACY_SPACER_URL = "https://example.com/"; // v1.0.1 spacers (visible globe icons)
  const LEGACY_DATA_PREFIX = "data:image/svg+xml;charset=utf-8,"; // v1.1.0 spacers (also globes in Brave)
  // about:blank's favicon is the blank-page glyph: on a dark bar it renders as a
  // faint empty box (vs. the globe Brave shows for data:/example.com bookmarks).
  const SPACER_URL = "about:blank";

  function isSpacer(node) {
    return (
      node &&
      node.title &&
      node.title.startsWith("\u3000") &&
      (node.url === SPACER_URL ||
        node.url === LEGACY_SPACER_URL ||
        (node.url || "").startsWith(LEGACY_DATA_PREFIX))
    );
  }

  async function findSpacerIds(chromeApi) {
    const ids = new Set();
    const stored = await chromeApi.storage.local.get("spacerIds");
    for (const id of stored.spacerIds || []) ids.add(id);
    const children = await chromeApi.bookmarks.getChildren(BAR_ID).catch(() => []);
    for (const child of children || []) {
      if (isSpacer(child)) ids.add(child.id);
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
    let width = null;
    try {
      const win = await chromeApi.windows.getLastFocused({ populate: false });
      width = (win && win.width) || null;
    } catch (e) { /* calibration is best-effort */ }
    await chromeApi.storage.local.set({ spacerIds: created, spaces: n, width });
    return created.length;
  }

  async function estimateCenterSpaces(chromeApi) {
    const win = await chromeApi.windows.getLastFocused({ populate: false });
    const width = (win && win.width) || 1600;
    const stored = await chromeApi.storage.local.get(["spaces", "width"]);
    // Calibration: if the user already tuned spaces at a known width, delta-adjust.
    if (typeof stored.spaces === "number" && typeof stored.width === "number" && stored.width > 0) {
      return Math.max(0, Math.min(64, Math.round(stored.spaces + (width - stored.width) / 2 / EM_PX)));
    }
    // Fallback: estimate the bar's current content width from item titles.
    const children = await chromeApi.bookmarks.getChildren(BAR_ID).catch(() => []);
    let content = 0;
    for (const child of children || []) {
      if (isSpacer(child)) continue;
      content += (child.title || "").length * 6.5 + 30; // ~icon + padding + text
    }
    return Math.max(0, Math.min(64, Math.round((width - content) / 2 / EM_PX)));
  }

  return { BAR_ID, SPACER_URL, LEGACY_SPACER_URL, LEGACY_DATA_PREFIX, findSpacerIds, removeSpacers, applySpaces, estimateCenterSpaces };
})();
