# High-priority implementation phase — 3.1.6 / code 16

Scope authorized for this phase: DW-01, DW-02 and DW-03. The review's original headings placed DW-03 in a later group; it was pulled into this first implementation phase because the owner requested all High-priority issues first. Medium/Low tasks remain pending approval.

## DW-01 — Save acknowledgement and retry safety

- Added a tested operation coordinator that distinguishes failed writes from failures after a successful write.
- Committed forms close/acknowledge before refresh. A refresh failure reports that changes were saved and provides a refresh-only recovery path, without rerunning the write.
- New work/payment/attendance drafts retain stable IDs during retries. Committed rows with matching IDs/content replay without creating another entry/template or overwriting a later changed row.
- Restore and clear-diary notification cleanup now run after the committed database operation and cannot cause the replacement to be reported as a failed write.
- Secure-storage read failures during post-save refresh hide the diary behind its existing error/retry screen rather than assuming it is unlocked.
- Existing form design and navy/purple palette retained. A themed refresh button/message appears only when needed. Existing completed-work ad eligibility is signalled after successful refresh together with releasing busy state.

## DW-02 — Android 7 compatibility

- API 24/25 explicitly use the existing JavaScript PBKDF2-HMAC-SHA256 implementation even when the native module exists.
- API 26+ retains native derivation. A precise unsupported-provider error falls back; unrelated native failures are not silently hidden.
- Salt, iteration count, output size, PIN encoding and AES backup envelope are unchanged. Existing PIN/backup data requires no conversion.
- Regression tests cover API boundaries, Unicode interoperability, missing modules, explicit provider unavailability and unrelated failures. The existing native Unicode interoperability unit test is also part of verification.
- Real Android API 24/25 PIN/device-auth/file-picker flows still require an owner-operated device/emulator check. Simulated API selection and JVM tests are not device-runtime evidence.

## DW-03 — Reproducible native source and private signing

- Android source, wrapper and sanitized public Gradle settings are Git-eligible. Upload signing properties were moved into ignored `android/signing.properties`; the existing upload key remains in its original location. No credentials are printed or committed.
- Release signing accepts explicit CI environment, user Gradle properties or the private local file. It fails closed for missing inputs or the standard debug key.
- Added source/configuration checks, a production build launcher and a source-only snapshot exporter. The exporter does not stage/commit, overwrite a checkout or copy ignored credentials/build output.
- `BUILDING_ANDROID.md` documents SDK/Java/npm prerequisites, private signing, maintained native source and normal build commands.
- Verification copy: `D:/Worker_App/.release-checks/phase1-source-316`. It began with 231 exported source files and no node_modules, Android build outputs, local SDK file, signing file or keystore. Dependencies were supplied separately through a junction and existing caches; SDK and signing were provided explicitly afterward.
- This checks reproduction from a clean working-source export, not a cold dependency download or an upstream Git commit. The owner still needs to review/commit the intended public source through their normal Git workflow.

## Verification

- TypeScript and native-source configuration checks passed.
- Final JavaScript tests: 82 passed; SQLite tests: 4 passed (86 total). Evidence: `frontend/.expo/phase1-final-tests.log`.
- Added financial fault-injection tests verify post-commit refresh failure, failed-write preservation, restore cleanup failure, idempotent replay, changed-payload rejection and edit rollback.
- Clean-source release assembly rejected missing signing inputs and the standard debug key before packaging. Evidence: verification copy `.expo/signing-negative.log` and `.expo/signing-debug-negative.log`.
- Signed clean-source APK/AAB build passed in 3m 21s (487 tasks executed). Its native interoperability task then passed, with one test and zero failures/errors. Evidence: verification copy `.expo/release-build.log`, `.expo/native-test.log`, and the native JUnit XML.
- The normal working-project `npm run build:release` also passed in 2m 15s. Default output paths now contain 3.1.6/code 16 rather than the previous release.
- Both builds verify with the existing upload certificate `f42d892c87add3a257f3c33747de1551f5e1bd01db7cfd1580dbe33d96fdd69a`. Package `com.kmsoftx.dailywork`, minSdk 24 and targetSdk 36 are retained.
- All four production ad IDs were confirmed in the compiled AAB. All 28 inspected 64-bit ELF libraries and APK ZIP alignment passed 16 KB static checks.
- The clean build includes the updated native-provider error handler. Its runtime/configuration source matches the working source; the complete SQLite schema string is unchanged from the 3.1.5 AAB, and effective APK permissions match 3.1.5.
- Signing inputs remain ignored; public Gradle properties contain no upload credentials. Exported public text was scanned for the configured nontrivial signing passwords without printing values.
- Working and isolated APK/AAB bytes are not identical. This phase verifies clean-source buildability, source/configuration and signing compatibility, not deterministic byte-for-byte reproducible artifacts.

## Delivery artifacts

- `D:/Worker_App/DailyWork-3.1.6.apk`, SHA256 `2875B6FB15DD8C36B92A7E21E0E00A5ADF9DB43301E82360A227EC6755FDC07B`.
- `D:/Worker_App/DailyWork-3.1.6.aab`, SHA256 `F11CB0526D8FACDB3CF859AACEA6E4DAF33EA06DC43BD800318CE4FC5BBC563C`.
- Earlier versioned artifacts are preserved. No APK was installed by this phase.

## Data protection and remaining gates

- No existing app database, installed app, PIN, backup file or device data was accessed/cleared by implementation or synthetic tests.
- No database schema migration, financial recalculation, SDK/permission/ad-unit change, console modification or publication is part of this phase.
- Real Play-signed upgrade preservation, API 24/25 device behavior, 16 KB runtime testing, privacy/console verification and broader UI checks remain separate explicit gates.
- Stop after this High-priority phase and wait for owner approval before Medium/Low tasks or optional features.
