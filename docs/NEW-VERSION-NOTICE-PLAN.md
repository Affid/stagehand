# New-version notice for the extension and the app (plan)

Status: planned 2026-11-29; the owner answered the open questions the same
day (at the end) and approved the mockup ("looks good to me"): the
playground's opening state, "Remind me in a week" and the app home card
above the build line. The mockup (`design/setup-page`, `notice.html`;
playground https://claude.ai/artifact/8UBsZdxgWKrKyj9NoxvTDk, version 2,
the approved version only) is the spec. Built 2026-11-29 (phases 1 to 3,
notes under Phases); released in extension and app 0.5.0 on 2026-11-30,
with `latest` announced as 0.5.0 the same day.

## Goal

People who installed Stagehand by hand (the Android APK, or the extension
zip loaded unpacked in Chrome or Firefox) find out when a newer version is
out: a quiet line with one tap to its release page. People whose browser
updates Stagehand for them (Chrome Web Store) see nothing new.

## How it works today (0.4.0)

| Install                                | What updates it                                                        | Does the user find out?                  |
| -------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------- |
| Chrome Web Store                       | Chrome, in the background, once a version passes review                | Doesn't need to; nothing says it changed |
| Zip from GitHub, loaded unpacked       | Nothing: Chrome never updates unpacked extensions                      | No                                       |
| Firefox (the same zip, loaded by hand) | Nothing: the manifest has no `update_url`, and there is no AMO listing | No                                       |
| Android APK, sideloaded                | Nothing                                                                | No                                       |

- Nothing in Stagehand checks for a newer Stagehand. `extensionVersion`
  reaches the router's dependencies (`background/router.ts:62`, from
  `entries/background.ts:63` and `app/background.ts:57`), but nothing reads
  it.
- The extension and the app already fetch `config/setup-config.json` from
  this repository (`REMOTE_CONFIG_URL`, `adapters/config.ts:70`). The copy
  is cached in storage for 24 hours (`adapters/remote.ts`), and its adapters
  are used only when its `revision` is newer than the bundled config's.
- The same URL is part of the app's native contract
  (`packages/android/.../core/Contract.kt:38`), and the app's web side lets
  the `config` fetch reach only that address (`app/native-api.ts:322`). A
  second file would need a native change and an app release. Putting a new
  field in the existing file needs neither.

## Design

### Where the version number comes from

- A new optional top-level field in `config/setup-config.json`:
  `"latest": "0.4.1"`, the newest extension and app version released on
  GitHub. They always share one version (CONTRIBUTING, Releases), so one
  field covers both.
- Schema: `latest` is a plain `x.y.z` version string, optional. It is parsed
  separately from the rest of the file and falls back to "none" when it's
  invalid, so a typo in `latest` can't throw away the adapters.
- Older Stagehand versions ignore it: zod drops keys it doesn't know,
  `configVersion` stays 1, and 0.4.0 keeps reading the file as it does now.
- `latest` is read from the remote copy whatever that copy's `revision` is.
  `loadSetupConfig` keeps returning the winning adapters as it does today,
  plus the remote copy's `latest`. The bundled config never has one: it
  would be out of date the moment it shipped.
- The file holds no URL. Code builds the release address from the version:
  `https://github.com/Affid/stagehand/releases/tag/stagehand-app-v<version>`
  for the app, and `stagehand-extension-v<version>` for the extension. The
  file stays data only (R-4), so even a changed file can't send people to
  another site.
- Delay: a client picks up a new number at its next config fetch, at most
  a day after the push, when Setup next loads or the app next starts.

### Who sees it

The background decides and hands the result to the page (`SetupState`),
the popup and the app's home screen. Content scripts can't ask the browser
how the extension was installed, so this can't happen on the page.

- **App:** always, because it is always sideloaded.
- **Extension:** only when the browser won't update it, that is when
  `chrome.management.getSelf()` reports `installType: "development"`
  (unpacked in Chrome; a temporary add-on in Firefox). `getSelf` needs no
  `management` permission (the live spec confirmed it in Chromium; the
  security review confirmed Firefox from its documentation). No fallback
  was built: the `update_url` test could only ever say "don't show", which
  is what an unknown install type already does.
