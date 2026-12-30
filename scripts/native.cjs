// Idempotent synchronization for the maintained Android source tree.
// Do not regenerate it with expo prebuild --clean.
require("./check-native.cjs");
const fs = require("fs");
const app = require("../app.json");
const version = app.expo.version;
const versionCode = app.expo.android.versionCode;
function update(path, fn) {
  const p = "android/" + path;
  fs.writeFileSync(p, fn(fs.readFileSync(p, "utf8")));
}
update("app/build.gradle", (s) =>
  s
    .replace(/^apply plugin: 'com.google.gms.google-services'.*$/m, "")
    .replace(/versionCode \d+/, `versionCode ${versionCode}`)
    .replace(/versionName ".*?"/, `versionName "${version}"`),
);
update("app/build.gradle", (s) => {
  const marker = "// DailyWork ad configuration inputs";
  const block = `${marker}\ntasks.matching { it.name.startsWith('createBundle') && it.name.endsWith('JsAndAssets') }.configureEach {\n    inputs.file(file('../../src/ads/config.json'))\n}\n`;
  return s.includes(marker) ? s : s + "\n" + block;
});
update("app/src/main/res/values/strings.xml", (s) =>
  s.replace(">Diamond Work<", ">Daily Work<"),
);
update("app/src/main/AndroidManifest.xml", (s) =>
  s
    .replace(
      /^.*uses-permission.*(?:READ_|WRITE_|RECORD_AUDIO|SYSTEM_ALERT_WINDOW|AD_ID|ACCESS_NETWORK_STATE).*$/gm,
      "",
    )
    .replace(/ *<!-- AdMob[\s\S]*?tools:replace="android:value"\/>/, "")
    .replace('android:allowBackup="true"', 'android:allowBackup="false"')
    .replace(' android:requestLegacyExternalStorage="true"', "")
    .replace(
      /(<manifest [^>]+>)/,
      '$1\n  <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" tools:node="remove"/>\n  <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" tools:node="remove"/>\n  <uses-permission android:name="com.google.android.gms.permission.AD_ID"/>\n  <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>',
    )
    .replace(/\n\s*\n/g, "\n"),
);
update("app/src/main/java/com/kmsoftx/dailywork/MainApplication.kt", (s) =>
  s.replace(".expo/.virtual-metro-entry", "index"),
);
update("app/proguard-rules.pro", (s) => {
  const rules = [
    "-keep class com.google.android.gms.internal.consent_sdk.** { *; }",
    "-keep @interface expo.modules.kotlin.records.** { *; }",
  ];
  return rules.reduce(
    (text, rule) => (text.includes(rule) ? text : text + "\n" + rule + "\n"),
    s,
  );
});
