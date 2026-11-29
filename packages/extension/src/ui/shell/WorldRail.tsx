// The rail on the left: the Library, then the worlds in Foundry's order
// with a filter, Create World and each world's flags.
import type { WorldInfo } from "@stagehand/shared/world";
import { useMemo, useRef, useState } from "preact/hooks";
import { useScrollFade } from "../common/scroll-fade.ts";
import { BUILD, IS_DEV_BUILD } from "../../build-info.ts";
import { Icon } from "@stagehand/ui/common/widgets.tsx";
import { useUi } from "../context.ts";
import { updatesCount } from "../model/package-updates.ts";
import type { Progress } from "../../page-progress.ts";
import { installsRunning } from "../tasks.ts";
import { runPosition } from "../package-install.ts";
import { ago, plural, type Translate } from "@stagehand/ui/i18n.ts";
import { worldOrder } from "@stagehand/ui/model/order.ts";
import { systemTitle } from "../model/system.ts";
import { worldModules } from "@stagehand/ui/model/world-modules.ts";
import { age, type WorldRow, worldRow } from "../model/worlds.ts";
import { NewVersionLine } from "./NewVersionLine.tsx";
import { RailNews } from "./RailNews.tsx";
import { cssImage, filterWorlds, type Route } from "./route.ts";

/** "3 days ago", or "never played" when Foundry has no date. */
export function useLastPlayed(): (world: WorldInfo) => string {
  const { t } = useUi();
  return (world) => {
    const when = world.lastPlayed ?? "";
    return Number.isFinite(Date.parse(when))
      ? ago(t, age(when, Date.now()))
      : t("shell.neverPlayed");
  };
}

/** A problem at the next launch, with the queued count (prototype railFlag). */
function ProblemFlag(props: {
  readonly problems: number;
  readonly queued: number;
}) {
  const { t } = useUi();
  return (
    <span class="flag p" title={plural(t, "grid.problems", props.problems)}>
      <Icon name="triangle-exclamation" />{" "}
      {props.queued
        ? t("shell.queued", { n: props.queued })
        : t("shell.problem")}
    </span>
  );
}

/** Favourite, lock, queued changes and problems, after the title. */
function Marks(props: { readonly row: WorldRow; readonly problems: number }) {
  const { t } = useUi();
  const { world, pending, attention } = props.row;
  return (
    <span class="marks">
      {world.favorite ? (
        <i
          class="fa-solid fa-star sts-wfav"
          role="img"
          aria-label={t("shell.favorite")}
        />
      ) : null}
      {world.locked ? (
        <i
          class="fa-solid fa-lock sts-wlock"
          role="img"
          aria-label={t("shell.locked")}
        />
      ) : null}
      {props.problems > 0 ? (
        <ProblemFlag problems={props.problems} queued={pending.length} />
      ) : pending.length > 0 ? (
        <span class="flag q" title={t("shell.queuedHint")}>
          {t("shell.queued", { n: pending.length })}
        </span>
      ) : null}
      {attention ? (
        <i
          class="fa-solid fa-triangle-exclamation flag a"
          role="img"
          aria-label={t("shell.attention")}
          title={t(`shell.why.${attention}`)}
        />
      ) : null}
    </span>
  );
}

function WorldItem(props: {
  readonly world: WorldInfo;
  readonly current: boolean;
}) {
  const { state, store } = useUi();
  const { world } = props;
  const lastPlayed = useLastPlayed();
  const row = worldRow(state.data, world);
  // Problems only count where the companion reports the modules.
  const model = worldModules(state.data, world.id);
  const problems = model.tracked ? model.problems : 0;
  const image = cssImage(world.background, location.origin);
  return (
    <li class="sts-world-item">
      <button
        type="button"
        class={`sts-world${props.current ? " sts-on" : ""}`}
        data-world={world.id}
        aria-current={props.current ? "page" : undefined}
        onClick={() =>
          // Another world: its details panel starts closed, as the prototype.
          store.set({
            route: { kind: "world", worldId: world.id },
            ...(props.current ? {} : { panel: null, side: null }),
          })
        }
      >
        <span
          class="thumb"
          style={image ? { backgroundImage: image } : undefined}
          aria-hidden="true"
        />
        <strong>{world.title}</strong>
        <Marks row={row} problems={problems} />
        <span class="meta">
          {systemTitle(state.data.setup, world.system)} · {lastPlayed(world)}
        </span>
      </button>
    </li>
  );
}

/**
 * "Updating Sequencer…" or "Updating 3 packages…" (updates plan, phase 1);
 * "Installing…" when one of them isn't installed yet (Foundry's installer).
 */