- **Never:** store installs (`normal`, `admin`, `sideload`), dev builds
  (`IS_DEV_BUILD`; a developer's unpacked build is usually at or past
  `latest`, and tests stay stable), and any case where the install type
  can't be read. Showing nothing is safer than nagging people whose
  browser already updates Stagehand.
- Versions are compared with `isNewerVersion` from
  `packages/shared/src/version.ts`.

### Where it shows (settled by a mockup)

These are the places that already show Stagehand's own version, plus the
Setup page, where extension users actually spend their time. None of them
is a popup or a toast, which matches the owner's choices so far (calm over
complete; no lasting reminder for the Chromium toast).

- **Setup page, rail foot:** one muted line under Settings, "Stagehand
  0.4.1 is out", with a "What's new" link. Today the foot shows the build
  label only in dev builds (`ui/shell/WorldRail.tsx` RailFoot).
- **App home screen:** the footer line that shows the build
  (`ui/app-home/AppHome.tsx`, `sth-foot`).
- **Extension popup:** first, under the title (`ui/settings/SettingsPanel.tsx`).
  Not at its foot: Chrome caps a popup at 600 px tall, and the panel is
  already about that tall, so the foot is out of sight. It says why it
  shows ("Your browser doesn't update a Stagehand loaded from a zip.") and
  not how to install the new one: they installed it by hand, so they know
  how and where (owner, 2026-11-29; the mockup first had the steps, with
  `chrome://extensions`, wrong for a Firefox temporary add-on).
- **App, phone layout of Setup:** the worlds tab is the same `WorldRail`, so
  the rail foot's line is there too, but only after the whole worlds list
  and News. The app home's card is the one phone users actually meet.

Opening the release page is navigation, so the notice uses a link and not
a button (anything that does something is a button; links only navigate).
In the app,
native opens it in a Custom Tab (`web/Links.kt`), and `externalAllowed`
already allows github.com. The app's link goes to the app's release page,
which has the release notes and the APK.

## Release process change

- A new last step in CONTRIBUTING's Releases: after both GitHub releases
  exist and the APK is attached, set `latest` in `config/setup-config.json`
  and commit as `chore(release): announce extension and app <version>`,
  then push. This can't go in the release commit: tags are pushed with main
  before the releases are created, so clients could pick up the new number
  while the release pages still 404.
- `pnpm config:write` rewrites the file from the bundled config and would
  drop `latest`, so it is changed to keep the file's `latest`.
- `packages/extension/test/setup-config-file.test.ts` compares the file
  with the bundled config leaving `latest` out. A new test checks that
  `latest`, when set, is not newer than the version in `manifest.json`, so
  a version that hasn't been built can't be announced.

## The first version that has it

Users on 0.4.0 or older will never see a notice, because their builds
don't have the code. The release that ships this feature reaches them only
the old way (the GitHub release, README, the Reddit thread). Its release
notes say: "From this version on, Stagehand tells you when a newer one is
out."

## Privacy

No new address and no new data sent: the same daily request for the same
file. PRIVACY.md's GitHub line changes wording only ("to read the Setup
page's configuration and the newest Stagehand version number"). The Chrome
Web Store disclosures stay as they are.

## Phases

0. **Mockup.** The line in the rail foot, the popup, the app home and the
   phone layout, in `design/setup-page`, as a playground artifact with a
   switcher. The owner approves it, and it becomes the spec. Built and
   approved 2026-11-29: `notice.html` (the playground: where, days
   passing), `src/_notice.*` (the rail foot on Setup, with `?notice=1`),
   `notice-home.html` and `notice-popup.html`
   (the real components' markup, taken from a test render, with their real
   stylesheets read at build time), `checks/notice.mjs`.
