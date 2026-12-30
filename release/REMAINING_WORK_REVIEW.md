# Remaining work review after the live 3.1.8 release

The owner reports that the live 3.1.8 build is approved and tested. Specific device flows have not yet been identified, so the corresponding task.md acceptance boxes remain open. No production Console setting or installed user data was changed by this review.

## Completed in candidate 3.1.9, pending owner device test and Play upload

- DW-12: the month picker now uses the active offline palette, exact month/year item strides and includes the selected year. TypeScript and the existing 101 JavaScript + 4 SQLite regressions pass. Visual checks on small screens and large text remain open.
- DW-14: Profile reads the version from app.json; the center Add chooser uses an accurate accessibility label; the Data safety worksheet now lists app-open ads. TalkBack and translations still need a device check.
- The proposed Play listing copy was refreshed. The public listing inspected through the web still described encrypted local data, email/Google login and cloud sync, which conflicts with the active offline app. Google Play's public crawl may lag recent Console edits. Verify the live listing, then replace outdated copy with release/PLAY_STORE_LISTING.md as appropriate. The web tool could not retrieve the public privacy page for content comparison.

These edits are packaged in the signed 3.1.9/code 19 candidate. The owner reports 3.1.8/code 18 remains the live artifact. The candidate has not been installed or published.

## Historical review findings and current verification

- DW-13 was unresolved at the 3.1.9 review. Candidate 3.1.10 now uses exact employer/date-range identity with legacy label parsing, as documented below. It changes no old rows or schema; no migration is required for this rule.
- DW-15/DW-16 and the remaining Medium acceptance boxes need specific evidence, such as a Play-signed upgrade that retains existing data, API 24/25 and 16 KB runtime checks, native notifications, app lock previews, and ad format/consent behavior. Static build checks are documented elsewhere and do not substitute for these flows.
- DW-17's initial compatibility check found six Expo version mismatches. These were aligned in 3.1.9, and `npx expo install --check` still passes for 3.1.10. No forced major upgrade or Expo downgrade was made.
- The initial read-only audit reported 42 advisories; after compatibility alignment and a non-forced `npm audit fix`, the refreshed audit reports 15 (0 critical, 6 high, 9 moderate). Residual applicability and Expo-compatible updates remain to be reviewed. `npm audit fix --force` was not run.
- Reachability inspection: App.tsx starts `src/offline/root`; active offline code imports no old diary API. `src/screens`, `src/api`, and old auth/service files remain in source. One legacy `AddWorkModal.tsx` imports `workApi` but was not found in the active offline import chain. Retain these files until reachability and any historical export dependencies are verified fully, then archive/remove in a separate reviewed change.
- DW-18's existing SQLite test uses 15,000 synthetic rows, but does not measure device startup, UI response, backup memory or report export timings. Device profiling remains open.
- Optional Undo deletion, employer defaults and receipt features need data and workflow design. They were proposals, not release defects, and no new backend or UI feature was added in this pass.
- Owner Git review/commit remains open. Existing local changes span previous approved phases; do not blanket-stage signing files or personal data.

## Next verification before another release

Candidate 3.1.10 implements the conservative settlement rule. Complete device and Play-signed upgrade checks, then decide whether any additional financial rule or dependency change is necessary. A later source change requires a new version code and signed build. Keep the live 3.1.8 artifacts intact.


## Working-source compatibility update (candidate 3.1.9)

The six Expo package mismatches were aligned using Expo's expected compatible versions. `metro.config.js` now uses Expo's default Metro configuration directly; the extra incompatible `@react-native/metro-config` dev dependency was removed. `npx expo install --check` reports dependencies up to date. TypeScript and all 105 existing JS/SQLite tests pass after install. The signed 3.1.9/code 19 APK/AAB build passed in 12m 17s after public Coil dependencies were fetched. Bundle mapping and AD_ID guard passed; signing certificate, all four compiled ad IDs, unchanged schema/permissions and static 16 KB alignment were verified. The first offline build failed only because new public Coil dependencies were not cached; the normal online build passed. A refreshed read-only production-tree audit after alignment reports 36 indirect advisories (2 critical, 20 high, 13 moderate, 1 low). The two critical package names are cross-spawn and shell-quote, both reached through tool dependencies; applicability and compatible fixes still need review. Output is in `.expo/dependency-audit-after.json`. No forced audit fix was run.


## Candidate artifacts

- `D:/Worker_App/DailyWork-3.1.9.apk`: SHA256 `FA2A77C51E0009550C8D7221B249EA3554E02C46FDBEF8666FDE2EC4CE09DEAA`.
- `D:/Worker_App/DailyWork-3.1.9.aab`: SHA256 `50ECA26DECD77CB6D17D0D01DCCE7A3586A60F8F7D21383AAD9F76B56C15CBB5`.

