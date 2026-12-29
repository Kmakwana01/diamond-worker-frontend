# Daily Work 3
- [x] 1. Inspect legacy storage, Android identity and baseline. TypeScript blocked by ignoreDeprecations 6.0. Native release output code 8. No local financial cache identified.
- [x] 2. SQLite v1, local calendar dates and decimal calculations
- [x] 3. Replace network and auth root. Keep old inactive frontend modules for reference.
- [x] 4. Localized onboarding, four destinations, theme and quick add
- [x] 5. Employer ledgers, work, rates, templates, payments, editing and deletion
- [x] 6. Attendance, salary proration, adjustments and settlement payments
- [x] 7. Backup, previous copy, PDF, CSV, sharing and normalized import
- [x] 8. PIN, device authentication, settings and optional local reminders
- [x] 9. Typecheck, 19 JS and 3 SQLite tests and Android smoke tests
- [x] 10. Build debug and signed local release. Play approval and rollout remain external.

## Verified on temporary API 33 emulators

Installed a debug update over v2.3.0 and switched between English, Gujarati and Hindi. On a separate fresh Android install in airplane mode, completed onboarding, saved a work template and 150 pieces at 5.50, recorded a UPI payment of 300 and saw 525 outstanding after restart and file restore. Opened the PDF share chooser. The emulator had no verifiable production work records.

## Further work before rollout

- Confirm Play version code and certificate. Verify the real v2 upgrade and server record availability. No production account data was accessed.
- Validate the remaining manual matrix in TESTING_CHECKLIST.md. No independent translation review or physical device testing yet.
- The current settlement is a period-tagged payment with a live balance. Recurring salary cycles other than calendar months, frozen settlement revisions, cross-record expense links, custom date display preferences, undo deletion and an editable occupation catalog are not included.
- New custom occupations and units are stored as names on entries and templates. The app uses one local profile, device-controlled biometric or passcode fallback and a device-specific optional PIN. PIN settings are not portable.
- Notification SDKs can add networking-related components. Audit actual traffic and historical account deletion before updating Play declarations.
- The old frontend source is inactive, not independently typechecked. Android changes need the existing native tree and scripts/native.cjs. The release does not enable advertising.
