// The extension asks the browser how it was installed (new-version notice):
// thin glue over management.getSelf, which needs no permission.
import { afterEach, describe, expect, test, vi } from "vitest";
import { chromeInstallType } from "../../src/platform/chrome.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const withSelf = (getSelf: () => Promise<{ installType: string }>) =>
  vi.stubGlobal("chrome", { management: { getSelf } });

describe("chromeInstallType", () => {
  test("an unpacked extension says so", async () => {
    withSelf(() => Promise.resolve({ installType: "development" }));
    expect(await chromeInstallType()).toBe("unpacked");
  });

  test("a store install is updated by the browser", async () => {
    withSelf(() => Promise.resolve({ installType: "normal" }));
    expect(await chromeInstallType()).toBe("auto-updated");
  });

  test("no management API: unknown, and the reason is logged", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("chrome", {});
    expect(await chromeInstallType()).toBe("unknown");
    expect(log).toHaveBeenCalled();
  });

  test("a refused call: unknown", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    withSelf(() => Promise.reject(new Error("not allowed")));
    expect(await chromeInstallType()).toBe("unknown");
  });
});
