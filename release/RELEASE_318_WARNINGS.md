# Version 3.1.8 / code 18: release warning follow-up

## Scope

The owner specifically authorized resolving the warnings for the next build. This follow-up changes release optimization and artifact validation only. Low-priority UI tasks and optional features remain unapproved and were not started. No app installation, device-data change, console change or publication is included.

## Changes

- `android/app/build.gradle`: enabled R8 code optimization/obfuscation and resource shrinking for release. The standard Android optimization rules and existing project/SDK consumer rules are retained. No blanket keep-all or ignore-all-missing-classes rule was introduced.
- The existing explicit `com.google.android.gms.permission.AD_ID` permission remains in maintained Android source and app configuration.
- Added `:app:verifyReleaseBundle`, which builds the AAB, checks its compiled manifest contains AD_ID, requires its embedded R8 deobfuscation mapping and compares the embedded mapping byte-for-byte with this build's `mapping.txt`.
- `scripts/build-android.cjs` invokes that verification task for AAB/both modes. `scripts/check-native.cjs` also rejects missing source permission or disabled release optimization before building.
- Version advanced to 3.1.8 / code 18. No SDK, ad unit, financial calculation, database schema, PIN format or theme change is part of this follow-up.

## Verification

- Signed APK/AAB build passed in 3m 26s: 498 tasks, 60 executed. Evidence: `.expo/release-318-build.log`.
- The new Gradle artifact guard passed: embedded R8 mapping matches `mapping.txt` byte-for-byte, and the compiled AAB manifest contains AD_ID. The mapping is retained inside this versioned AAB; no separate upload is normally needed when Play consumes this AAB.
- Native-source configuration check passed after formatting the build scripts.
- APK metadata: 3.1.8/code 18, `com.kmsoftx.dailywork`, minSdk 24, targetSdk 36. APK permission dump confirms AD_ID; effective permissions are unchanged from 3.1.7.
- Signing verification passed with the existing upload certificate `f42d892c87add3a257f3c33747de1551f5e1bd01db7cfd1580dbe33d96fdd69a`.
- All four production ad IDs are present in the compiled AAB, with the obsolete publisher absent.
- APK ZIP alignment and all 28 inspected 64-bit ELF LOAD alignments pass static 16 KB checks. This does not prove runtime behavior on a 16 KB device.
- Complete SQLite schema string is unchanged in the 3.1.7/3.1.8 compiled bundles. Custom native module and activity are accounted for in the R8 mapping; this is static inspection, not native runtime verification.
- Existing 3.1.7 regression evidence (101 JavaScript, 4 SQLite and one native interoperability test) remains baseline evidence. It does not replace device testing of the optimized APK. No application runtime source was changed by this warning follow-up.
- Upstream Gradle/Expo deprecation/configuration warnings remain outside these two Play warnings.

## Delivered artifacts

- `D:/Worker_App/DailyWork-3.1.8.apk`: 69,736,410 bytes, SHA256 `9C13B0993EFBD07EEAC840AE8F324C5461C1DE370A650C511B902D1CEF89730C`.
- `D:/Worker_App/DailyWork-3.1.8.aab`: 40,280,443 bytes, SHA256 `2A52013DF9EBFF883C814C65CEA3AE8CD6E619FAAD7FB6493F6BADCF3D27DB0C`.

Earlier versioned artifacts are preserved. No APK was installed or app data accessed.


## Play Console steps still required

1. Upload the new version-18 AAB to internal testing and verify Play recognizes its deobfuscation file and AD_ID permission.
2. In App content > Advertising ID, keep an accurate Yes declaration for AdMob and the actual usage purposes; restore release-blocking validation.
3. If Play still reports that one active artifact lacks AD_ID, inspect older active production/testing releases and replace or deactivate the affected release as appropriate. A new artifact cannot modify an old artifact or change the account's declaration.
4. Test this optimized release APK on a registered ad test device before production: startup, consent/all ad formats, work/payment saves, reports/PDF, backup/restore, PIN/device authentication, reminders, background and unlock. R8 can affect reflection/JNI code even when compilation succeeds. Device acceptance and existing upgrade/16-KB-runtime gates remain pending.

## References

- [Google: Advertising ID permission](https://developers.google.com/admob/android/quick-start#optional_declare_ad_id_permission_for_previous_versions_to_work_with_android_13)
- [Google Play: deobfuscation mapping in App Bundles](https://support.google.com/googleplay/android-developer/answer/9848633)
- [Android: R8 optimization](https://developer.android.com/topic/performance/app-optimization/enable-app-optimization)
- [Android: reflection/JNI keep rules](https://developer.android.com/topic/performance/app-optimization/keep-rules-overview)