1. **Data.** Tests first. `latest` in the schema, parsed separately;
   `loadSetupConfig` returns it beside the adapters; `config:write` keeps
   it; the file tests. A small pure model, `newerRelease(current, latest,
installType, isDev)`, giving `{ version, url }` or nothing. The
   background computes it (extension: `management.getSelf`; app: always
   sideloaded), puts it in `SetupState` and answers the popup and the app
   home through their settings platform. Confirm `getSelf` without the
   permission on Chrome and Firefox. Done 2026-11-29: the model is
   `newVersion()` in `packages/extension/src/background/new-version.ts`
   (with `installTypeOf`, `releaseUrl`, `isNewVersion` and the snooze
   store), wired into `RouterDeps.newVersion` by both backgrounds; the
   messages are `new-version` (extension pages only) and
   `snooze-new-version` (any of the notice's places).
2. **Notice.** The component and its placements as approved, strings in
   `packages/ui/src/strings/en.json`, component tests. Live check: the
   unpacked extension on the local Foundry server with a cached config
   whose `latest` is higher than the running version, and the app on the
   MLPixel37 emulator the same way. Screenshots go in the results report.
   Done 2026-11-29: `ui/shell/NewVersionLine.tsx`,
   `ui/settings/NewVersionNotice.tsx` and `useNewVersion.ts`,
   `ui/app-home/NewVersionCard.tsx`. The live check is
   `tests/foundry/setup-new-version.spec.ts`, run on a release build
   against the private 14.370 server; the app part runs in the app harness
   (the app's web part with native simulated) rather than on the emulator,
   since the notice is web code and native only opens the tapped link
   (already covered for every outside link).
3. **Docs.** CONTRIBUTING's release step, PRIVACY.md, CHANGELOG, README if
   the Install section should mention it. Done 2026-11-29: CONTRIBUTING
   step 6 (announce), PRIVACY.md's GitHub line, README's Install. The
   CHANGELOG entry comes with the 0.5.0 release commit, as for every
   release.

It ships as extension and app 0.5.0 (owner, 2026-11-29).

## Tests

- Model: the app with a newer `latest` shows it; the same or an older
  `latest` shows nothing; unpacked shows; store, admin, sideload, unknown
  install types and dev builds show nothing; a malformed `latest` shows
  nothing. Remind me: hidden until the date, shown again on it; a newer
  `latest` shows at once while an older one is snoozed.
- Config: a remote copy with an older `revision` and a newer `latest` keeps
  the bundled adapters and still gives `latest`. A cached copy saved before
  this change (no `latest`) still parses. An invalid `latest` leaves the
  adapters intact.
- UI: each placement renders the line and the right link, and renders
  nothing when there is no newer release.
- Live: as in phase 2.

## The owner's answers (2026-11-29)

1. **Placement:** as in the approved mockup: Setup's rail foot above
   Settings (every layout), the app home's card just above the build line,
   and the popup's notice first under the title.
2. **Hiding:** the owner asked to see a "remind later" that brings the
   notice back after a few days or a week. The mockup showed three variants
   (no button; "Remind me in a week"; "Remind me later" offering 3 days or
   a week), and the approved one is **Remind me in a week**: one tap, seven
   days. The date is kept per browser or app (extension storage), for that
   version only: a newer release shows at once even while an older one is
   snoozed.
3. **App link:** the release page.
4. **Version number:** 0.5.0.

## Not in scope

- A "What's new" note after a store update.
- Downloading or installing the APK from inside the app. That needs the
  `REQUEST_INSTALL_PACKAGES` permission, and Android asks the user anyway.
- A Firefox AMO listing. It would let Firefox update Stagehand, which takes
  Firefox users out of this feature.
- The companion module: Foundry's own update check covers it.

## Risks

- **The announce step is forgotten:** users don't hear about that release.
  Nothing breaks.
- **Announced too early:** the step order and the manifest test cover
  this; a release page without the APK for a few minutes is the worst
  case.
- **`getSelf` missing or failing in some browser:** the install type is
  unknown and the notice doesn't show.
- **A compromised config file** could name a version that doesn't exist;
  APK and unpacked users would see a notice for it every week, its link
  going to a missing tag (security review, accepted: whoever controls that
  file already controls the adapters, a bigger lever).
