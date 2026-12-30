# Data Safety and app-content preparation

This worksheet describes the proposed 3.1.0 advertising update. Verify the final artifact, SDK behavior, historical-server handling and current Play forms before submission. The older 3.0.0 offline-only answers cannot be reused unchanged.

## Current implementation findings

- App.tsx starts src/offline/root.
- Active offline sources have no diary API. They now include Google Mobile Ads and UMP through react-native-google-mobile-ads 15.8.3 (SDK defaults Mobile Ads 24.6.0 and UMP 3.2.0; verify final resolved versions).
- No diary fields, employer names, balances, PINs or backup contents are passed as advertising parameters. No mediation adapters or standalone Firebase Analytics SDK were added.
- The app now uses banner, interstitial, app-open and optional rewarded formats. Local preferences retain full-screen frequency caps and the one-hour rewarded ad-free expiry. They are not diary financial records, are not included in diary backups, and are not passed to Google as custom targeting or user identifiers.
- Diary information is processed in local SQLite.
- File export, Android sharing, email, and external links are user initiated.
- Device authentication returns a result rather than biometric templates.
- Notifications are scheduled locally. Remote push registration is not called by the active app.
- The release still contains supporting Android SDK components and permissions. Do not treat this document as a blanket claim that every transitive SDK is inactive.

## Proposed Data Safety answer

Diary records remain local unless users export/share them. However, Google's advertising SDK collects and shares IP address, ad/app interactions, diagnostics and device/account identifiers for advertising, analytics and fraud prevention as described in the applicable SDK disclosure. Do not select a blanket no-collection/no-sharing answer for the advertising release.

Assess at least approximate location (IP-derived, no GPS permission), device or other IDs (advertising ID/app set ID and applicable SDK identifiers), app activity/interactions, and app information/performance including relevant diagnostics. Complete collection AND sharing, purpose, optionality and any exceptions based on the actual SDK version, consent modes and current form. Declining personalized ads does not necessarily disable all processing. Google's current disclosure may describe a newer SDK than this project's pinned compatible version; review its version scope.

SDK advertising transfers use TLS. User-directed exports/support messages require separate assessment. Determine deletion answers from actual local deletion, support practices, historical server handling and Google's own controls. Clearing a local diary does not delete Google advertising records or historical accounts. See [Google's SDK disclosure](https://developers.google.com/admob/android/privacy/play-data-disclosure).

Do not select encryption-in-transit answers merely because password-protected backups exist. Local backup encryption, local storage, and network transport describe different operations.

## Other declarations

- Ads. Yes for the advertising release.
- Advertising ID. Yes, with the SDK's actual purposes. Restore declaration blocking checks if they were disabled. AD_ID is included in this update.
- App access. All diary functionality is available without login. Optional local locks are configured by the reviewer.
- Target audience and content rating. Review the actual audience. No child-directed or under-age exemption was fabricated. An audience including children requires appropriate age treatment and Families checks before release.
- Financial features. Describe work/earnings/payment/expense recordkeeping accurately. The app does not provide loans, money transfers, banking, trading, or investment advice. Check the exact current form categories for recordkeeping tools.
- Account deletion. The offline version does not create accounts. Earlier online accounts and any retained historical data still require an appropriate support/deletion route.
- Sensitive permissions. The diary does not request location, microphone, camera, contacts or broad storage. The advertising SDK uses advertising ID according to consent and platform controls.
- Privacy policy. Publish the matching policy at an active public URL and ensure the app and listing link to it.
- Legacy service. The status, retention, and deletion of historical server data still require owner verification.

## Sources

- https://support.google.com/googleplay/android-developer/answer/10787469
- https://support.google.com/googleplay/android-developer/answer/10144311
- https://support.google.com/googleplay/android-developer/answer/13327111

