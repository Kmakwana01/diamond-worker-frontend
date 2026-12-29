# DailyWork ads setup — 3.1.5, code 15

No browser/account settings were changed. AdMob's Ready status is not proof that ad units exist or that ads will fill.

## 1. Confirm the four ad units

1. AdMob → Apps → DailyWork → App settings: verify owner-supplied App ID `ca-app-pub-3399958321382235~3051662879`, package `com.kmsoftx.dailywork`.
2. Ad units → Get started/Add ad unit → Banner.
3. Name it `DailyWork_WorkList_Banner`. Keep default/Google-optimized refresh and floor settings initially. Do not choose third-party mediation bidding options for a direct AdMob integration.
4. Confirmed Banner Ad Unit ID: `ca-app-pub-3399958321382235/3099903959`.
5. Confirmed Interstitial Ad Unit ID: `ca-app-pub-3399958321382235/1845843673`.
6. Confirmed Rewarded Ad Unit ID: `ca-app-pub-3399958321382235/6005268891`. Configure reward amount 1 and reward item Ad-free hour. The owner supplied IDs in Rewarded, Interstitial, Banner order.
7. These units are configured and production is enabled in `src/ads/config.json`. No additional format IDs are needed for this integration. Do not reuse the old `6812441129105873` publisher IDs in inactive legacy sources.

Debug builds always use Google's test units for all four formats. Release builds use the confirmed owner units and never fall back to a test unit or another publisher. The native sync script adds the ad JSON configuration as an explicit Gradle bundle input so changing IDs invalidates the JavaScript bundle cache. Account privacy setup, declarations and device validation remain necessary before publication.

## 2. Privacy messages

1. Publish `PRIVACY_POLICY.md` at the existing public policy URL used by the app/listing.
2. AdMob → Privacy & messaging → European regulations → Create message.
3. Select DailyWork, enter its public privacy URL, choose supported languages and review the consent, decline and manage-options choices required for the audience. Publish the message.
4. Configure applicable US state regulations settings/messages and review any other regional requirements shown for your audience.
5. Verify the target audience. This is a general work-recordkeeping integration; an audience including children requires appropriate age treatment and Families review before release.

UMP refreshes consent information before the first ad request each launch, presents required forms after setup/unlock and outside sheets, and gates Mobile Ads initialization on `canRequestAds`. Unknown/offline consent alone never grants permission; an existing valid SDK decision can survive a network failure. Android app measurement initialization is delayed. Profile and Help expose Ad privacy choices when UMP requires an entry point. Changing choices removes the current banner and rechecks eligibility.

## 3. app-ads.txt

1. AdMob → Apps → app-ads.txt: copy the personalized seller snippet and compare with this folder's `app-ads.txt`. The console snippet is authoritative.
2. Serve it publicly as plain text at `https://YOUR-DOMAIN/app-ads.txt` without login.
3. Put that developer website in the Play listing's developer contact website field. Use the website URL, not the full file URL.
4. Request/check verification in AdMob and allow time for crawling. Firebase Hosting can serve the file if your current website cannot. A Google Sites page containing its text is not a root-level app-ads.txt file.

## 4. Device tests before live serving

1. Use debug/test ads first. A normal React Native debug APK needs Metro running. Check the labeled banner above the bottom navigation on Home, Work List, Reports and Payments, both themes, all languages, and small/large screens. Check the reserved ad space and compact non-interactive Advertisement strip below the creative and above navigation. Only one shared banner exists at a time.
2. Open work/payment forms, profile, PIN, backup/restore and export sheets: banners must be hidden. Switching tabs/sheets must retain the same loaded banner rather than force new ad requests. Core diary features must remain usable without completing an ad.
3. Disable internet and test diary writes, payments, reports and backups. Ad errors must not block them or show error dialogs. Failed banners collapse; at most two retries occur a minute apart while visible. Restore connectivity and check recovery/background behavior.
4. On registered test devices, temporarily configure UMP debug EEA and regulated-US geography. Test accept, decline, reopening/changing choices, first launch offline and backgrounding during loading. Never ship debug geography or reset production users' consent.
5. Register a physical test device in AdMob before opening a release build with live unit IDs. Do not click live ads. Use Ad Inspector on a test device.
6. Verify final merged manifest App ID, AD_ID permission and delayed measurement. Recheck final-artifact 16 KB alignment/runtime and real Play upgrade. Earlier code 9 tests do not prove code 10.
7. Interstitial: spend at least 60 seconds on eligible main screens in this app session, including 20 seconds reviewing Reports. At the report list footer select Done reviewing. A loaded, permitted ad may show, then closing it continues Home. Missing/failed/stale ads skip immediately. Normal tab/back navigation never triggers the ad. Repeated taps must not show duplicates or delay navigation for an unavailable ad.
8. Verify the two-minute gap after any full-screen ad, maximum three interstitial presentation attempts per app session and eight per UTC day (retained across restarts). Failed presentation conservatively consumes a cap slot. Background/sheet time does not count as report engagement. Where AdMob exposes unit frequency caps, mirror a eight-per-day interstitial limit as an additional server-side safeguard.
9. Rewarded: Profile → Ad-free hour. After loading, tap Watch an ad for 1 ad-free hour. Only the SDK's earned-reward event grants the hour; closing early must not. Verify banner, interstitial and app-open suppression, persistence after reopening, displayed expiry and return of ads after expiry. The local reward is not copied in diary backups and is lost when app storage is cleared. It is not cash or a diary balance adjustment.
10. Test consent revocation with both full-screen formats preloaded. Old ads must be discarded. Both formats preload after consent and preference hydration, before opening Profile. Ad loads are limited to one attempt per format per minute; failed sequences receive at most two timed retries. Backgrounding/lock cancels retries. The 65-second load timeout permits the SDK's observed 60-second network timeout to finish. Cached full-screen ads expire after 45 minutes and listeners are released on disposal. No load completion may automatically show an ad later.
11. Save new work entries: after at least three successful saves in the session and 60 seconds of unlocked foreground engagement (including work entry time), a loaded interstitial may appear only when the work form closes. Save and add another must never show an ad while the form remains open. Work and report placements share the same two-minute, three-per-session and eight-per-UTC-day limits. Report review still requires 20 seconds on main screens. Editing/deleting existing work and recording payments do not trigger this placement.
12. Profile's Ad-free hour card is near the top and remains visible while consent/SDK preparation is pending. Check loading, retry countdown, storage-retry, explicit Enable reward ads and earned-expiry states, including going offline and reopening Profile quickly after app launch. Saved ad-free time must remain visible while offline.

