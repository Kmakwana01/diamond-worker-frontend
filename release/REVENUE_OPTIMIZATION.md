# Ad revenue setup for DailyWork 3.1.5

The client increases eligible ad opportunities; it cannot set advertiser bids, guarantee eCPM or solve a Google no-fill response. Console settings below have not been changed by this work. No additional ad unit or SDK is required for the current four formats.

## Implemented policy

| Placement | Previous | Current |
| --- | --- | --- |
| Work batch interstitial | 4 new saves | 3 new saves, after closing the form |
| Interstitial session warmup | 90 active seconds | 60 active seconds |
| Report completion | 20 seconds review + Done reviewing | Unchanged |
| Interstitial minimum gap after a fullscreen | 3 minutes | 2 minutes |
| Interstitial caps | 2/session, 6/UTC day | 3/session, 8/UTC day |
| App-open caps | 1/session, 2/UTC day | 2/session, 4/UTC day |
| App-open gap after a fullscreen | 4 minutes | 3 minutes |

The banner remains a single anchored adaptive slot on main screens. Its successful refresh stays SDK/server-controlled. Existing consent, ad-free hour, first two launch grace, short startup deadline, foreground eligibility, mutual exclusion, unavailable-ad skip, locks/forms and persisted cap safeguards remain.

## Manual AdMob settings

1. Apps > DailyWork > Ad units > banner > Advanced settings: enable **Automatic refresh > Google optimized**. Save. This is Google's recommended refresh method. Do not add a custom client refresh timer or duplicate the banner on the same screen.
2. Inspect each unit's **eCPM floor**. Because rewarded has returned no-fill, use **Google optimized > All prices** initially to establish fill and revenue data; do not set a high manual global floor merely to raise the displayed eCPM. All prices prioritizes fill and may reduce reported eCPM. A high floor can reject lower bids and reduce impressions or total revenue.
3. If unit frequency caps were set to the previous app limits, adjust the interstitial cap to **8/day** and the app-open cap to **4/day**. The client also enforces session and cooldown limits. Check app-level caps too: stricter server limits can further reduce serving. Leave voluntary reward access intact.
4. Keep this phone registered as a test device during QA. Verify all formats in Ad Inspector; resolve any no-fill, configuration or network errors before interpreting revenue. Test traffic is not evidence of live demand.
5. After collecting live data, inspect Reports > Ads activity by **ad unit, format and country**. Compare equal seven-day windows for match rate, show rate, impressions per active user, estimated revenue per active user, eCPM, retention and crashes. Increased frequency is an experiment, not proof of higher revenue. If retention or revenue per user falls, reduce frequency.
6. Once fill is stable, test **Google optimized > Medium floor**, if available, on one fullscreen unit at a time. Compare total revenue and fill against the baseline. Medium balances higher paying ads and fill; it does not guarantee an uplift. Avoid changing every floor and placement simultaneously.
7. For additional advertiser competition, consider AdMob **Mediation > Bidding** only after the baseline works. Each third-party source requires its own account approval, mapping, compatible SDK/adapter integration, consent/disclosure review and testing. No third-party mediation is configured in this build; do not add unmapped sources and expect them to serve.

Before production, update the public privacy-policy page from the revised local draft. Unit IDs, SDKs, permissions and data categories have not changed in this release.

## Official references

- [Interstitial placement guidance](https://support.google.com/admob/answer/6066980)
- [App-open guidance](https://developers.google.com/admob/android/app-open)
- [Google-optimized banner refresh](https://support.google.com/admob/answer/3245199)
- [eCPM floors and fill trade-offs](https://support.google.com/admob/answer/3418058)
- [Mediation optimization and bidding](https://support.google.com/admob/answer/7374110)
