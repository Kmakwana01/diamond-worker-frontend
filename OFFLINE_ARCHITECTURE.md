# Daily Work 3.0

The local Android module in modules/diary-crypto runs PBKDF2-HMAC-SHA256 through Android's standard SecretKeyFactory. It retains the existing 600,000 iterations, salt, key length, PIN records, and encrypted backup format. Other runtimes use the JavaScript implementation. Its native unit test checks a non-ASCII password against a standard-library test vector.

Run commands in frontend with Node 20, JDK 17, the Android SDK, Python 3 and the existing Android tree. The original .gitignore excludes Android. Retain a secure copy of the native tree and signing configuration. Do not run clean prebuild against it.

1. Install packages with `npm ci --legacy-peer-deps`.
2. Review and run `npm run native:sync` for the existing v2 Android tree. It updates branding, manifest and native entry point. Review code 9 against Play Console before release.
3. Use `npm run typecheck` and `npm test`. Start Metro with `npx expo start --dev-client` for debug work. Run `android\gradlew.bat assembleDebug` from android using the local wrapper.
4. For an independent offline install build the signed release from android with `.\gradlew.bat :app:assembleRelease :app:bundleRelease`. Do not commit credentials, local repositories or artifacts.

## Runtime

index.ts registers App, which loads src/offline/root.tsx. The Redux slice holds the current destination and invalidation counter. The four tabs and add sheet use native views. SQLite is authoritative. The old API, authentication and navigation modules are historical references and excluded from the active TypeScript program. Do not import them. The backend can stay offline.

The root loads preferences, employers and templates after SQLite opens. A save transaction triggers refresh of the visible page. The dashboard and statements use ledger queries, not a Redux copy of the database. Display lists are paginated. Large backups and PDF generation still use memory proportional to the export size.

## Extend

Add an occupation to jobs and its suggested method in money.ts, its icon in settings.tsx and its translations in words.ts. For a new earning method extend methods, calculate, dynamic fields and validation in form.tsx, add tests for money and historical backup compatibility, and review how its units appear in reports.

The device lock uses platform authentication and a SecureStore flag. SQLite is app-private and unencrypted. Android app backup is disabled. Cloud sync, payment execution, ads and account creation are absent.
