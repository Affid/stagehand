// A newer Stagehand (docs/NEW-VERSION-NOTICE-PLAN.md; approved mockup
// design/setup-page/notice.html) on the real pages, with the cached config
// naming a newer release: the unpacked extension's Setup rail and popup, the
// app's Setup rail and home, and Remind me in a week from each. Dev builds
// never tell, so this runs on a release build
// (`pnpm --filter @stagehand/extension build:release`) and skips otherwise.
import { expect, type Page, test } from "@playwright/test";
import {
  createAdminClient,
  shutdownWorld,
} from "../../scripts/foundry/admin.ts";
import { loadFoundryEnv } from "../../scripts/foundry/env.ts";
import { BUNDLED_CONFIG } from "../../packages/extension/src/adapters/config.ts";
import manifest from "../../packages/extension/static/manifest.json" with { type: "json" };
import { launchApp, openAppSetupAsAdmin } from "../app/harness.ts";
import {
  loadExtension,
  openSetupAsAdmin,
  SCREENS,
  settingsUrl,
  storage,
} from "./extension.ts";
import { ON_APP } from "./target.ts";

const env = loadFoundryEnv();
const [major, minor] = manifest.version.split(".").map(Number);
/** The next minor release after the one under test. */
const NEWER = `${String(major)}.${String((minor ?? 0) + 1)}.0`;
const RELEASES = "https://github.com/Affid/stagehand/releases/tag";
/** A fresh cached config naming NEWER, as a day's fetch would leave it. */
const CACHED = {
  setupConfig: {
    fetchedAt: Date.now(),
    config: { ...BUNDLED_CONFIG, latest: NEWER },
  },
};

// Both targets are covered here, each with its own harness.
test.skip(ON_APP, "runs both targets in the extension run");
test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const admin = await createAdminClient(env.url);
  await shutdownWorld(admin, env.adminPassword);
  await admin.dispose();
});

const line = (page: Page) => page.locator(".sts-foot .sts-newver");

/** A dev build shows its label in the rail's foot and never tells. */
async function skipOnDevBuild(page: Page): Promise<void> {
  const dev = await page.locator(".sts-foot .sts-build").count();
  test.skip(dev > 0, "a dev build never tells: run on build:release");
}

test("the unpacked extension: the rail's line, the popup's notice, Remind me", async () => {
  const ext = await loadExtension();
  try {
    await ext.worker.evaluate((i) => chrome.storage.local.set(i), CACHED);
    const page = await ext.context.newPage();
    await openSetupAsAdmin(ext, page, env.url, env.adminPassword);
    await skipOnDevBuild(page);

    await expect(line(page)).toContainText(`Stagehand ${NEWER} is out`);
    const link = line(page).getByRole("link", { name: /What's new/ });
    await expect(link).toHaveAttribute(
      "href",
      `${RELEASES}/stagehand-extension-v${NEWER}`,
    );
    await expect(link).toHaveAttribute("target", "_blank");
    // Above Settings, inside the rail.
    const box = await line(page).boundingBox();
    const settings = await page
      .locator(".sts-foot .sts-settings")
      .boundingBox();
    expect(box && settings && box.y < settings.y).toBe(true);
    await page.locator(".sts-rail").screenshot({
      path: `${SCREENS}/new-version-setup-rail.png`,
    });

    const panel = await ext.context.newPage();
    await panel.setViewportSize({ width: 380, height: 600 });
    await panel.goto(settingsUrl(ext));
    const notice = panel.locator(".stp-newver");
    await expect(notice).toContainText(`Stagehand ${NEWER} is out`);
    await expect(notice).toContainText(
      "Your browser doesn't update a Stagehand loaded from a zip.",
    );
    // First under the title: Chrome caps a popup at 600 px.
    await expect(panel.locator("main > h1 + .stp-newver")).toHaveCount(1);
    await panel.screenshot({ path: `${SCREENS}/new-version-popup.png` });

    await notice.getByRole("button", { name: "Remind me in a week" }).click();
    await expect(notice).toHaveCount(0);
    const stored = await storage(ext.worker);
    const snooze = stored["new-version-snooze"] as
      { readonly version?: unknown; readonly until?: unknown } | undefined;
    expect(snooze?.version).toBe(NEWER);
    expect(typeof snooze?.until).toBe("number");
    // One snooze for this browser: Setup's line is gone too.
    await page.reload();
    await page.locator("#st-shell-root .sts-foot").waitFor();
    await expect(line(page)).toHaveCount(0);
  } finally {
    await ext.context.close();
  }
});

test("the app: the rail's line on a phone, the home's card, Remind me", async () => {
  const app = await launchApp({ device: "phone" });
  try {
    app.native.kv.set("setupConfig", JSON.stringify(CACHED.setupConfig));
    const page = await app.context.newPage();
    await openAppSetupAsAdmin(app, page, env.url, env.adminPassword);
    await skipOnDevBuild(page);

    // The worlds tab is the rail: the line is at its end, above Settings.
    await line(page).scrollIntoViewIfNeeded();
    await expect(line(page)).toContainText(`Stagehand ${NEWER} is out`);
    await expect(
      line(page).getByRole("link", { name: /What's new/ }),
    ).toHaveAttribute("href", `${RELEASES}/stagehand-app-v${NEWER}`);
    await page.screenshot({ path: `${SCREENS}/new-version-app-setup.png` });

    const home = await app.home();
    const card = home.locator(".sth-newver");
    await expect(card).toContainText(`Stagehand ${NEWER} is out`);
    await expect(card.getByRole("link")).toHaveAttribute(
      "href",
      `${RELEASES}/stagehand-app-v${NEWER}`,
    );
    // Just above the build line.
    await expect(home.locator(".sth-newver + .sth-foot")).toHaveCount(1);
    await home.screenshot({ path: `${SCREENS}/new-version-app-home.png` });

    await card.getByRole("button", { name: "Remind me in a week" }).click();
    await expect(card).toHaveCount(0);
    await page.reload();
    await page
      .locator("#st-shell-root .sts-foot")
      .waitFor({ state: "attached" });
    await expect(line(page)).toHaveCount(0);
  } finally {
    await app.close();
  }
});
