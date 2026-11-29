// The router and a newer Stagehand (docs/NEW-VERSION-NOTICE-PLAN.md): Setup's
// state carries it, the popup and the app's home ask for it, and Remind me
// in a week hides it for this browser or app until then.
import { describe, expect, test, vi } from "vitest";
import { BUNDLED_CONFIG } from "../../src/adapters/config.ts";
import { memoryKeyValue, serialized } from "../../src/background/kv.ts";
import type { InstallType } from "../../src/background/new-version.ts";
import { type RouterDeps, route } from "../../src/background/router.ts";
import { createState } from "../../src/background/state.ts";
import type { SetupState } from "../../src/messages.ts";

const S = "http://localhost:30000";
const EXT = "chrome-extension://ext/";
const DAY = 24 * 60 * 60 * 1000;
const START = Date.parse("2026-12-01T12:00:00.000Z");
const APP_RELEASE =
  "https://github.com/Affid/stagehand/releases/tag/stagehand-app-v0.5.1";

function deps(
  opts: {
    readonly install?: InstallType;
    readonly latest?: string;
    readonly notice?: boolean;
  } = {},
) {
  const clock = { at: START };
  const d: RouterDeps = {
    state: createState(serialized(memoryKeyValue())),
    scripting: {
      hasPermission: vi.fn().mockResolvedValue(true),
      registeredIds: vi.fn().mockResolvedValue([]),
      unregister: vi.fn().mockResolvedValue(undefined),
      register: vi.fn().mockResolvedValue(undefined),
      removePermission: vi.fn().mockResolvedValue(undefined),
    },
    releases: { permitted: vi.fn(), fetchText: vi.fn() },
    openSettings: vi.fn(),
    extensionId: "ext",
    extensionUrl: EXT,
    extensionVersion: "0.5.0",
    loadConfig: () =>
      Promise.resolve({ ...BUNDLED_CONFIG, latest: opts.latest ?? "0.5.1" }),
    now: () => new Date(clock.at).toISOString(),
    uuid: () => "id",
    ...(opts.notice === false
      ? {}
      : {
          newVersion: {
            installType: () => Promise.resolve(opts.install ?? "app"),
            isDevBuild: false,
          },
        }),
  };
  return { d, clock };
}

const fromPanel = { id: "ext", url: `${EXT}popup.html`, fromTab: false };
const fromSetup = { id: "ext", url: `${S}/setup`, fromTab: true };

async function withServer(d: RouterDeps): Promise<void> {
  await route(d, { kind: "register-server", server: `${S}/` }, fromPanel);
}

const setupState = async (d: RouterDeps): Promise<SetupState> =>
  (await route(d, { kind: "get-state" }, fromSetup)) as SetupState;

describe("router: Setup's state names a newer Stagehand", () => {
  test("the app's Setup gets the version and its release page", async () => {
    const { d } = deps();
    await withServer(d);
    expect((await setupState(d)).newVersion).toEqual({
      version: "0.5.1",
      url: APP_RELEASE,
    });
  });

  test("nothing when the browser updates the extension", async () => {
    const { d } = deps({ install: "auto-updated" });
    await withServer(d);
    expect((await setupState(d)).newVersion).toBeUndefined();
  });

  test("nothing when the running version is the newest", async () => {
    const { d } = deps({ latest: "0.5.0" });
    await withServer(d);
    expect((await setupState(d)).newVersion).toBeUndefined();
  });

  test("nothing from a background that doesn't check (tests, tools)", async () => {
    const { d } = deps({ notice: false });
    await withServer(d);
    expect((await setupState(d)).newVersion).toBeUndefined();
  });
});

describe("router: the popup and the app's home ask for it", () => {
  test("an extension page gets it", async () => {
    const { d } = deps({ install: "unpacked" });
    expect(await route(d, { kind: "new-version" }, fromPanel)).toEqual({
      newVersion: {
        version: "0.5.1",
        url: "https://github.com/Affid/stagehand/releases/tag/stagehand-extension-v0.5.1",
      },
    });
  });

  test("null when there is none", async () => {
    const { d } = deps({ install: "auto-updated" });
    expect(await route(d, { kind: "new-version" }, fromPanel)).toEqual({
      newVersion: null,
    });
  });

  test("a web page can't ask: Setup has it in its state", async () => {
    const { d } = deps();
    await withServer(d);
    await expect(
      route(d, { kind: "new-version" }, fromSetup),
    ).rejects.toThrow();
  });
});

describe("router: Remind me in a week", () => {
  test("from Setup: hidden for a week, back on the seventh day", async () => {
    const { d, clock } = deps();
    await withServer(d);
    const after = (await route(
      d,
      { kind: "snooze-new-version", version: "0.5.1" },
      fromSetup,
    )) as SetupState;
    expect(after.newVersion).toBeUndefined();
    clock.at = START + 7 * DAY - 1;
    expect((await setupState(d)).newVersion).toBeUndefined();
    clock.at = START + 7 * DAY;
    expect((await setupState(d)).newVersion?.version).toBe("0.5.1");
  });

  test("from the popup or the app's home: the answer says it's hidden", async () => {
    const { d } = deps();
    expect(
      await route(
        d,
        { kind: "snooze-new-version", version: "0.5.1" },
        fromPanel,
      ),
    ).toEqual({ newVersion: null });
    expect(await route(d, { kind: "new-version" }, fromPanel)).toEqual({
      newVersion: null,
    });
  });

  test("one snooze covers every server and page of this browser or app", async () => {
    const { d } = deps();
    await withServer(d);
    await route(d, { kind: "snooze-new-version", version: "0.5.1" }, fromPanel);
    expect((await setupState(d)).newVersion).toBeUndefined();
  });

  test("a newer release than the snoozed one shows at once", async () => {
    const { d } = deps({ latest: "0.5.2" });
    await route(d, { kind: "snooze-new-version", version: "0.5.1" }, fromPanel);
    expect(await route(d, { kind: "new-version" }, fromPanel)).toEqual({
      newVersion: expect.objectContaining({ version: "0.5.2" }),
    });
  });

  test("only a plain version number is accepted", async () => {
    const { d } = deps();
    for (const version of ["", "latest", "1.2", "x".repeat(100)])
      await expect(
        route(d, { kind: "snooze-new-version", version }, fromPanel),
      ).rejects.toThrow();
  });
});

describe("router: the notice never breaks Setup", () => {
  test("a failing read leaves it out of the state, logged", async () => {
    const { d } = deps();
    await withServer(d);
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const broken: RouterDeps = {
      ...d,
      state: {
        ...d.state,
        newVersionSnooze: () => Promise.reject(new Error("storage is gone")),
      },
    };
    const state = await setupState(broken);
    expect(state.server).toBe(S);
    expect(state.newVersion).toBeUndefined();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
