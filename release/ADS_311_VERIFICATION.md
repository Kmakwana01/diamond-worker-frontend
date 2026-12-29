# DailyWork 3.1.1 / code 11

## Changes

- Same navy/purple theme. One anchored adaptive banner moved from under the header to above bottom navigation, with its own border/reserved space and a 20 dp non-clickable buffer above navigation.
- Production IDs unchanged. Debug still uses Google test IDs. The owner confirmed the connected physical phone is registered as an AdMob test device, explaining its Test Ad label even with production units in a non-debuggable release build.
- Rewarded and interstitial formats now preload after SDK permission, local preference hydration and foreground eligibility, rather than waiting until Profile opens. No load callback automatically shows an ad.
- Both full-screen formats have at most two timed recovery retries per failure sequence, respecting a minimum minute between load starts. Background/lock and consent revocation cancel retries. Loaded caches expire after 45 minutes.
- The load watchdog is 65 seconds rather than 30: actual phone logs showed 60-second SDK network timeouts, so the previous watchdog could discard a request prematurely. This does not guarantee network or fill success.
- Profile reward card moved near the top and remains visible during consent/initialization/loading. It has explicit loading, enable, saved-reward, retry and retry-countdown states. A user can explicitly complete consent preparation from this card without leaving Profile. Stored ad-free time displays while offline and survives a retry after a failed preference save.
- Automatic consent preparation has bounded foreground retries. A privacy-options change updates ad eligibility and prevents cached ads from surviving a revoked permission. No fabricated consent is used.
- Interstitial placements: existing report completion, plus successful new-work batches. After at least four new work saves and 90 seconds of unlocked foreground engagement, a loaded ad may show only after the form closes. Time entering forms counts for session warmup; report dwell is tracked separately on main screens. Save and add another does not show an ad inside the open form. Edited/deleted work, failed saves, payments, startup, tab switches, backups and locks do not trigger this placement.
- Both interstitial placements share a three-minute gap after any full-screen ad, maximum two presentation attempts per session and six per UTC day. Completed records are saved before an ad is considered. Missing ads skip without waiting or appearing later automatically.
- Native diagnostics log only format/load/open state and sanitized error codes, without SDK request URLs, cookies, financial records or ad identifiers.
- Public policy drafts and owner setup guide updated for the work-batch placement. This does not publish the external website or modify console settings.

## Verification

- TypeScript passed.
- Full regression suite passed: 53 JavaScript tests and 4 SQLite tests (57 total), logged in `.expo/ads-311-tests.log`. One additional engagement-clock regression was then added and the final 35-test ads suite passed in `.expo/ads-311-final-tests.log`; 58 distinct tests pass across the existing and final suites.
- Tests cover new early-load ordering, Profile eligibility, bounded timed retries, background cancellation/resumption, work completion trigger, no ad during Save and add another, shared placement caps, no late automatic display, storage recovery, persistent earned pause and reward-card readiness states.
- Final Android APK and AAB build passed in 49 seconds (`.expo/ads-311-final-build.log`).
- APK metadata confirms package com.kmsoftx.dailywork, version 3.1.1/code 11, minSdk 24 and targetSdk 36.
- APK signature verified with SHA-256 certificate `f42d892c87add3a257f3c33747de1551f5e1bd01db7cfd1580dbe33d96fdd69a`.
- `check_ad_bundle.py` confirmed all three supplied production unit IDs in the compiled AAB, with no obsolete publisher ID.
- APK zip alignment at 16 KB passed; all 28 64-bit ELF libraries have at least 16 KB LOAD alignment. This is static verification, not a 16 KB runtime test.

## Artifacts

- `D:/Worker_App/DailyWork-3.1.1.apk`, SHA-256 `0083A2AD217F9ABBD19D39D2D70F4CD74D4E0726761667235A04B8F62D80ABE3`.
- `D:/Worker_App/DailyWork-3.1.1.aab`, SHA-256 `740B188756D45946111D71296C260DF68E3DDA859634226F5CC121300F092F66`.
- Earlier versioned 3.1.0 artifacts were preserved. Install this 3.1.1 APK over the locally signed 3.1.0 APK with `adb install -r`; no data clear is required.

## Read-only phone findings

Before this update, the connected physical phone ran release 3.1.0/code 10 without DEBUGGABLE. Sanitized request metadata confirmed the owner's production publisher, banner and rewarded units were actually requested. Google reported network timeouts and a no-fill response. The owner had disabled Private DNS filtering and confirmed test-device registration. These findings do not establish availability for every format or region.

## Remaining manual checks

The owner is operating the phone/browser manually. No new build has been installed by this work. Verify the bottom banner on device, reward loading/earning/expiry, both capped interstitial placements, offline recordkeeping, native device-lock interaction and consent changes using test ads. Readiness callbacks must not display an ad until a valid user action/completed task.

Google ad availability, eCPM and real impressions are not guaranteed by preloading. Real Play-signed upgrade and 16 KB runtime testing remain separate from static signing/alignment checks. Existing production Data safety answers and historical account handling still need owner confirmation before publication. SDKs, data categories and ad unit IDs have not changed in this patch.