Build evidence: `.expo/release-319-build-online.log`; test evidence: `.expo/after-align-typecheck.log`, `.expo/after-align-tests.log`; Expo compatibility: `.expo/dependency-check-after.log`. The 3.1.9 code has not been installed or Play-upgraded on a device. Store listing/Console edits remain manual. This candidate does not change the settlement rule or remove existing payment records.


## Settlement and advisory follow-up in candidate 3.1.10

Settlement identity is an exact employer/date-range pair. A manual month payment uses the first and last calendar day of that month; the report action uses its displayed start and end dates. New settlement JSON stores `periodStart`/`periodEnd` separately from the display label. Existing `YYYY-MM` and report-range labels are interpreted when checking duplicates; older unknown labels stay editable under their original identity. Existing rows are never rewritten or merged. The SQLite schema and user_version remain unchanged, so no database migration runs. A future physical schema migration must be separately versioned. This is a deliberately conservative rule that still permits genuinely different exact ranges; overlapping but unequal ranges are not treated as duplicates. The owner may later choose stricter business rules.

A compatible `npm audit fix` reduced the refreshed production dependency-tree audit to 15 advisories (0 critical, 6 high, 9 moderate). The residual items include Expo tool packages, react-native-svg transitive CSS parsers, and i18next; suggested automatic fixes for some require incompatible major changes or even an Expo downgrade. Those were not forced into a working live app. `npx expo install --check`, TypeScript, 104 JS and 4 SQLite tests pass. The signed 3.1.10/code 20 build passed in 2m 59s after the final settlement compatibility correction. Artifact checks passed: upload certificate unchanged, four compiled ad IDs, AD_ID/R8 mapping, unchanged schema/permissions, and static 16 KB alignment. The local 3.1.9 artifacts remain unchanged.


## Final local candidate: 3.1.10 / code 20

- Signed APK: `D:/Worker_App/DailyWork-3.1.10.apk`, SHA256 `DC8C0FE8DD7CB2C7EB948B88DF2C41BAC94BFB2160C666C83088F68693AB89C7`.
- Signed AAB: `D:/Worker_App/DailyWork-3.1.10.aab`, SHA256 `035F417AC02E191853C529F85D1FAC874C72393D6230AC5AF4E8E8493D939EF6`.
- Build evidence: `.expo/release-3110-final-build.log` (passed in 2m 59s). TypeScript passed. Final synthetic tests: 104 JavaScript and 4 SQLite (108 total), in `.expo/final-work-tests.log`.
- R8 mapping embedded and matched the generated map; the compiled bundle contains AD_ID and all four configured ad units. APK version 3.1.10/code 20, target SDK 36, min SDK 24, same upload signing certificate as 3.1.8. Complete SQLite schema and effective APK permissions remain unchanged from 3.1.8. APK ZIP and all 28 inspected 64-bit ELF alignments passed static 16 KB checks.
- `npx expo install --check` passes after compatible dependency alignment and audit fixes. Refreshed audit still reports 15 transitive/direct package advisories (0 critical, 6 high, 9 moderate); remaining automatic suggestions include incompatible Expo/react-native-svg changes. No forced downgrade/major upgrade was made.
- This candidate has not been installed on the owner's device or sent to Play. Live 3.1.8 and previous versioned artifacts are preserved. A device upgrade and smoke test remain necessary before a Play rollout. The public listing text and Console declarations remain owner-operated.

## First-use follow-up: candidate 3.1.11 / code 21

- Kept the existing four-step setup and navy/purple theme. Added plain-language guidance for language, work type, pay method, optional rate, optional personal/employer details and past balance. Removed fabricated rate examples. A first-time user must explicitly choose a work type; a missing search result has a clear reset action.
- Compact widths or larger system fonts use a single-column work-type list. Step changes dismiss the keyboard and return the scroll to the top; the existing form stays scrollable. New Home screens with no work in the displayed month show a direct Add work action. All new first-use text has English, Gujarati and Hindi strings.
- TypeScript and the existing 104 JavaScript + 4 SQLite regressions pass after the final edit (`.expo/onboarding-3111-tests.log`). Translation rows have valid three-language structure and unique keys. The signed 3.1.11 APK/AAB build passed in 4m 39s (`.expo/release-3111-build.log`). AAB R8 mapping and compiled AD_ID checks pass; all four production ad IDs are in the compiled bundle; 28 native 64-bit libraries and the APK ZIP pass static 16 KB alignment checks. The APK is com.kmsoftx.dailywork, min SDK 24, target SDK 36, and uses the same upload certificate as 3.1.8.
- APK: `D:/Worker_App/DailyWork-3.1.11.apk`, SHA256 `F5339B649CC02FABA839E542D61A36A751EC41AF157FD97F1ABA202E74564B19`.
- AAB: `D:/Worker_App/DailyWork-3.1.11.aab`, SHA256 `173F6D3F96023EE2F1B8439910C90A123C8DCDA5655E80B2E60EF4AC7C9A49B1`.
- No database schema, stored values or payment rules were changed by this first-use follow-up. No device install or Play upload was performed. Small-screen layout, keyboard, TalkBack and first-run flow still need actual device acceptance before a rollout.

