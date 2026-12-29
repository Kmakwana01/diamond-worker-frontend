# Building DailyWork Android

This repository maintains its Android source tree. Include `android/`, its Gradle wrapper (including the wrapper JAR), sanitized `android/gradle.properties`, and `modules/diary-crypto` in source control. Do not run `expo prebuild --clean`: it would discard maintained native settings.

## Prerequisites

- Node 20 with npm, Java 17, Android SDK platform/build tools 36, NDK 27.1.12297006 and the dependencies recorded in package-lock.json.
- Set `JAVA_HOME` and `ANDROID_HOME`/`ANDROID_SDK_ROOT`, or use an ignored `android/local.properties` for the SDK location.
- Run `npm ci` in this directory. Do not copy generated Android build directories from another checkout.

## Private release signing

Use the existing upload key so upgrades remain compatible. Never generate a replacement key just to make a build pass.

Configure the four `MYAPP_UPLOAD_*` inputs through CI environment variables, user Gradle properties, or an ignored `android/signing.properties` copied from the sanitized example. Environment variables take precedence, then Gradle properties, then the local file. Relative key paths resolve from `android/app`; absolute paths also work.

Public `android/gradle.properties` must contain no upload credentials. Release packaging fails if signing inputs are missing or point to the standard debug key. Debug/native unit checks do not require release credentials. The standard Android debug keystore can be generated separately on a new development machine; it is not the release key.

## Checks and build

```cmd
npm run native:check
npm run typecheck
npm test
npm run build:release
```

`build:release` builds both APK and AAB. `build:android` builds only the APK; `build:aab` builds only the AAB. The launcher sets production mode, checks native sources and ads configuration, synchronizes version metadata, and invokes Gradle with two workers. It does not install or publish.

Outputs:

- `android/app/build/outputs/apk/release/app-release.apk`
- `android/app/build/outputs/bundle/release/app-release.aab`

For an offline CI machine with prepopulated Gradle/npm/Android dependencies, set `DAILYWORK_GRADLE_OFFLINE=1`. Optionally set `DAILYWORK_MAVEN_CACHE` to a local Maven mirror containing the public react-android/hermes-android artifacts. This cache is optional; no workstation-specific path is required in source. An offline build does not prove a cold dependency download.

## Reproduce from current reviewed source without touching the working checkout

```cmd
npm run source:snapshot -- D:\Worker_App\.release-checks\new-source-directory
```

The destination must be new and outside this frontend directory. The exporter copies current Git-eligible source, including reviewed untracked files, while omitting ignored credentials, keys, dependencies and build outputs. It does not stage, commit, delete or publish anything. Supply dependencies and private signing inputs separately, then run the normal checks/build there.

This is a clean-source reproduction of the working candidate, not proof that changes were committed upstream. Review and commit the intended public source in the normal workflow; never use a blanket force-add for ignored files. Verify the resulting certificate against the existing upload certificate, version, permissions, compiled ad IDs and 16 KB alignment. Real Play-signed upgrade and 16 KB runtime testing remain separate checks.


## Optimized release and Play warning checks (3.1.8+)

Release builds enable R8 code optimization/obfuscation and resource shrinking, using the default Android optimization rules plus the existing React Native/Expo/SDK consumer rules and project rules. Do not turn optimization on only after testing a different APK: test the optimized release APK itself.

The release launcher now uses `:app:verifyReleaseBundle` for AAB builds. That task builds the bundle, checks its compiled manifest contains `com.google.android.gms.permission.AD_ID`, and requires the embedded `BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map` to match the local mapping. Builds fail if either check fails. `native:check` also rejects disabled release optimization or a missing explicit source permission.

- Mapping: `android/app/build/outputs/mapping/release/mapping.txt`.
- Keep each version's mapping with its exact APK/AAB; mappings from other versions cannot decode that build reliably.
- AGP embeds this mapping in the AAB for Play to consume. Upload the new AAB rather than an old artifact.
- New code cannot edit the Advertising ID declaration or repair an older active artifact in another Play track. Keep the declaration accurate for AdMob, restore blocking validation in Play Console, and review older affected active releases separately.
- Optimized native code needs owner-operated release smoke testing: startup, all four ad formats/consent, database reads and saves, restore, PIN/device authentication, reminders, export and background/unlock. A successful R8 build alone is not runtime proof.
