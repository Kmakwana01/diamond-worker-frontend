# DailyWork 3.1.5 / code 15

## Higher-frequency placements

- Work-batch interstitial eligibility changes from four to three successful new saves, after the form closes. Warmup changes from 90 to 60 active seconds. Reports still require 20 seconds of review and an explicit Done reviewing action.
- Interstitial gap changes from three to two minutes after any fullscreen finishes; caps change from two/session and six/UTC day to three/session and eight/UTC day.
- App-open gap changes from four to three minutes after any fullscreen finishes; caps change from one/session and two/UTC day to two/session and four/UTC day.
- Placement thresholds are centralized in `AD_LIMITS` and used by both preload eligibility and presentation gates, preventing inconsistent caps.
- Consent gates, initial two-launch grace, short startup deadline, 30-second return threshold, fullscreen exclusion, optional earned ad-free hour, saved-data safety, background/lock/form guards and no late load-triggered interruptions remain in force.
- One shared anchored banner remains. No custom banner refresh timer, additional ad units, SDKs, targeting data or permissions were added. Third-party mediation and console settings have not been changed.
- Local public-policy drafts, setup guide and store notes updated. `REVENUE_OPTIMIZATION.md` records manual console steps, measurement and floor/mediation trade-offs. Higher request eligibility is not evidence of increased served impressions or eCPM.

## Verification

- Initial revised 52-test ads suite and TypeScript passed. An additional work-warmup regression was added for the final suite.
- Final TypeScript and production configuration checks passed. All 72 JavaScript tests and 4 SQLite tests passed (76 total), including 53 ads tests. Evidence: `.expo/ads-315-full-tests.log`; SQLite runner reports separately on stderr.
- APK and AAB release build succeeded in 1m 30s: `.expo/ads-315-build.log`. APK metadata confirms version 3.1.5/code 15.
- APK signature verified against the existing upload certificate `f42d892c87add3a257f3c33747de1551f5e1bd01db7cfd1580dbe33d96fdd69a`. The compiled AAB contains all four supplied production unit IDs, without the obsolete publisher.
- APK 16 KB zip alignment and all 28 64-bit ELF LOAD alignments passed. This is static verification, not a 16 KB runtime test.
- APK: `D:/Worker_App/DailyWork-3.1.5.apk`, SHA256 `2F0F59EAD127AE2CA7407B700E0F3FFDAE61AD2334DAE805432034CB984AA145`.
- AAB: `D:/Worker_App/DailyWork-3.1.5.aab`, SHA256 `DA8692D3A8AB1C7C71A090024D47C2392EBBAC259286BD792EE9C8912AE4DDD3`.
- Earlier versioned artifacts preserved.
- Existing phone test-device registration should be retained. This build has not been installed or tested for actual playback by this work. Earlier rewarded no-fill/network failures remain unresolved until successful SDK serving is observed.

## Manual validation

Check three saves after 60 active seconds, saving before warmup, Save and add another, failed saves, editing/deleting, repeated report completion, interstitial 2-minute boundaries, app-open 3-minute boundaries, session/daily limits across process restarts and UTC rollover, lock/form returns, denied/revoked consent and persisted earned ad-free time. No ad should appear on an ordinary tab switch or late inventory response.

Compare live revenue/user, retention, impressions/user, match/show rates and eCPM by format and country over equal time windows. The more frequent policy is an experiment and may reduce retention or revenue; there is no guaranteed uplift. Public policy publication, final Data safety review, Play-signed upgrade and 16 KB runtime checks remain separate.
