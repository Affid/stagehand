// @vitest-environment happy-dom
// A newer Stagehand (docs/NEW-VERSION-NOTICE-PLAN.md; approved mockup
// design/setup-page/notice.html): the line at Setup's rail foot, the card on
// the app's home, the popup's notice, and Remind me in a week in each.
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/preact";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { NewVersion } from "../../src/background/new-version.ts";
import type { ExtensionMessage, SetupState } from "../../src/messages.ts";
import { AppHome } from "../../src/ui/app-home/AppHome.tsx";
import { createBackStack } from "../../src/ui/app-home/back.ts";
import type { SettingsPlatform } from "../../src/ui/settings/platform.ts";
import { SettingsPanel } from "../../src/ui/settings/SettingsPanel.tsx";
import { el, renderUi, sent, setupState } from "./harness.tsx";

afterEach(cleanup);

const NV: NewVersion = {
  version: "0.5.1",
  url: "https://github.com/Affid/stagehand/releases/tag/stagehand-extension-v0.5.1",
};
const APP_NV: NewVersion = {
  version: "0.5.1",
  url: "https://github.com/Affid/stagehand/releases/tag/stagehand-app-v0.5.1",
};
const SNOOZE = { kind: "snooze-new-version", version: "0.5.1" };

describe("Setup: one line at the rail's foot, above Settings", () => {
  test("nothing when there is no newer Stagehand", () => {
    const { container } = renderUi("shell");
    expect(container.querySelector(".sts-newver")).toBeNull();
  });

  test("the line names the version, links its release page, and sits above Settings", () => {
    const { container } = renderUi("shell", { data: { newVersion: NV } });
    const line = el(container, ".sts-foot .sts-newver");
    expect(line.getAttribute("aria-label")).toBe("A newer Stagehand");
    expect(within(line).getByText("Stagehand 0.5.1 is out")).toBeTruthy();
    const link = within(line).getByRole("link", { name: /What's new/ });
    expect(link.getAttribute("href")).toBe(NV.url);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.textContent).toContain("(opens in a new tab)");
    const settings = el(container, ".sts-foot .sts-settings");
    expect(
      line.compareDocumentPosition(settings) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test("Remind me in a week asks the background and the line goes", async () => {
    const after: SetupState = setupState();
    const { container, send } = renderUi("shell", {
      data: { newVersion: NV },
      reply: (m) => (m.kind === "snooze-new-version" ? after : {}),
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Remind me in a week" }),
    );
    await waitFor(() => {
      expect(container.querySelector(".sts-newver")).toBeNull();
    });
    expect(sent(send)).toContainEqual(SNOOZE);
  });
});

/** A popup or home platform whose background knows of `nv` until snoozed. */
function platformWith(nv: NewVersion | null, app = false) {
  let current = nv;
  const send = vi.fn((m: ExtensionMessage): Promise<unknown> => {
    if (m.kind === "new-version")
      return Promise.resolve({ newVersion: current });
    if (m.kind === "snooze-new-version") {
      current = null;
      return Promise.resolve({ newVersion: null });
    }
    return Promise.resolve({ servers: [] });
  });
  const links = {
    serverHref: (id: string) => `${id}/setup`,
    check: () => Promise.resolve("14.370"),
  };
  const platform: SettingsPlatform = {
    send,
    permissions: {
      request: () => Promise.resolve(true),
      contains: () => Promise.resolve(false),
      remove: () => Promise.resolve(true),
    },
    currentTab: () => Promise.resolve(undefined),
    reload: () => Promise.resolve(),
    isFoundry: () => Promise.resolve(false),
    build: "0.5.0 · abc1234",
    ...(app ? { app: links } : {}),
  };
  return { platform, send, links };
}

describe("the extension's popup: first, under the title", () => {
  test("nothing when there is no newer Stagehand", async () => {
    const { platform, send } = platformWith(null);
    render(<SettingsPanel platform={platform} />);
    await waitFor(() => {
      expect(sent(send)).toContainEqual({ kind: "new-version" });
    });
    expect(screen.queryByText(/is out/)).toBeNull();
  });

  test("the notice says why it shows and links the release; how to install is theirs", async () => {
    const { platform } = platformWith(NV);
    const { container } = render(<SettingsPanel platform={platform} />);
    const heading = await screen.findByRole("heading", {
      name: "Stagehand 0.5.1 is out",
    });
    const box = heading.closest("section")!;
    expect(container.querySelector("main > h1")?.nextElementSibling).toBe(box);
    expect(box.textContent).toContain(
      "Your browser doesn't update a Stagehand loaded from a zip.",
    );
    // They installed it by hand, so they know how and where (owner).
    expect(box.textContent).not.toContain("chrome://extensions");
    const link = within(box).getByRole("link", { name: /What's new/ });
    expect(link.getAttribute("href")).toBe(NV.url);
    expect(link.getAttribute("target")).toBe("_blank");
  });

  test("Remind me in a week hides it and tells the background", async () => {
    const { platform, send } = platformWith(NV);
    render(<SettingsPanel platform={platform} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Remind me in a week" }),
    );
    await waitFor(() => {
      expect(screen.queryByText(/is out/)).toBeNull();
    });
    expect(sent(send)).toContainEqual(SNOOZE);
  });
});

describe("the app's home: a card just above the build line", () => {
  const show = (nv: NewVersion | null) => {
    const w = platformWith(nv, true);
    const view = render(
      <AppHome
        platform={w.platform}
        app={w.links}
        back={createBackStack()}
        open={() => undefined}
        now={() => Date.parse("2026-12-01T12:00:00.000Z")}
      />,
    );
    return { ...view, ...w };
  };

  test("nothing when there is no newer Stagehand", async () => {
    const { send } = show(null);
    await waitFor(() => {
      expect(sent(send)).toContainEqual({ kind: "new-version" });
    });
    expect(screen.queryByText(/is out/)).toBeNull();
  });

  test("the card links the app's release page, with what's new and the APK", async () => {
    const { container } = show(APP_NV);
    const title = await screen.findByText("Stagehand 0.5.1 is out");
    const card = title.closest("section")!;
    expect(card.getAttribute("aria-label")).toBe("A newer Stagehand");
    expect(card.nextElementSibling).toBe(el(container, ".sth-foot"));
    const link = within(card).getByRole("link");
    expect(link.getAttribute("href")).toBe(APP_NV.url);
    expect(link.textContent).toContain("What's new, and the APK, on GitHub");
  });

  test("Remind me in a week hides it and tells the background", async () => {
    const { send } = show(APP_NV);
    fireEvent.click(
      await screen.findByRole("button", { name: "Remind me in a week" }),
    );
    await waitFor(() => {
      expect(screen.queryByText(/is out/)).toBeNull();
    });
    expect(sent(send)).toContainEqual(SNOOZE);
  });
});