## Emulator follow-up: candidate 3.1.13 / code 23

- **Do not upload 3.1.11/code 21.** Installing that release APK over the existing 3.0.0/code 9 app on emulator-5554 opened a startup error. Release logging isolated an Expo SecureStore `SecureStoreOptions` argument conversion failure after R8 optimization. A narrow ProGuard rule preserving `expo.modules.kotlin.records` annotation metadata was added to the checked-in Android rules and native regeneration script. The temporary diagnostic logging was removed. The R8 map for 3.1.13 retains `RecordTypeConverter$PropertyDescriptor.fieldAnnotation`.
- The owner-profile emulator upgrade used `adb install -r` without clearing data. Candidate 3.1.12 opened Home with the pre-existing diary. Candidate 3.1.13 was then installed and opened Home; the original SQLite diary still has two entries. This is an emulator-signed upgrade check, **not** a Play-signed upgrade check.
- A separate Android QA user exercised all four setup steps. On a 900×1600 emulator screen at font scale 1.3, the step footer stays visible during scrolling. Category choice enables Continue; earning methods and optional details display in the old navy/purple theme. The keyboard can be dismissed with Android Back before the Get started action. Completing setup reaches Home; the empty-month Add work prompt now follows the balance card, above the statistics and quick actions. English, Gujarati, and Hindi setup text was visually sampled on the normal screen. The original owner data was not cleared.
- TypeScript passed; 104 JavaScript and 4 SQLite tests passed (`.expo/onboarding-3113-tests.log`). Signed release build passed in 4m 34s (`.expo/release-3113-build.log`). The compiled AAB includes all four production ad unit IDs and no obsolete publisher ID. APK package is `com.kmsoftx.dailywork`, version 3.1.13/code 23, min SDK 24, target SDK 36; `AD_ID` is in the APK manifest. The existing upload certificate verified. All 28 inspected 64-bit native libraries and the APK ZIP passed static 16 KB alignment checks.
- APK: `D:/Worker_App/DailyWork-3.1.13.apk`, SHA256 `4E21EF200A61A90BFDCE9C0057C0B1AC2CC837683EA1F47F451472975CD1C9C7`.
- AAB: `D:/Worker_App/DailyWork-3.1.13.aab`, SHA256 `B413D9091D3390FC03C7F89E5F0323D29186FEF345054C619D66609BD7C820E4`.
- Still required before rollout: physical-device first-use and TalkBack checks, Play-signed upgrade with retained data, and Play Console/privacy listing review. Static 16 KB checks are not a 16 KB runtime test.
- After QA, the emulator was switched back to owner user 0, its original 1080×2280 display size was restored, and the disposable QA user 10 was removed. Owner user data was not cleared.

## Screenshot-driven UI correction: candidate 3.1.15 / code 25

- Reviewed installed Home, Work, Reports, Payments and Profile screens against the owner's screenshot. The large Home prompt appeared whenever the **current month** had no Work, even if earlier work existed, and sat beside all-time balance information. Home now checks whether any Work exists at all before showing a compact first-work prompt. The three figures beneath the balance have an explicit **This month** heading. The compact prompt's first-run appearance is source-verified but was not visually rechecked in the final build because the disposable Android user's lock screen blocked the fresh-profile launch; the earlier four-step first-run flow was visually tested in 3.1.13.
- A negative signed balance remains unchanged in SQLite and calculations. Home, Work and Reports now display its absolute amount under **Advance**, avoiding the confusing “Advance -₹…” presentation. Ledger table rows retain signed running balances for arithmetic context. Reports no longer shows a fractional entry count under its daily average card. Profile uses local-details wording instead of account wording in English, Gujarati and Hindi.
- TypeScript, 104 JavaScript and 4 SQLite regressions passed (`.expo/ui-3115-tests.log`). Signed release build passed (`.expo/release-3115-build.log`) using the existing local Maven mirror. APK version is 3.1.15/code 25. Same upload certificate verified; the compiled APK contains AD_ID; AAB has the four configured ad units and matching R8 mapping. Static checks passed for APK ZIP and all 28 inspected 64-bit ELF libraries at 16 KB alignment.
- Installed with `adb install -r` on emulator-5554. The owner's entry count was 4 immediately before and after upgrade. Home, Work, Reports and Profile screenshots confirm the revised layout and labels. The temporary test user was removed and the owner profile restored. No Play upload or production change was performed.
- APK: `D:/Worker_App/DailyWork-3.1.15.apk`, SHA256 `5092EDE56405F7018EDCAD54FB62DFB35D0B8A91942CC90A026302F82AF764B1`.
- AAB: `D:/Worker_App/DailyWork-3.1.15.aab`, SHA256 `ADBE64901F35DD436417CE7612C379AD809BADD32EA2F8724DB0F2A454B1BD75`.
