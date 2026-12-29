# Emulator testing

Tested the installed release on emulator-5554 with Wi-Fi and mobile data disabled.

## Verified flows

- Saved piece work at one piece times INR 25 and checked INR 25 earnings.
- Saved hourly work at 120 minutes times INR 50 per hour and checked INR 100 earnings.
- Edited the hourly rate to INR 60 and checked INR 120 earnings and updated balances.
- Deleted the hourly entry after confirmation and checked the totals reverted.
- Saved an INR 10 partial payment, confirmed the overpayment warning, and checked the payment history and balances.
- Restarted the app while disconnected and verified the saved work and payment remained.
- Opened the monthly work table, daily details, and calendar.
- Opened monthly, yearly, and custom report periods.
- Generated a PDF offline and opened the Android share sheet.
- Saved a CSV to a local folder and inspected the resulting file.
- Changed Profile language to Hindi and back to English.
- Opened Edit Profile, Employers, Templates, and Reminders.
- Scrolled Edit Profile to its lower settings and saved the existing profile successfully.

## Corrections

- Removed the repeated Details heading in the work list.
- Made the monetary daily average the prominent report statistic.
- Limited the diamond-specific quantity label to diamond work.
- Adjusted the scrolling container used by Profile and settings forms.

## Data handling

Copied the original SQLite database before saving temporary entries. Restored it after transaction testing and checked database integrity. Temporary work, payments, and preference changes were removed by the restore.

## Coverage limits

Physical fingerprint authentication and every occupation/pay-method combination still need device coverage.

## Additional offline checks

- Created and restored a plain JSON backup.
- Created an encrypted backup and restored it using the correct password. An incorrect password was rejected.
- Verified the lock screen covers settings after returning from Android file selection.
- Set an app PIN, rejected an incorrect PIN, unlocked with the correct PIN, and checked background relocking.
- Verified Android device-credential fallback, enabled and disabled device lock, and removed the temporary app PIN.
- Verified guidance for devices without an Android screen lock and disabled Save for an invalid four-digit PIN.
- Registered all five reminder types, creating 17 weekly/monthly schedules. A scheduled Work reminder arrived offline while the app was in the background and reopened the app when tapped.
- Kept the original navy and purple theme.
- Verified Work, Attendance, and Backup notifications were posted while the app remained in the foreground offline.
- Disabled all temporary reminders and verified zero remaining scheduled alarms. Removed temporary app/device locks, restored the original database and preferences, and restored connectivity.

Corrections include keyboard focus in Android sheets, lock-screen visibility around native file selection, explicit PIN guidance, and foreground notification handling. Android now uses the standard native PBKDF2 implementation with unchanged settings and formats. A native compatibility test, 19 app tests, four SQLite tests, type checking, and signed release checks passed.
