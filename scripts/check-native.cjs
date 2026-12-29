const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
for (const name of [
  "android/gradlew",
  "android/gradlew.bat",
  "android/gradle.properties",
  "android/gradle/wrapper/gradle-wrapper.jar",
  "android/gradle/wrapper/gradle-wrapper.properties",
  "android/build.gradle",
  "android/settings.gradle",
  "android/app/build.gradle",
  "android/app/src/main/AndroidManifest.xml",
  "modules/diary-crypto/android/build.gradle",
  "modules/diary-crypto/android/src/main/java/com/kmsoftx/diarycrypto/DiaryCryptoModule.kt",
]) {
  if (!fs.existsSync(path.join(root, name)))
    throw Error(
      `Missing maintained native source: ${name}. Restore it from version control; do not regenerate with prebuild --clean.`,
    );
}
if (
  /^\s*MYAPP_UPLOAD_\w+\s*=/m.test(
    fs.readFileSync(path.join(root, "android/gradle.properties"), "utf8"),
  )
)
  throw Error(
    "Move signing properties out of public android/gradle.properties before building or committing.",
  );
console.log(
  "Maintained native source is present; public Gradle properties contain no upload signing inputs.",
);

const releaseGradle = fs.readFileSync(
  path.join(root, "android/app/build.gradle"),
  "utf8",
);
if (
  !/minifyEnabled\s+true/.test(releaseGradle) ||
  !/shrinkResources\s+true/.test(releaseGradle)
)
  throw Error(
    "Release optimization must remain enabled so each upload includes its R8 mapping.",
  );
const manifest = fs.readFileSync(
  path.join(root, "android/app/src/main/AndroidManifest.xml"),
  "utf8",
);
if (
  !/<uses-permission\b[^>]*android:name="com\.google\.android\.gms\.permission\.AD_ID"[^>]*\/>/.test(
    manifest,
  )
)
  throw Error(
    "Maintained Android manifest is missing the Advertising ID permission.",
  );
