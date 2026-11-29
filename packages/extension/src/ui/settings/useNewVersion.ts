// A newer Stagehand for the popup and the app's home (new-version notice):
// asked of the background once, and Remind me in a week.
import { logError } from "@stagehand/shared/log";
import { useCallback, useEffect, useState } from "preact/hooks";
import { isNewVersion, type NewVersion } from "../../background/new-version.ts";
import type { SettingsPlatform } from "./platform.ts";

export interface NewVersionView {
  readonly newVersion: NewVersion | null;
  readonly snooze: () => void;
}

const answer = (reply: unknown): NewVersion | null => {
  const value = (reply as { newVersion?: unknown } | null)?.newVersion;
  return isNewVersion(value) ? value : null;
};

export function useNewVersion(platform: SettingsPlatform): NewVersionView {
  const [newVersion, setNewVersion] = useState<NewVersion | null>(null);
  useEffect(() => {
    let live = true;
    platform
      .send({ kind: "new-version" })
      .then((reply) => {
        if (live) setNewVersion(answer(reply));
      })
      .catch((error: unknown) => {
        logError("settings", error);
      });
    return () => {
      live = false;
    };
  }, [platform]);
  const snooze = useCallback(() => {
    if (!newVersion) return;
    // Gone at once; the background's answer settles it.
    setNewVersion(null);
    platform
      .send({ kind: "snooze-new-version", version: newVersion.version })
      .then((reply) => {
        setNewVersion(answer(reply));
      })
      .catch((error: unknown) => {
        logError("settings", error);
      });
  }, [platform, newVersion]);
  return { newVersion, snooze };
}
