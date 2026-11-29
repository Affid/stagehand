// The notice on the app's home screen and the extension's popup (notice playground). Each page
// defines noticeHtml(N, acts); this keeps the state the playground sends and answers its clicks.
const N = { visible: true, version: "0.5.1" };

/** The Remind me button, in the page's own quiet button class. */
const noticeActs = (btn) => `<button type="button" class="${btn}" data-n="later">Remind me in a week</button>`;

function drawNotice() {
  const box = document.getElementById("notice");
  box.innerHTML = N.visible ? noticeHtml(N) : "";
  box.hidden = !N.visible;
}

function noticeToast(text) {
  const t = Object.assign(document.createElement("div"), { className: "stn-toast", textContent: text });
  document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}

addEventListener("message", (e) => {
  if (e.source !== parent || e.data?.type !== "notice") return;
  N.visible = e.data.visible;
  drawNotice();
});

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-n], a, button");
  if (!el) return;
  e.preventDefault();
  const act = el.dataset.n;
  if (act === "open") { noticeToast(`Mockup: opens the Stagehand ${N.version} release page on GitHub: what's new, and the download.`); return; }
  if (act !== "later") { noticeToast("Mockup: only the notice works here."); return; }
  N.visible = false;
  drawNotice();
  if (parent !== window) parent.postMessage({ type: "notice-later", days: 7 }, "*");
});

drawNotice();
if (parent !== window) parent.postMessage({ type: "notice-ready" }, "*");
