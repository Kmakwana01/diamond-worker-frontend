# Release verification

Checked on 2026-12-28.

## Candidate

- Package com.kmsoftx.dailywork.
- Version name 3.0.0 and version code 9.
- Target SDK 36 and minimum SDK 24.
- Upload file D:\Worker_App\DailyWork-3.0.0.aab.
- AAB SHA-256 840A97C60B0CCCD06B2990E429F463F49884AA2BDFC213F5AC5FE46869E7D093.
- The release APK signature verifies successfully.
- All 28 inspected 64-bit native libraries have ELF LOAD alignment of at least 16 KB.
- APK ZIP alignment passes zipalign with -P 16.

## Production evidence

The signed-in Play Console identifies DailyWork: Work Tracker, package com.kmsoftx.dailywork, with production version 2.5.0, code 8. The original production APK and upload AAB were downloaded through that app's bundle details.

The candidate and original production AAB upload certificates match.

Upload certificate SHA-256

F42D892C87ADD3A257F3C33747DE1551F5E1BD01DB7CFD1580DBE33D96FDD69A

The production APK uses a different Play app-signing certificate, which is expected when Google Play signs delivered APKs.

Production app-signing certificate SHA-256

F3F9CB43DCEDE11A542B564CC559B7BB93C6FB200BC6FB9515939791C1F564A2

A direct update from the Play-signed APK to the locally signed APK is not a valid Play upgrade test. Use a Play-signed candidate delivered through a test track or downloaded after Google processes the uploaded bundle. No certificate verification was bypassed and no original APK was re-signed.

## Runtime evidence and remaining work

Emulator-5554 currently runs Android API 30 with PAGE_SIZE 4096 and already has version 3.0.0, code 9. It therefore cannot establish a live version 8 to version 9 upgrade or a 16 KB runtime result in its current state. Its existing app data has not been removed for these release checks.

An isolated Android 15 Play Store 16 KB image was installed and an AVD created for compatibility testing at port 5580. It currently requires Android USB-debugging authorization, so a 16 KB runtime pass has not been recorded.

The production draft preparation page was opened. A Windows file-picker control failure prevented automated selection of the upload file. The user was given the verified top-level AAB path to complete that file selection. Do not interpret draft creation or file selection as an uploaded, validated, submitted, or published release.

The offline privacy policy, terms, store listing, release notes, reviewer notes, and Data Safety worksheet are prepared in this folder. They have not yet been published to the legal URLs or submitted as Play declarations.

## Reference requirements

- https://developer.android.com/guide/practices/page-sizes
- https://support.google.com/googleplay/android-developer/answer/9859350
- https://support.google.com/googleplay/android-developer/answer/11926878
- https://support.google.com/googleplay/android-developer/answer/10787469
