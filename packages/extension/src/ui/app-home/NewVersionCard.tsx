// The home's card for a newer Stagehand, just above the build line: a tap
// opens the app's release page in the browser (native opens tapped outside
// links in a Custom Tab), with what's new and the APK.
import type { Translate } from "@stagehand/ui/i18n.ts";
import type { NewVersionView } from "../settings/useNewVersion.ts";
import { ArrowUpCircle, External } from "./icons.tsx";

export function NewVersionCard(props: {
  readonly t: Translate;
  readonly view: NewVersionView;
}) {
  const { t, view } = props;
  const nv = view.newVersion;
  if (!nv) return null;
  return (
    <section class="sth-card sth-newver" aria-label={t("nv.aria")}>
      <a class="sth-row" href={nv.url}>
        <span class="sth-row-icon">
          <ArrowUpCircle />
        </span>
        <span class="sth-row-text">
          <b>{t("nv.out", { version: nv.version })}</b>
          <span>{t("nv.homeSub")}</span>
        </span>
        <span class="sth-newver-ext">
          <External />
        </span>
      </a>
      <div class="sth-newver-acts">
        <button type="button" class="sth-quiet" onClick={view.snooze}>
          {t("nv.later")}
        </button>
      </div>
    </section>
  );
}
