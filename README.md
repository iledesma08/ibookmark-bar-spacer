# Bookmark Bar Spacer

Push your Brave/Chrome bookmarks bar items to the **center** (or right) by
inserting spacer bookmarks at the start of the bar.

Chromium browsers have no native alignment setting for the bookmarks bar —
items are always packed to the left. The only extensions that fix this are
closed-source, so this is the same trick in ~90 lines of auditable code.

## Install (Brave / Chrome, unpacked)

1. Open `brave://extensions` (or `chrome://extensions`).
2. Turn on **Developer mode** (top right).
3. **Load unpacked** → select this folder.
4. Click the extension's toolbar icon, drag the slider, hit **Apply**
   (or **Auto-center** for a first estimate, then nudge).

> After updating the files on disk, press the **reload** button on the
> extension's card in `brave://extensions` — unpacked extensions don't
> pick up changes on their own.

## How it works

- Creates bookmarks at the start of the Bookmarks Bar whose titles are
  ideographic spaces (`U+3000`), each chunk worth ~8em of blank width.
- Re-applying replaces previous spacers (ids kept in `chrome.storage.local`).
- **Remove** deletes them all.
- Spacers are real bookmarks: you'll see them in the bookmark manager
  as blank titles pointing to `example.com`. Delete them any time.

## Caveats

- The offset is fixed pixels: it looks perfectly centered only at the
  window width you tuned it for. Resize/un-maximize and it drifts.
- Permissions: `bookmarks` + `storage` only. No tracking, no network.

## License

MIT
