const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const mode = process.argv[2];
if (!["apk", "aab", "both"].includes(mode))
  throw Error("Choose apk, aab or both.");
function run(command, args, cwd = root) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, NODE_ENV: "production" },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
process.chdir(root);
run(process.execPath, ["scripts/check-native.cjs"]);
run(process.execPath, ["scripts/check-ads.cjs"]);
run(process.execPath, ["scripts/native.cjs"]);
const args = [];
// Optional public-dependency mirror/cache for offline CI. Not a mandatory
// machine-specific path and never used as a signing credential source.
if (process.env.DAILYWORK_MAVEN_CACHE) {
  if (!fs.existsSync(process.env.DAILYWORK_MAVEN_CACHE))
    throw Error("The optional Maven cache directory does not exist.");
  args.push("-I", "gradle/dependency-cache.gradle");
}
if (mode !== "aab") args.push(":app:assembleRelease");
if (mode !== "apk") args.push(":app:verifyReleaseBundle");
args.push("--max-workers=2", "--console=plain");
if (process.env.DAILYWORK_GRADLE_OFFLINE === "1") args.push("--offline");
if (process.platform === "win32")
  run(
    "cmd.exe",
    ["/d", "/s", "/c", "gradlew.bat", ...args],
    path.join(root, "android"),
  );
else run("sh", ["./gradlew", ...args], path.join(root, "android"));
