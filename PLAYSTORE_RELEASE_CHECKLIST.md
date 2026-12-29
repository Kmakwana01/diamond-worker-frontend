# Release gate

- Compare package com.kmsoftx.dailywork, version code 9 and upload certificate with the highest Play Console release across all tracks. Increment if needed.
- Check the effective SDK and 16 KB page support in the actual AAB, not just app.json. Test on a 16 KB Android image.
- Verify Android permissions, third-party SDK behavior and the current target policy. Test a real in-place upgrade through Play testing.
- Decide old account data recovery, retention and deletion handling before rollout. Keep a functioning deletion contact for any retained server records.
- Update the privacy and terms pages, Data Safety, ads declaration, support contact and review access. Verify English, Hindi and Gujarati screenshots, PDFs and user-facing copy.
- Use an internal test, then a small staged production rollout. Do not release if an existing user's records or balances could be misrepresented.

Official references
- [Target SDK policy](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)
- [16 KB pages](https://developer.android.com/guide/practices/page-sizes)
- [User data](https://support.google.com/googleplay/android-developer/answer/10144311)
- [Update requirements](https://support.google.com/googleplay/android-developer/answer/9859350)

## Candidate listing

Daily Work: Salary Diary

Track work, earnings, attendance and pending pay offline, without a login.

## Candidate release notes

Diamond Work is now Daily Work. Track different jobs and employers, record payments, and share salary statements offline. Back up your diary before switching phones. Records that were only on the previous server do not automatically appear on your device.
