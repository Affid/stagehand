// The new-version notice playground (docs/NEW-VERSION-NOTICE-PLAN.md, approved 2026-11-29): the line
// in each place, What's new, Remind me in a week, and the line coming back a week later.
import { chromium } from "@playwright/test";
const dir = new URL("../", import.meta.url).pathname;
const b = await chromium.launch(); const errs = [];
const p = await (await b.newContext({ viewport: { width: 1700, height: 1150 } })).newPage();
p.on("pageerror", (e) => errs.push(e.message));
const shot = (n) => p.screenshot({ path: `${dir}out/shots/${n}.png` });
const fail = (msg) => errs.push(`check: ${msg}`);
const expect = (ok, msg) => { if (!ok) fail(msg); };
const f = () => p.frameLocator("#view");
const count = (sel) => f().locator(sel).count();
const passDays = async (n) => { for (let i = 0; i < n; i++) await p.click("#next"); await p.waitForTimeout(150); };
const r = {};

await p.goto(`file://${dir}out/notice.html`); await p.waitForTimeout(1200);
expect(await p.locator("[data-later], [data-hp]").count() === 0, "no variant switches are left");
r.setup = await f().locator(".stn").innerText();
expect(/Stagehand 0\.5\.1 is out/.test(r.setup), "Setup shows the line");
expect(/What's new/.test(r.setup) && /Remind me in a week/.test(r.setup), "the line has What's new and Remind me in a week");
expect(await count(".sts-foot .sts-settings") === 1, "Settings stays below it");
await shot("notice-1-setup");
await f().locator(".stn-link").click(); await p.waitForTimeout(200);
r.toast = await f().locator("#notifications li").last().innerText();
expect(/release page/.test(r.toast), "What's new says it opens the release page");

await f().getByRole("button", { name: "Remind me in a week" }).click(); await p.waitForTimeout(200);
expect(await count(".stn") === 0, "Remind me hides the line");
r.day = await p.locator("#day").innerText();
expect(/back on day 7/.test(r.day), "the bar says it comes back on day 7");
await passDays(6);
expect(await count(".stn") === 0, "still hidden on day 6");
await passDays(1);
expect(await count(".stn") === 1, "back on day 7");

await p.click('[data-place="phone"]'); await p.waitForTimeout(1500);
expect(await count(".stn") === 1, "the phone's worlds tab shows the line");
await f().locator(".stn").scrollIntoViewIfNeeded();
await shot("notice-2-phone");

await p.click('[data-place="home"]'); await p.waitForTimeout(1200);
r.home = await f().locator(".stn-card").innerText();
expect(/Stagehand 0\.5\.1 is out/.test(r.home) && /APK/.test(r.home), "the app home has the card");
r.homeNext = await f().locator("#notice").evaluate((n) => n.nextElementSibling?.className);
expect(r.homeNext === "sth-foot", "the card sits just above the build line");
await shot("notice-3-home");
await f().getByRole("button", { name: "Remind me in a week" }).click(); await p.waitForTimeout(150);
expect(await count(".stn-card") === 0, "Remind me hides the card");
await passDays(7);
expect(await count(".stn-card") === 1, "the card comes back a week later");

await p.click('[data-place="popup"]'); await p.waitForTimeout(1000);
r.popup = await f().locator(".stn-pop").innerText();
expect(/loaded from a zip\./.test(r.popup) && !/chrome:\/\/extensions/.test(r.popup), "the popup says why, not how to install");
r.popupFirst = await f().locator("main.stp").evaluate((m) => m.children[1]?.id);
expect(r.popupFirst === "notice", "the popup's notice comes first, under the title");
await shot("notice-4-popup");

console.log(JSON.stringify(r, null, 1));
console.log(errs);
await b.close();