function updatingLine(
  t: Translate,
  installs: readonly Progress[],
  known: readonly { readonly id: string; readonly title: string }[],
): string {
  const titles = installs.map(
    (x) => known.find((p) => p.id === x.packageId)?.title,
  );
  const allKnown = titles.every((title) => title !== undefined);
  const [only] = installs;
  if (installs.length === 1 && only)
    return t(allKnown ? "shell.updatingOne" : "shell.installingOne", {
      title: titles[0] ?? only.packageId ?? "",
    });
  return plural(
    t,
    allKnown ? "shell.updatingMany" : "shell.installingMany",
    installs.length,
  );
}

function LibraryEntry(props: { readonly current: boolean }) {
  const { state, store, t } = useUi();
  const setup = state.data.setup;
  const fresh = state.data.fresh.length;
  const updates = updatesCount(state);
  const installs = installsRunning(state);
  const run = state.install.running;
  const sub = run
    ? t("shell.updatingRun", {
        n: String(runPosition(run).at),
        total: String(run.ids.length),
      })
    : installs.length
      ? updatingLine(t, installs, [
          ...(setup?.modules ?? []),
          ...(setup?.systems ?? []),
        ])
      : [
          plural(t, "shell.librarySub", setup?.modules.length ?? 0),
          plural(t, "shell.systemsSub", setup?.systems.length ?? 0),
          ...(updates ? [plural(t, "shell.updatesSub", updates)] : []),
        ].join(" · ");
  return (
    <button
      type="button"
      class={`sts-lib${props.current ? " sts-on" : ""}`}
      aria-current={props.current ? "page" : undefined}
      onClick={() => store.set({ route: { kind: "library" } })}
    >
      <Icon name="books" />
      <strong>
        {t("shell.library")}
        {fresh ? (
          <span class="sts-newtag" title={t("shell.newHint")}>
            {t("shell.newCount", { n: String(fresh) })}
          </span>
        ) : null}
      </strong>
      <span>{sub}</span>
    </button>
  );
}

/** The worlds' filter and Create World. */
function RailBar(props: {
  readonly count: number;
  readonly text: string;
  readonly onText: (text: string) => void;
}) {
  const { page, t } = useUi();
  return (
    <div class="sts-railbar">
      <input
        type="search"
        aria-label={t("shell.filter", { n: props.count })}
        placeholder={t("shell.filter", { n: props.count })}
        value={props.text}
        onInput={(e) => props.onText(e.currentTarget.value)}
      />
      <button
        type="button"
        class="icon"
        aria-label={t("shell.create")}
        title={t("shell.create")}
        onClick={() => page.foundryAction({ action: "createWorld" })}
      >
        <Icon name="plus" />
      </button>
    </div>
  );
}

/**
 * The rail's foot: a newer Stagehand, if one is out, Stagehand's settings
 * panel, and a dev build's label.
 */
function RailFoot() {
  const { t, actions } = useUi();
  return (
    <footer class="sts-foot">
      <NewVersionLine />
      <button
        type="button"
        class="sts-settings"
        onClick={() => void actions.openSettings()}
      >
        <Icon name="gear" />
        {t("shell.settings")}
      </button>
      {IS_DEV_BUILD ? (
        <p class="sts-build">{t("app.build", { build: BUILD })}</p>
      ) : null}
    </footer>
  );
}

export function WorldRail(props: { readonly route: Route }) {
  const { state, t } = useUi();
  const [text, setText] = useState("");
  const worlds = state.data.setup?.worlds ?? [];
  const lang = state.data.setup?.lang;
  const ordered = useMemo(() => worldOrder(worlds, lang), [worlds, lang]);
  const shown = filterWorlds(ordered, text);
  const list = useRef<HTMLOListElement>(null);
  const more = useScrollFade(list, "y");
  const { route } = props;
  return (
    <aside class="application framed sts-rail" aria-label={t("shell.rail")}>
      <LibraryEntry current={route.kind === "library"} />
      <h2 class="divider">{t("shell.worlds")}</h2>
      <RailBar count={worlds.length} text={text} onText={setText} />
      <ol class={`sts-worlds${more ? " more" : ""}`} ref={list}>
        {shown.map((w) => (
          <WorldItem
            key={w.id}
            world={w}
            current={route.kind === "world" && route.worldId === w.id}
          />
        ))}
      </ol>
      {shown.length === 0 && worlds.length > 0 ? (
        <p class="st-empty">{t("shell.noMatch")}</p>
      ) : null}
      <RailNews />
      <RailFoot />
    </aside>
  );
}
