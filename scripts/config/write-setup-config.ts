// Writes config/setup-config.json from the bundled Setup config
// (packages/extension/src/adapters/config.ts). The extension and the app
// read that file from this repository once a day (REMOTE_CONFIG_URL) and use
// it when its revision is newer than the bundled one, so a Foundry build can
// be supported without a release. Usage: pnpm config:write, after changing
// the bundled config; a unit test fails while the two differ. The file's
// `latest` (the newest released Stagehand, set by hand after a release) is
// kept: the bundled config never has one.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BUNDLED_CONFIG } from "../../packages/extension/src/adapters/config.ts";

const path = join(
  import.meta.dirname,
  "..",
  "..",
  "config",
  "setup-config.json",
);
const before: unknown = existsSync(path)
  ? JSON.parse(readFileSync(path, "utf8"))
  : {};
const latest =
  typeof before === "object" && before !== null && "latest" in before
    ? { latest: before.latest }
    : {};
writeFileSync(
  path,
  `${JSON.stringify({ ...BUNDLED_CONFIG, ...latest }, null, 2)}\n`,
);
console.log(`Wrote ${path}`);
