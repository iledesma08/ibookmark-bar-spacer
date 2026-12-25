// Bookmark Bar Spacer popup UI (core logic in spacer-core.js).

const slider = document.getElementById("spaces");
const countOut = document.getElementById("count");
const status = document.getElementById("status");

function say(msg, isError) {
  status.textContent = msg;
  status.style.color = isError ? "#b3261e" : "#137333";
}

async function applyAndSay(n, prefix) {
  try {
    const made = await SpacerCore.applySpaces(chrome, n);
    say(n === 0 ? "Spacers removed." : `${prefix || "Applied"} ${n} spaces (${made} spacer bookmarks).`);
  } catch (err) {
    say(`Error: ${err && err.message ? err.message : err}`, true);
  }
}

slider.addEventListener("input", () => {
  countOut.textContent = slider.value;
});

// Apply when the slider is released, so dragging feels alive without a click.
slider.addEventListener("change", () => {
  applyAndSay(Number(slider.value));
});

document.getElementById("apply").addEventListener("click", () => {
  applyAndSay(Number(slider.value));
});

document.getElementById("center").addEventListener("click", async () => {
  try {
    const n = await SpacerCore.estimateCenterSpaces(chrome);
    slider.value = n;
    countOut.textContent = n;
    await applyAndSay(n, "Auto-center applied");
  } catch (err) {
    say(`Error: ${err && err.message ? err.message : err}`, true);
  }
});

document.getElementById("clear").addEventListener("click", async () => {
  try {
    const removed = await SpacerCore.removeSpacers(chrome);
    say(removed ? `Removed ${removed} spacer(s).` : "No spacers found.");
  } catch (err) {
    say(`Error: ${err && err.message ? err.message : err}`, true);
  }
});

chrome.storage.local.get("spaces").then((data) => {
  if (typeof data.spaces === "number") {
    slider.value = data.spaces;
    countOut.textContent = data.spaces;
  }
}).catch(() => {});
