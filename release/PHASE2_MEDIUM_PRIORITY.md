# Medium-priority implementation and verification

Candidate: **DailyWork 3.1.7 / version code 17**, package `com.kmsoftx.dailywork`, minSdk 24, targetSdk 36.

## Approved scope and stop point

This phase implements DW-04, DW-05, DW-06, DW-07, DW-08, DW-09, DW-10 and DW-11 from the root task.md. The existing navy/purple palette, screens, navigation, center Add button and earning/payment rules are retained. Small maintenance-status/retry controls use existing themed components. Low-priority tasks, settlement-period business rules, dependency upgrades and optional features were not implemented. Stop here and wait for owner approval.

## Changes

- **DW-04:** `ledger.ts` count now honors the supplied filters. `home.tsx` explicitly requests Work for Home statistics while Reports keeps its selected type. Production quantities remain work-only as before.
- **DW-05:** `file-policy.ts` defines a strict file-byte limit below 64,000,000 bytes. Both readable and encrypted output are checked; the hex envelope is sized before key derivation/encryption and the final result is checked. Import uses picker size or filesystem metadata, rejects unverifiable/oversized files before reading, checks actual UTF-8 size and deletes its staged cache copy. Existing readable/AES formats and password derivation are unchanged. Large/chunked diaries were evaluated as outside this release; the explicit supported limit is retained rather than silently accepting an unrestorable export.
- **DW-06:** `backup.ts` writes and reads back a new safety copy before pruning, normally retains two copies with deterministic ordering, and can fall back to an older valid copy. Failed cleanup may temporarily retain extra files; it never prevents a committed restore being acknowledged. Clear-diary cleanup is a separate retryable operation with a durable pending marker. Backup and restore includes a Retry maintenance action. Shared DailyWork JSON/CSV/PDF cache files become eligible for cleanup after 24 hours on later export/maintenance. Sharing receivers retain time to open a file; cleanup never targets external user-owned files. `reports.ts` handles generated PDFs under this policy.
- **DW-07:** `reminders.ts` validates intended settings before save, stores a pending flag/revision, serializes native reconciliation and clears the flag only for the revision actually applied. Partial scheduling/cancellation/persistence failures remain retryable. Restore/clear disables the imported reminder switches and reconciles native schedules after commit. Foreground/startup reconciliation checks revoked permission without prompting; explicit Save can request permission. Weekly/monthly timing and skip-day validation retain the existing controls.
- **DW-08:** `ads.tsx` recovers an exhausted banner on a real hidden-to-visible return after a full 60-second failure cooldown. Existing two bounded retries, consent eligibility, earned ad-free suppression, ad IDs, fullscreen settings and successful SDK refresh are unchanged. No inventory/revenue guarantee is made.
- **DW-09:** `home.tsx` detects a changed local day on foreground and once per minute while active. Home advances its default current-month range and refreshes totals; explicitly selected report/history dates remain selected.
- **DW-10:** `lifecycle.ts` query generations plus captured-data identity prevent old More responses appending into a changed/refreshed/unmounted list, including A-B-A filter changes. The existing operation guard serializes page requests.
- **DW-11:** `DiaryCryptoModule.kt` adds a separate Android screen-privacy function using FLAG_SECURE and supported Recents screenshot control. `root.tsx`, `privacy.tsx` and `ui.tsx` apply it while app lock is enabled, cover background content and conceal mounted sheets without throwing away drafts. Restore picker/decode returns and writes check foreground/unlocked interaction state. This hardens a device-dependent exposure risk; no PIN bypass was reproduced or claimed fixed.

Local privacy-policy Markdown/HTML drafts describe retention and screen protection. The public policy and console were not changed.

## Checks completed

- TypeScript passed (`.expo/medium-typecheck.log`).
- **101 JavaScript tests and 4 SQLite tests passed (105 total)** (`.expo/medium-tests.log`). Added regressions cover strict byte boundaries/Unicode metadata, encrypted round trip and wrong password, recovery ordering/repeated replacement/corruption/disk-write and deletion failures, external export retention, report count selection, stale query generations, banner cooldown, scheduler partial failure/permissions/weekly-monthly triggers/newer revision and persistence failure. These are synthetic/unit checks, not physical-device timing or memory measurements.
- Signed APK and AAB built successfully with `npm run build:release` in 2m 20s (`.expo/medium-build.log`): 511 Gradle tasks, 63 executed. Native screen-privacy code compiled. Maintained native-source and production-ad configuration checks passed through the launcher.
- Fresh native interoperability unit task passed with `--rerun-tasks`: 53 tasks executed, one test, zero failures/errors (`.expo/medium-native-test.log` and the module JUnit XML). This checks derivation interoperability, not Android screenshot behavior.
- APK signature matches the existing upload certificate: `f42d892c87add3a257f3c33747de1551f5e1bd01db7cfd1580dbe33d96fdd69a`.
- APK metadata confirms version 3.1.7/code 17, minSdk 24 and targetSdk 36.
- Effective APK permissions match 3.1.6. All four configured production ad IDs are present in the compiled AAB; the obsolete publisher is absent.
- APK 16 KB ZIP alignment and all 28 inspected 64-bit ELF LOAD alignments passed static checks. This is not a 16 KB runtime test.
- The complete current SQLite schema string is present unchanged in both the 3.1.6 and 3.1.7 compiled AABs; schema/user_version remains 1. No financial migration or recalculation is introduced.

Build warnings remain: upstream Gradle deprecations and existing Expo/Android-only iOS AdMob configuration warnings. An iOS release was not built or approved. No dependency upgrades were attempted in this phase.

## Artifacts

- `D:/Worker_App/DailyWork-3.1.7.apk` — SHA256 `A5CA4E46891B1CB70DC173CF25A83A2F4003D43685431A2D84D4A8E88CB886B1`.
- `D:/Worker_App/DailyWork-3.1.7.aab` — SHA256 `2FBEDA2FDF669CB7FA6CC25710621C7282BED553B3E0AB624844AE810DF67BED`.

Earlier versioned artifacts are preserved. These are signed local candidates, not evidence of a Play-signed upgrade.

## Owner-operated acceptance still pending

1. With lock enabled, test Recents preview/screenshot/recording and rapid background/return, including an open draft, keyboard, system file picker, confirmation and device authentication. Check that the draft remains and no action commits before unlock. Check lock off restores normal screenshots. FLAG_SECURE is a platform request, not a guarantee across every device/OS.
2. Verify reminder delivery/reboot and time changes on API 24/25 and current Android; deny/revoke/regrant notification permission, restart after a failed save and verify exactly the intended native schedule.
3. Restore/Previous copy/clear on a synthetic device diary; cancel the picker/share, simulate low storage and retry maintenance. Exercise readable and encrypted near-limit files on a physical device for memory/responsiveness. Boundary-unit checks do not prove mobile memory capacity.
4. Verify all report filters together, delayed More responses during filter changes, and active/background midnight, month-end and year-end transitions. Historical reports must remain selected.
5. On a registered ad test device, exhaust banner requests offline, wait the cooldown and return after connectivity is restored. Verify single-slot layout, reward suppression and no-fill behavior. All four formats retain their existing device acceptance gates.
6. Preserve the original release gates in task.md: real Play-signed upgrade, API 24/25 secure flows, 16 KB runtime, accessibility, public privacy/Data safety and console settings. These are not replaced by this build.

No installed app, real user database, device data or PIN was read, modified or cleared during this phase. No install/uninstall, console modification or publication was performed. Source changes remain for normal owner review/commit.
