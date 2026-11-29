// config/setup-config.json is what the extension and the app read from the
// repository once a day (REMOTE_CONFIG_URL): it must pass the same checks a
// downloaded config does, and match the bundled config until a newer
// revision is published on purpose (pnpm config:write). Its `latest`, the
// newest released Stagehand, is set by hand once a release is out
// (CONTRIBUTING, Releases) and is the one part the bundled config never has.
import { isNewerVersion } from "@stagehand/shared/version";
import { describe, expect, test } from "vitest";
import published from "../../../config/setup-config.json" with { type: "json" };
import manifest from "../static/manifest.json" with { type: "json" };
import {
  BUNDLED_CONFIG,
  REMOTE_CONFIG_URL,
  SetupConfigSchema,
} from "../src/adapters/config.ts";

const { latest, ...adapters } = published as typeof published & {
  readonly latest?: string;
};

describe("the published Setup config", () => {
  test("is a valid Setup config", () => {
    expect(SetupConfigSchema.safeParse(published).success).toBe(true);
  });

  test("is the bundled config (pnpm config:write after changing it)", () => {
    expect(adapters).toEqual(BUNDLED_CONFIG);
  });

  test("is where the extension and the app look for it", () => {
    expect(REMOTE_CONFIG_URL).toBe(
      "https://raw.githubusercontent.com/Affid/stagehand/main/config/setup-config.json",
    );
  });

  test("names a released version as the newest, if any", () => {
    if (latest === undefined) return;
    expect(SetupConfigSchema.parse(published).latest).toBe(latest);
    // A version this repository hasn't built yet can't have been released.
    expect(isNewerVersion(latest, manifest.version)).toBe(false);
  });
});
