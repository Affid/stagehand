// A newer Stagehand (docs/NEW-VERSION-NOTICE-PLAN.md): only installs nothing
// updates are told, the APK and an extension loaded unpacked, with a link to
// the release page built here from the version, never taken from the config.
import { isNewerVersion } from "@stagehand/shared/version";
import { RELEASE_VERSION } from "../release-version.ts";
import type { SerializedKeyValue } from "./kv.ts";

/**
 * How this copy was installed: the Android app, an extension loaded
 * unpacked (or a temporary Firefox add-on), one its browser updates (a store
 * install, a policy or another program), or not known.
 */
export type InstallType = "app" | "unpacked" | "auto-updated" | "unknown";

/** The browser's management.ExtensionInfo.installType, in our words. */
export function installTypeOf(browserType: string): InstallType {
  if (browserType === "development") return "unpacked";
  if (["normal", "admin", "sideload"].includes(browserType))
    return "auto-updated";
  return "unknown";
}

export interface NewVersion {
  readonly version: string;
  readonly url: string;
}

/** Remind me in a week: this version stays hidden until `until` (ms). */
export interface Snooze {
  readonly version: string;
  readonly until: number;
}

export const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

const RELEASES = "https://github.com/Affid/stagehand/releases/tag";

/** The release page for this kind of install: the app's or the extension's tag. */
export const releaseUrl = (
  install: "app" | "unpacked",
  version: string,
): string =>
  `${RELEASES}/stagehand-${install === "app" ? "app" : "extension"}-v${version}`;

export interface NewVersionInput {
  readonly current: string;
  readonly latest: string | undefined;
  readonly install: InstallType;
  readonly isDevBuild: boolean;
  readonly snooze: Snooze | undefined;
  /** Milliseconds since the epoch. */
  readonly now: number;
}

/**
 * Whether a page may show `value`: a plain version and one of our two
 * release pages, so a link drawn from it can only go there.
 */
export function isNewVersion(value: unknown): value is NewVersion {
  if (typeof value !== "object" || value === null) return false;
  const { version, url } = value as Partial<NewVersion>;
  if (typeof version !== "string" || !RELEASE_VERSION.test(version))
    return false;
  return (
    url === releaseUrl("app", version) ||
    url === releaseUrl("unpacked", version)
  );
}

/**
 * Hidden until `until`, but never more than a week from now: a later date
 * is a bad value or a clock set back, and counts as no snooze.
 */
const isSnoozed = (until: number, now: number): boolean =>
  now < until && until - now <= SNOOZE_MS;

/** The newer release to tell this install about, or undefined. */
export function newVersion(input: NewVersionInput): NewVersion | undefined {
  const { latest, install, snooze } = input;
  if (input.isDevBuild || latest === undefined) return undefined;
  if (install !== "app" && install !== "unpacked") return undefined;
  if (!isNewerVersion(latest, input.current)) return undefined;
  if (snooze?.version === latest && isSnoozed(snooze.until, input.now))
    return undefined;
  return { version: latest, url: releaseUrl(install, latest) };
}

const SNOOZE_KEY = "new-version-snooze";

const isSnooze = (value: unknown): value is Snooze =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Snooze).version === "string" &&
  Number.isFinite((value as Snooze).until);

/** The snooze, for this browser or app as a whole (not per server). */
export function newVersionStore(kv: SerializedKeyValue) {
  return {
    async newVersionSnooze(): Promise<Snooze | undefined> {
      const value = await kv.get<unknown>(SNOOZE_KEY);
      return isSnooze(value) ? value : undefined;
    },
    async snoozeNewVersion(version: string, until: number): Promise<void> {
      await kv.update<Snooze | null>(SNOOZE_KEY, null, () => ({
        version,
        until,
      }));
    },
  };
}
