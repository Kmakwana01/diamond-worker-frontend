# DailyWork 3.1.3 / code 13 — app-open ads

## Implementation

- Confirmed owner-provided App open unit: `ca-app-pub-3399958321382235/4744247402`. Existing three units unchanged. Uses the installed SDK's AppOpenAd API without adding SDKs or permissions. Debug selects Google's dedicated test unit; release selects the owner's unit.
- Existing branded startup view and navy/purple theme retained. First two process launches are skipped. Subsequent eligible cold starts allow at most 500 ms for local preferences and then a 1.5-second startup window for consent, SDK initialization and ad readiness. No response may show after that window/main content. Required consent still gates initialization and all requests.
- Preloaded app-open inventory may show on an immediate eligible foreground return after at least 30 seconds in background. No delayed display after unlocking, closing a form, consent changes or a late load. Notification-shade interruptions and short switches skip.
- One attempt per process session, two per UTC day, with a four-minute minimum gap measured from the previous fullscreen's close/failure. Caps are reserved before presentation and persisted. Existing interstitial caps remain; all fullscreen formats share a presentation lock.
- Earned one-hour ad-free time suppresses app-open ads too. Consent revocation, app lock, forms, settings and busy operations block the placement. Preference failure fails closed. Loaded app-open caches expire after three hours, below Google's four-hour expiration.
- Old preference records migrate with zero new counters; launch and daily caps are retained across restarts. No diary data is added to ad requests.
- Local privacy policy HTML/Markdown, store copy and setup instructions updated. External public pages and console settings have not been changed.

## Checks

- Production ads configuration and TypeScript passed.
- All 69 JavaScript tests and all 4 SQLite tests passed (73 total), including 50 ads tests. Evidence: `.expo/appopen-full-tests.log`; SQLite's runner reports separately on stderr.
- Added 15 app-open tests covering preference migration, invalid counters, initial-launch grace, no-fill/late readiness, cold-start deadline, close/failure cleanup, mutual exclusion, return timing, locks/forms, daily/session caps, reward suppression, consent revocation and expiry.
- Release APK and AAB build succeeded in 2m 35s: `.expo/appopen-build.log`.
- APK metadata confirms version 3.1.3/code 13, minSdk 24 and targetSdk 36. Signature verified against existing upload certificate `f42d892c87add3a257f3c33747de1551f5e1bd01db7cfd1580dbe33d96fdd69a`.
- Compiled AAB contains all four configured production units, including the new app-open ID, with no obsolete publisher. APK 16 KB zip alignment and all 28 64-bit ELF LOAD alignments passed. These are static checks, not a 16 KB runtime test.

## Artifacts

- `D:/Worker_App/DailyWork-3.1.3.apk`, SHA256 `4398AABCFA8BE674CC25860EC4143D2EF305BFB7082947F8822CBF4F3C9BA8BC`.
- `D:/Worker_App/DailyWork-3.1.3.aab`, SHA256 `E97030F5430A3A54CF95DC40897D011C8C7F6EF8BC841A9528930D827462331B`.
- Previous versioned artifacts preserved. The new APK has not been installed on the owner's phone by this work.

## Manual device checks still required

Install the new APK over the locally signed release with `adb install -r`. Keep the physical phone registered as an AdMob test device. On fresh ad preferences the first two process launches skip app-open ads; use the third or later process launch to check startup. Slow/offline startup must continue without an ad. A later successful load must not interrupt the diary.

When a preloaded ad is available, background at least 30 seconds and return on a main screen. Check dismissal, one-per-session/two-per-day caps, and no ad after a brief switch, unlock, open form/settings, backup picker or consent prompt. Complete the optional reward and confirm app-open suppression survives reopening. Returning from an ad click must not stack another ad.

No device installation or playback test was performed during this integration. Previous rewarded no-fill/network issues are not evidence that the new app-open unit serves inventory. Inventory, impressions and eCPM cannot be guaranteed. Real Play-signed upgrade, 16 KB runtime validation, final Data safety accuracy and public privacy-page publication remain separate release checks.

## Research

- [Google app-open guidance](https://developers.google.com/admob/android/app-open): startup loading screen, skip late ads over main content, first-use grace, preloading and four-hour inventory expiration.
- [React Native format guidance](https://docs.page/invertase/react-native-google-mobile-ads/ad-formats): consent before SDK initialization/requests and test devices during QA. Implementation verified against the installed 15.8.3 API, rather than assuming newer library APIs.