## 5. Play Console update

1. App content → Ads → Yes, contains ads.
2. Advertising ID → Yes. Select the SDK's actual advertising/marketing, analytics and fraud-prevention purposes as applicable to the form. Restore release-blocking declaration checks if disabled.
3. Update Data safety using the SDK disclosure and `DATA_SAFETY_WORKSHEET.md`; a blanket no-collection/no-sharing answer is no longer accurate for active advertising.
4. Confirm target audience, content rating, public privacy URL, applicable active-release declarations and no-login reviewer access.
5. Upload the tested, final 3.1.5/code 15 AAB. Earlier 3.1.0/code 10 and 3.0.0/code 9 artifacts do not contain these loading and layout updates.
6. Use internal testing, then a controlled production rollout. Monitor Android vitals and AdMob Policy center. Review/approval does not guarantee immediate ad serving or revenue.

## 6. Revenue plan

The integration now uses four formats, including capped app-open ads, plus: one adaptive banner above the bottom navigation on the four main tabs, a capped interstitial after finishing report review or a batch of newly saved work entries, and an optional rewarded one-hour ad-free period. Keep forms, payments, app lock and backup flows ungated. No launch/exit interstitials or ads after every save. Native ads and third-party mediation are not enabled. App-open ads are enabled with a separate confirmed unit.

Review one to two weeks of requests, match rate, show rate, impressions per active user, estimated earnings, eCPM and country/format breakdowns. Also review user feedback, retention and stability using tools actually configured. No Firebase Analytics SDK was added.

Earnings depend on users, country, advertiser demand, season, consent, fill and retention. A high manual floor or more requests can reduce total revenue. Do not optimize eCPM alone. With enough traffic, consider a controlled mediation experiment with one suitable bidding partner, completing its onboarding, payment/tax requirements, adapter, privacy-vendor updates, app-ads.txt entries and tests first. No speculative mediation adapters were added.

Never buy artificial traffic, request clicks or refresh through a custom timer to manufacture impressions. Let AdMob manage successful banner refresh. Build legitimate impressions by making the diary useful enough that users return.

## References

- [Adaptive banners](https://developers.google.com/admob/android/banner)
- [Consent and revocation](https://developers.google.com/admob/android/privacy/gdpr)
- [SDK Data safety](https://developers.google.com/admob/android/privacy/play-data-disclosure)
- [app-ads.txt setup](https://support.google.com/admob/answer/9363762)
- [AdMob policies](https://support.google.com/admob/answer/6128543)
- [Rewarded implementation](https://developers.google.com/admob/android/rewarded)
- [Reward policies](https://support.google.com/admob/answer/7313578)

Actual results are recorded in `ADS_VERIFICATION.md`. Instructions are not evidence that unperformed account/device checks have passed.


## App-open ads (current 3.1.5 limits)

Confirmed App open unit: `ca-app-pub-3399958321382235/4744247402`. Debug builds use Google's dedicated app-open test ID; keep physical QA devices registered for test ads.

- First two process launches are a grace period. On the third and later launches, the existing branded startup view allows at most 500 ms for local ad preferences, then at most 1.5 seconds for consent/SDK/ad readiness. If not ready within that window, continue into the diary and cache only for a future return. A consent form is never bypassed to meet that deadline.
- After at least 30 seconds in background, an already-loaded ad may show on the immediate eligible return. Short interruptions, app lock, open forms/settings, backup/restore and busy operations skip that opportunity; closing or unlocking later never triggers it.
- Maximum two app-open presentation attempts per process session and four per UTC day, persisted before showing. At least three minutes after any fullscreen ad finishes. Other fullscreen formats share the same presentation lock; interstitials retain their own limits.
- Cache expires after three hours, below Google's four-hour limit. Earned ad-free time suppresses all automatic formats, including app open.
- Check cold startup with fast/slow network, expired inventory, background/return, first-run setup, lock/unlock, restored ad-free time, early ad close and denied/revoked consent. Device playback remains a manual check.
- Update the public privacy page using the revised local draft before publishing this release. No new data categories or SDKs were added, but placement/reward descriptions changed.

Reference: https://developers.google.com/admob/android/app-open
