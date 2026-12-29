# Advertising integration verification

Historical 3.1.0/code 10 evidence. See ADS_311_VERIFICATION.md for the superseding 3.1.1/code 11 layout and loading update. Build-output paths below now refer to the latest build; use the versioned root artifacts for historical hashes.

Prepared 29 December 2026. Android package `com.kmsoftx.dailywork`, version 3.1.0, code 10.

## Implemented

- Owner-supplied App ID `ca-app-pub-3399958321382235~3051662879`.
- Owner supplied and production-enabled units in `src/ads/config.json`: Banner `ca-app-pub-3399958321382235/3099903959`, Interstitial `ca-app-pub-3399958321382235/1845843673`, Rewarded `ca-app-pub-3399958321382235/6005268891`. The owner supplied the additional IDs in Rewarded, Interstitial, Banner order. Debug always uses Google test units.
- Pinned react-native-google-mobile-ads 15.8.3 for this React Native 0.81.5 app. Final manifest-merger report resolves Mobile Ads 24.6.0 and UMP 3.2.0.
- One adaptive banner shared across Home, Work List, Reports and Payments, retaining the existing theme/navigation. Hidden during background/lock, setup, forms, settings, other sheets and busy operations, and throughout an earned ad-free hour. Preference hydration completes before banners appear, avoiding an ad before a saved reward is restored.
- Same banner retained across tab/sheet visibility changes rather than forcing reloads. Failed loads collapse, with no more than two delayed retries while visible. Successful refresh is managed by the SDK.
- Consent refresh, required form, SDK-reported ad-request gate, delayed measurement, privacy-choice entry points and banner replacement after changing choices. Consent state is read from UMP, not manually persisted as a boolean.
- Interstitial only at the Reports footer's explicit Done reviewing action: at least 90 seconds of eligible foreground engagement and 20 seconds in the report; minimum three-minute gap after any full-screen ad; maximum two attempts per app session and six per UTC day. Caps persist across restarts. Normal tabs/back navigation never triggers it. Missing ads skip immediately, with no later automatic display. Failed presentation conservatively consumes a cap slot.
- Optional Profile rewarded ad grants one hour without banners/interstitials only on the SDK earned-reward event. Early close does not grant it. The local expiry persists, duplicate reward events do not extend it, and storage failures honor the earned period in the current session. This is a non-transferable app benefit, not money or a ledger adjustment.
- Full-screen preload gating, one request per format per minute, 30-second load timeout, 45-minute cache expiry, single active full-screen presentation, listener cleanup and cache invalidation on consent changes. No automatic show on load.
- No ledger content supplied as ad parameters; no backend or mediation dependency added.
- Production requires three distinct valid units from this publisher plus an explicit enable flag. Standard release build commands run `ads:check` and native sync first. Gradle explicitly tracks the ad JSON file as a bundle input; this fixes the observed stale-bundle issue when changing only IDs/configuration.
- Version/config, Android permission/native sync, policy/terms/listing/Data safety drafts, app-ads.txt and owner setup guide updated.

## Completed checks

- TypeScript: passed.
- Ads policy/consent tests: 5 passed. Full-screen coordinator/cap/reward tests: 16 passed. Cover consent order, missing/unknown permission, offline cached decisions, delayed load/no automatic show, warmup/report dwell, session/day/cooldown enforcement, rejection/navigation fallback, background engagement, early close, reward persistence/expiry/idempotence, storage failure, consent revocation, stale ads, retry limits and disposal.
- Existing JavaScript diary/backup tests: 19 passed.
- Existing SQLite tests: 4 passed.
- Final-source expanded APK and AAB builds: passed in 2m 21s; log `.expo/ads-expanded-build.log`. Across existing and new suites, 44 automated tests passed (40 JavaScript and 4 SQLite).
- Final APK package/version: com.kmsoftx.dailywork / 3.1.0 / code 10; minSdk 24, targetSdk 36.
- APK signature verified. Certificate SHA-256: `f42d892c87add3a257f3c33747de1551f5e1bd01db7cfd1580dbe33d96fdd69a`.
- APK 16 KB zip alignment check passed. All 28 bundled 64-bit native ELF libraries have LOAD alignment of at least 16 KB. Runtime on a 16 KB device remains unverified.
- `python scripts/check_ad_bundle.py`: all three confirmed owner IDs found in the actual compiled AAB's JavaScript/Hermes asset. Old publisher `ca-app-pub-6812441129105873` absent. This checks artifact content rather than assuming source configuration reached the bundle.
- Merged Android manifest: correct owner App ID; AD_ID permission present; DELAY_APP_MEASUREMENT_INIT true.
- `npm run ads:check`: passes with three distinct confirmed owner unit IDs and enabled production configuration. Disabled/missing production configuration is rejected.

## Not yet completed

- AdMob consent/privacy messages, app-ads.txt hosting/verification and Play declarations have not been changed through an account session. The owner requested manual browser control; use ADMOB_SETUP.md.
- Public privacy/terms pages have not been updated by writing these local files.
- No new emulator/physical-device UI or network tests were performed for advertising. UMP EEA/US test geography, decline/revocation, ad rendering, offline recovery, test-device/Ad Inspector and real fill require device validation.
- Real Play-signed upgrade and 16 KB runtime tests remain unverified. Static alignment alone is not runtime proof.
- Android only. No iOS App ID was supplied; do not ship an iOS build from this configuration. Expo logs the missing iOS ID warning during Android bundling; Android uses its verified App ID.
- No revenue, eCPM, retention or mediation improvement is claimed or guaranteed. Native and app-open formats and third-party mediation are not enabled.

The earlier 3.0.0/code 9 release evidence remains historical and does not certify this advertising update. Production ad configuration does not establish successful ad serving or completion of device/account checks.

## Current configured artifacts

These replace earlier preparation artifacts. The supplied production units are configured, but account setup/device validation remains incomplete. Do not treat compilation as proof of ad delivery or production readiness.

- APK `D:/Worker_App/DailyWork-3.1.0.apk`: SHA-256 `E2FEE95D09571516AF84D5ED64864CC020F866AE88603A6F96F93AB4230F8ED6`.
- AAB `D:/Worker_App/DailyWork-3.1.0.aab`: SHA-256 `C004E4DB54880AA61C32879730705B7F4C2BD24DE853EA829497D61C257A5FC5`.
- Root copies match `android/app/build/outputs/apk/release/app-release.apk` and `android/app/build/outputs/bundle/release/app-release.aab` respectively.
