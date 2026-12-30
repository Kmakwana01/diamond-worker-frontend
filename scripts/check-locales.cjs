const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const english = JSON.parse(read("src/locales/en.json"));
const packs = Object.fromEntries(["es", "fr"].map((lang) => [lang, {
  ui: JSON.parse(read(`src/locales/${lang}.json`)),
  offline: JSON.parse(read(`src/locales/offline-${lang}.json`)),
}]));
const source = read("src/offline/words.ts");
const table = source.match(/const strings = `([\s\S]*?)`\s*\.trim\(\)/);
if (!table) throw Error("Offline translation table not found");
const keys = table[1].trim().split(/\r?\n/).map((line) => line.split("|")[0]);
const expected = new Set(keys);
if (expected.size !== keys.length) throw Error("Duplicate offline translation keys");
for (const [lang, pack] of Object.entries(packs)) {
  for (const key of keys)
    if (typeof pack.offline[key] !== "string" || !pack.offline[key].trim())
      throw Error(`Missing ${lang} offline translation: ${key}`);
  for (const key of Object.keys(pack.offline))
    if (!expected.has(key)) throw Error(`Unknown ${lang} offline key: ${key}`);
}

const active = [
  "src/offline",
  "src/components/common/AppHeader.tsx",
  "src/components/dashboard",
  "src/components/work/MonthYearPickerModal.tsx",
  "src/config/categoryStatsConfig.ts",
];
function files(target) {
  const absolute = path.join(root, target);
  return fs.statSync(absolute).isDirectory()
    ? fs.readdirSync(absolute).flatMap((name) => files(path.join(target, name)))
    : /\.[jt]sx?$/.test(target) ? [target] : [];
}
const used = new Set();
for (const file of active.flatMap(files)) {
  const content = read(file);
  for (const match of content.matchAll(/["']((?:categories|common|home|payment|profile|reports|work)\.[\w.]+)["']/g))
    used.add(match[1]);
}
const exemptLabels = new Set(["Google Play", "kmakwana8232@gmail.com"]);
for (const file of files("src/offline")) {
  const content = read(file);
  for (const pattern of [/\bt\("([^"]+)"\)/g, /\b(?:label|title)="([^"]+)"/g]) {
    for (const match of content.matchAll(pattern)) {
      const label = match[1];
      if (!expected.has(label) && !exemptLabels.has(label) && !/^Daily Work \d/.test(label) && !label.includes("."))
        throw Error(`Offline label has no translation key: ${label} (${file})`);
    }
  }
}
function lookup(object, key) {
  return key.split(".").reduce((value, part) => value?.[part], object);
}
for (const [lang, pack] of Object.entries(packs)) {
  for (const key of used) {
    if (typeof lookup(english, key) !== "string") continue;
    if (typeof lookup(pack.ui, key) !== "string" || !lookup(pack.ui, key).trim())
      throw Error(`Missing ${lang} active-screen translation: ${key}`);
  }
}
console.log(`Locale coverage passes for ${Object.keys(packs).join(", ")}: ${keys.length} offline labels, ${used.size} referenced UI keys each.`);
