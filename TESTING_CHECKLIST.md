# Test matrix

Run npm test for rate calculations, time boundaries, attendance, balances, accruals, backup format, encrypted round trips and SQLite constraints. The backup tests use mocked file and native adapters. Python runs the SQL from the application schema and totals query against real SQLite with 10,000 work entries and 5,000 payments. Run npm run typecheck for the app entry point and live modules.

Run python scripts/check_pages.py against the rebuilt release AAB. Verify APK ZIP alignment separately using Android build-tools zipalign with -c -P 16 -v 4.

## Manual acceptance

- Install offline, finish setup in all three languages, switch themes and rotate the system font size. Verify no API request blocks app startup.
- Upgrade an existing version with known preferences, then verify old preferences and the notice about remote records.
- Enter work, partial payment, salary, bonus, deduction and an expense. Compare balances with FINANCIAL_RULES.md. Test day boundaries and month carry.
- Try duplicate saves, overlapping attendance pay, employer archive, edits and a failed import. Verify data after process and device restart.
- Create and restore a backup on a second phone. Test password failures, truncated files and picker cancellation.
- Check long Gujarati and Hindi text in exported PDFs. Test multiple pages, CSV quoting and Share.
- Verify reminder denial, device unlock cancellation, low storage, low-memory devices, large reports, background resume and 16 KB Android startup.
- Verify Play signing and upgrade through a test track before production.
