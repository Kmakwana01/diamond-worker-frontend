# DailyWork 3.1.2 / code 12

## Changes

- Removed the banner wrapper's blank top/bottom padding. The Advertisement label now sits below the creative as a compact non-interactive separator above navigation. The SDK creative and its AdChoices controls remain untouched. Existing navy/purple theme retained.
- Added deduplicated fullscreen preparation diagnostics for consent, preferences, foreground eligibility, form visibility, caps, retry intervals and readiness. No raw SDK request payloads are logged.
- Reward retry states explain that an ad may be unavailable. Existing preloading, bounded retries, earned-only rewards and interstitial placement limits remain in place.
- No SDK, production ad-unit ID, permission or data-category changes from 3.1.1.

## Verified

- TypeScript and production ads configuration checks passed.
- All 35 ads tests passed: `.expo/ads-312-tests.log`.
- Release APK and AAB build succeeded: `.expo/ads-312-build.log`.
- APK metadata: com.kmsoftx.dailywork, version 3.1.2, code 12.
- Signature verification passed with existing upload certificate f42d892c87add3a257f3c33747de1551f5e1bd01db7cfd1580dbe33d96fdd69a.
- Compiled AAB contains all three supplied production units and no obsolete publisher ID.
- APK 16 KB zip alignment passed; all 28 64-bit ELF libraries have LOAD alignment of at least 16 KB. Runtime verification remains separate.

## Artifacts

- D:/Worker_App/DailyWork-3.1.2.apk — SHA256 14AF687D2618E9518D41F3B6ED99D3CB2DC234240910E78ACB6E4E1B1CDA5A94
- D:/Worker_App/DailyWork-3.1.2.aab — SHA256 2CE54F6AE04F5EC6ECD85B5554F83D741482AC603261BA5710A4397BC674D259

## Serving status and manual follow-up

Read-only diagnostics on the previously installed 3.1.1 release showed banner loaded, rewarded googleMobileAds/no-fill, and network timeouts. The owner confirmed the rewarded and interstitial unit types and test-device registration. No-fill means the SDK request succeeded but returned no inventory; this patch cannot guarantee inventory or eCPM. Interstitial serving and successful rewarded playback remain unverified.

The owner must install this APK manually; no installation was performed during this patch. Check compact banner layout, Profile Ad-free hour, earned reward persistence, capped work/report interstitial placements and offline recordkeeping.

In AdMob Settings > Test devices, configure the phone's Ad Inspector gesture. Reopen DailyWork, load an ad, then perform that gesture. In Ad Inspector, inspect the rewarded and interstitial units' latest SDK request details, error and latency. Allow time for gesture configuration to propagate; restart after loading an ad if necessary. Do not share raw network request payloads or cookies.

References: [launch Ad Inspector](https://developers.google.com/admob/android/ad-inspector/launch-ad-inspector), [SDK no-fill definition](https://developers.google.com/admob/android/reference/com/google/android/gms/ads/AdRequest#ERROR_CODE_NO_FILL).

Real Play-signed upgrade testing, 16 KB runtime testing, public policy publication and final Data safety accuracy remain owner release checks. This build is not evidence of production publication or successful live fullscreen serving.
