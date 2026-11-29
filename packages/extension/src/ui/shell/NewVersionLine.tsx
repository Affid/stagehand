// One quiet line at the rail's foot, above Settings, when a newer Stagehand
// is out (APK and unpacked installs only; docs/NEW-VERSION-NOTICE-PLAN.md).
// The rail is the phone's worlds tab too, so every layout has it.
import { Icon } from "@stagehand/ui/common/widgets.tsx";
import { isNewVersion } from "../../background/new-version.ts";
import { useUi } from "../context.ts";

export function NewVersionLine() {
  const { state, actions, t } = useUi();
  const nv = state.data.newVersion;
  if (!isNewVersion(nv)) return null;
  return (
    <section class="sts-newver" aria-label={t("nv.aria")}>
      <p>
        <Icon name="circle-arrow-up" />
        <span>{t("nv.out", { version: nv.version })}</span>
      </p>
      <div class="acts">
        <a href={nv.url} target="_blank" rel="noopener noreferrer">
          {t("nv.whatsNew")}
          <Icon name="arrow-up-right-from-square" />
          <span class="st-sr-only"> {t("news.newTab")}</span>
        </a>
        <button
          type="button"
          onClick={() => void actions.snoozeNewVersion(nv.version)}
        >
          {t("nv.later")}
        </button>
      </div>
    </section>
  );
}
