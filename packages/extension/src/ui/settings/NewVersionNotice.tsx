// The popup's notice of a newer Stagehand: first under the title, since
// Chrome caps a popup at 600 px and the panel's foot is out of sight there.
// Only unpacked installs get one, so it says why; how to put the new one in
// place is theirs: they installed it by hand (owner, 2026-11-29).
import type { Translate } from "@stagehand/ui/i18n.ts";
import type { NewVersionView } from "./useNewVersion.ts";

export function NewVersionNotice(props: {
  readonly t: Translate;
  readonly view: NewVersionView;
}) {
  const { t, view } = props;
  const nv = view.newVersion;
  if (!nv) return null;
  return (
    <section class="stp-newver" aria-labelledby="stp-newver-h">
      <h2 id="stp-newver-h">{t("nv.out", { version: nv.version })}</h2>
      <p class="stp-muted stp-small">{t("nv.zip")}</p>
      <div class="stp-row">
        <a href={nv.url} target="_blank" rel="noopener noreferrer">
          {t("nv.whatsNew")} ↗
        </a>
        <button type="button" onClick={view.snooze}>
          {t("nv.later")}
        </button>
      </div>
    </section>
  );
}
