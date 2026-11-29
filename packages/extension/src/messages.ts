// Messages from the extension's pages and content scripts to its background.
// Validated with Zod in the background: content scripts run on web pages.
import { LibraryOpSchema } from "@stagehand/shared/library/ops";
import type { Library } from "@stagehand/shared/library/schema";
import { MAX_SYNC_FILE_CHARS } from "@stagehand/shared/library/sync-file";
import { MAX_NEWS, MAX_NEWS_URL } from "@stagehand/shared/news";
import {
  ApplyModeSchema,
  type Command,
  MAX_PACKAGES,
  MAX_PICKED,
  SetupDataSchema,
  type Snapshot,
} from "@stagehand/shared/world";
import { MAX_QUEUE } from "@stagehand/shared/world-flags";
import { PackageCheckSchema } from "@stagehand/shared/updates/check";
import { z } from "zod";
import type { SetupConfig } from "./adapters/config.ts";
import type { NewVersion } from "./background/new-version.ts";
import { RELEASE_VERSION } from "./release-version.ts";
import type { StoredSetup, UpdatesRecord } from "./background/state.ts";

export const MAX_IMPORT_BYTES = 5_000_000;

const Id = z.string().min(1).max(200);
/** More installed modules than this is not a real server. */
const MAX_SORTED = 5000;
/** A server's name on the app's home card. */
export const MAX_SERVER_NAME = 80;
/** More presets than anyone combines in one change. */
const MAX_PRESETS = 100;

export const ExtensionMessageSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("register-server"), server: z.string().max(500) }),
  /** The settings panel's list of servers, and taking one off. */
  z.object({ kind: z.literal("list-servers") }),
  z.object({ kind: z.literal("remove-server"), server: z.string().max(500) }),
  /** The app's home: a server's name, and its new address. */
  z.object({
    kind: z.literal("rename-server"),
    server: z.string().max(500),
    name: z.string().max(MAX_SERVER_NAME),
  }),
  z.object({
    kind: z.literal("move-server"),
    from: z.string().max(500),
    to: z.string().max(500),
  }),
  /** The panel is about to ask for this server's site (a popup may close). */
  z.object({ kind: z.literal("adding-server"), server: z.string().max(500) }),
  z.object({ kind: z.literal("setup-seen"), data: SetupDataSchema }),
  z.object({ kind: z.literal("get-state") }),
  z.object({ kind: z.literal("library-op"), op: LibraryOpSchema }),
  z.object({
    kind: z.literal("library-import"),
    text: z.string().max(MAX_IMPORT_BYTES),
  }),
  z.object({ kind: z.literal("library-export") }),
  /** Library sync: the server's file as read (null: none), to merge. */
  z.object({
    kind: z.literal("library-sync"),
    text: z.string().max(MAX_SYNC_FILE_CHARS).nullable(),
  }),
  /** Library sync: this text is now on the server. */
  z.object({
    kind: z.literal("library-synced"),
    text: z.string().max(MAX_SYNC_FILE_CHARS),
  }),
  z
    .object({
      kind: z.literal("queue-apply"),
      worldId: Id,
      mode: ApplyModeSchema,
      presetIds: z.array(Id).max(MAX_PRESETS),
      modules: z.array(Id).max(MAX_PICKED).optional(),
    })
    .refine((m) => m.presetIds.length + (m.modules?.length ?? 0) > 0, {
      message: "Choose presets or modules to apply",
    }),
  z.object({ kind: z.literal("cancel-command"), id: Id }),
  /** Intake: these modules have been sorted (no longer "new"). */
  z.object({
    kind: z.literal("modules-sorted"),
    ids: z.array(Id).max(MAX_SORTED),
  }),
  /** News: these articles have been opened (no longer "New"). */
  z.object({
    kind: z.literal("news-seen"),
    urls: z.array(z.string().max(MAX_NEWS_URL)).max(MAX_NEWS + 5),
  }),
  /** Our check of the server's packages: all of them, or one (updates plan). */
  z.object({
    kind: z.literal("updates-checked"),
    full: z.boolean(),
    checkedAt: z.number().int().min(0),
    results: z.array(PackageCheckSchema).max(MAX_PACKAGES * 2),
  }),
  /** A download refused at this version, or forgotten (null). */
  z.object({
    kind: z.literal("update-refused"),
    id: z.string().regex(/^[A-Za-z0-9_-]{1,200}$/),
    version: z.string().min(1).max(60).nullable(),
  }),
  /** The world's queue as Setup writes it into the world's flags. */
  z.object({ kind: z.literal("world-queue"), worldId: Id }),
  /** These changes are now in the world's queue. */
  z.object({
    kind: z.literal("queue-written"),
    worldId: Id,
    ids: z.array(Id).max(MAX_QUEUE),
    /** When, by the server's clock (none when Foundry didn't say). */
    at: z.iso.datetime().optional(),
  }),
  /** Foundry's public release list, or one release's page (Release history). */
  z.object({
    kind: z.literal("foundry-releases"),
    version: z
      .string()
      .regex(/^\d{1,4}\.\d{1,6}$/)
      .optional(),
  }),
  /** Setup opens the settings panel (servers, foundryvtt.com). */
  z.object({ kind: z.literal("open-settings") }),
  /** The popup and the app's home: a newer Stagehand to tell about, if any. */
  z.object({ kind: z.literal("new-version") }),
  /** Remind me in a week, from any of the notice's places. */
  z.object({
    kind: z.literal("snooze-new-version"),
    version: z.string().regex(RELEASE_VERSION),
  }),
]);

export type ExtensionMessage = z.infer<typeof ExtensionMessageSchema>;

/** Everything the Setup UI renders from. */
export interface SetupState {
  readonly server: string;
  readonly adminVerified: boolean;
  readonly library: Library;
  readonly setup: StoredSetup | undefined;
  readonly snapshots: Readonly<Record<string, Snapshot>>;
  readonly commands: readonly Command[];
  readonly config: SetupConfig;
  /** Installed modules not sorted yet (installed since the first visit). */
  readonly fresh: readonly string[];
  /** Links of Foundry's news articles not opened yet (none on a first visit). */
  readonly newsUnread: readonly string[];
  /** The last check of the server's packages, and refused downloads. */
  readonly updatesCheck: UpdatesRecord;
  /** A newer Stagehand to tell about (APK and unpacked installs only). */
  readonly newVersion?: NewVersion | undefined;
}
