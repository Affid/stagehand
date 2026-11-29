// A newer Stagehand (docs/NEW-VERSION-NOTICE-PLAN.md): who is told, the
// release page each is sent to, and Remind me in a week.
import { describe, expect, test } from "vitest";
import {
  installTypeOf,
  type NewVersionInput,
  newVersion,
  releaseUrl,
  SNOOZE_MS,
} from "../../src/background/new-version.ts";

const NOW = Date.parse("2026-12-01T12:00:00.000Z");

const input = (over: Partial<NewVersionInput> = {}): NewVersionInput => ({
  current: "0.5.0",
  latest: "0.5.1",
  install: "app",
  isDevBuild: false,
  snooze: undefined,
  now: NOW,
  ...over,
});

describe("newVersion: who is told", () => {
  test("the app hears of a newer release, with the app's release page", () => {
    expect(newVersion(input())).toEqual({
      version: "0.5.1",
      url: "https://github.com/Affid/stagehand/releases/tag/stagehand-app-v0.5.1",
    });
  });

  test("an unpacked extension hears of it, with the extension's release page", () => {
    expect(newVersion(input({ install: "unpacked" }))).toEqual({
      version: "0.5.1",
      url: "https://github.com/Affid/stagehand/releases/tag/stagehand-extension-v0.5.1",
    });
  });

  test("an extension its browser updates never does", () => {
    expect(newVersion(input({ install: "auto-updated" }))).toBeUndefined();
  });

  test("nor one whose install type couldn't be read", () => {
    expect(newVersion(input({ install: "unknown" }))).toBeUndefined();
  });

  test("nor a dev build", () => {
    expect(newVersion(input({ isDevBuild: true }))).toBeUndefined();
  });

  test("the same or an older release says nothing", () => {
    expect(newVersion(input({ latest: "0.5.0" }))).toBeUndefined();
    expect(newVersion(input({ latest: "0.4.0" }))).toBeUndefined();
  });

  test("no release in the config says nothing", () => {
    expect(newVersion(input({ latest: undefined }))).toBeUndefined();
  });

  test("versions compare by number, not as text", () => {
    expect(newVersion(input({ current: "0.9.0", latest: "0.10.0" }))).toEqual(
      expect.objectContaining({ version: "0.10.0" }),
    );
  });
});

describe("newVersion: Remind me in a week", () => {
  const snoozed = { version: "0.5.1", until: NOW + SNOOZE_MS };

  test("a week is seven days", () => {
    expect(SNOOZE_MS).toBe(7 * 24 * 60 * 60 * 1000);
  });

  test("hidden until the date", () => {
    expect(newVersion(input({ snooze: snoozed }))).toBeUndefined();
    expect(
      newVersion(input({ snooze: snoozed, now: snoozed.until - 1 })),
    ).toBeUndefined();
  });

  test("back on the date", () => {
    expect(newVersion(input({ snooze: snoozed, now: snoozed.until }))).toEqual(
      expect.objectContaining({ version: "0.5.1" }),
    );
  });

  test("a snooze reaching past a week from now (a bad value, or the clock set back) counts as none", () => {
    for (const until of [NOW + SNOOZE_MS + 1, Number.POSITIVE_INFINITY])
      expect(
        newVersion(input({ snooze: { version: "0.5.1", until } })),
      ).toEqual(expect.objectContaining({ version: "0.5.1" }));
  });

  test("a newer release shows at once while an older one is snoozed", () => {
    expect(newVersion(input({ snooze: snoozed, latest: "0.5.2" }))).toEqual(
      expect.objectContaining({ version: "0.5.2" }),
    );
  });
});

describe("installTypeOf: the browser's word for how it installed us", () => {
  test("loaded unpacked (or a temporary Firefox add-on)", () => {
    expect(installTypeOf("development")).toBe("unpacked");
  });

  test("a store install, a policy or another program: the browser updates it", () => {
    for (const t of ["normal", "admin", "sideload"])
      expect(installTypeOf(t)).toBe("auto-updated");
  });

  test("anything else is unknown", () => {
    for (const t of ["other", "", "something new"])
      expect(installTypeOf(t)).toBe("unknown");
  });
});

describe("releaseUrl", () => {
  test("is built from the version, never taken from the config", () => {
    expect(releaseUrl("app", "1.2.3")).toBe(
      "https://github.com/Affid/stagehand/releases/tag/stagehand-app-v1.2.3",
    );
    expect(releaseUrl("unpacked", "1.2.3")).toBe(
      "https://github.com/Affid/stagehand/releases/tag/stagehand-extension-v1.2.3",
    );
  });
});
