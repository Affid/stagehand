// ---------- a newer Stagehand: one quiet line at the rail's foot (docs/NEW-VERSION-NOTICE-PLAN.md) ----------
// Only with ?notice=1 (the notice playground, notice.html; approved 2026-11-29). The playground owns
// the state (which day it is, until when the line is hidden) and sends it here.
const NOTICE = { on: Q.has("notice"), visible: true, version: "0.5.1" };

function noticeLine() {
  if (!NOTICE.visible) return "";
  return `<section class="stn" aria-label="A newer Stagehand">
    <p><i class="fa-solid fa-circle-arrow-up"></i><span>Stagehand ${NOTICE.version} is out</span></p>
    <div class="stn-acts"><a class="stn-link" href="#" data-act="noticeopen">What's new<i class="fa-solid fa-arrow-up-right-from-square"></i><span class="st-sr-only"> (opens in a new tab)</span></a><button type="button" class="stn-later" data-act="noticelater">Remind me in a week</button></div></section>`;
}

// The real page's rail foot: the settings panel. The notice sits just above it.
const noticeFoot = () => `${noticeLine()}<footer class="sts-foot"><button type="button" class="sts-settings" data-act="foundry" data-what="Stagehand's settings panel"><i class="fa-solid fa-gear"></i>Settings</button></footer>`;

if (NOTICE.on) {
  const railBeforeNotice = rail;
  // eslint-disable-next-line no-func-assign
  rail = function () { return railBeforeNotice().replace(/<\/aside>\s*$/, `${noticeFoot()}</aside>`); };
  addEventListener("message", (e) => {
    if (e.source !== parent || e.data?.type !== "notice") return;
    NOTICE.visible = e.data.visible;
    render();
  });
  if (parent !== window) parent.postMessage({ type: "notice-ready" }, "*");
}

A.noticeopen = (_id, _el, e) => {
  e?.preventDefault();
  notify(`Mockup: opens the Stagehand ${NOTICE.version} release page on GitHub in a new tab: what's new, and the download.`);
};
A.noticelater = () => {
  NOTICE.visible = false;
  render();
  if (parent !== window) parent.postMessage({ type: "notice-later", days: 7 }, "*");
};
