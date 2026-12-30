# Play Console AD_ID warning: next release

The app declares `com.google.android.gms.permission.AD_ID` in both `app.json` and the maintained Android manifest. Read-only verification of the latest local `app-release.apk` with Android SDK `aapt2 dump permissions` found `AD_ID`. The latest local `app-release.aab` base manifest also contains `AD_ID`. These are build artifacts from code 27, before the next code 28 build.

The local archived `D:\Worker_App\DailyWork-3.0.0.aab` does **not** contain `AD_ID`; archived AABs 3.1.0 through 3.1.17 do. The old 3.0.0 bundle is a plausible cause **only if Play Console still marks it active**. This cannot be confirmed from local files. Adding the same permission again to source or rebuilding alone will not fix a warning about another active artifact.

The next source version is 3.1.19 / code 29. Do not upload a previously built AAB under a versioned filename. Build and inspect the new `frontend/android/app/build/outputs/bundle/release/app-release.aab`; the `build:release` task runs `verifyReleaseBundle` and fails if the AAB base manifest lacks `AD_ID`.

In Play Console, inspect DailyWork's App bundle explorer / Latest releases and bundles. Filter for active bundles and inspect permissions for every active version, including production, internal, closed and open testing tracks. If code 9 or another older bundle without `AD_ID` is active, replace or deactivate that bundle in its track. Check whether a staged production rollout still serves it. Keep the Advertising ID declaration set to **Yes** because this app uses AdMob; turn release blocking errors back on after the active-artifact mismatch is resolved. Confirm the warning disappears only after Play has processed the track changes.

This is a Console track-state task, not an app data or AdMob SDK change. No build, upload, Console change or publication was performed for this note.
