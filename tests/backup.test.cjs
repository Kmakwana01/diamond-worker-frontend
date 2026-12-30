const { test } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const original = Module._load;
const files = new Map();
let captured = "";
let fileClock = 1000;
const stamps = new Map();
const db = {
  withExclusiveTransactionAsync: async (cb) => cb(db),
  runAsync: async () => {},
  getFirstAsync: async () => ({ data: JSON.stringify({ ready: "1" }) }),
  getAllAsync: async (sql) =>
    sql.includes("employers")
      ? [{ id: "personal", name: "", details: "", archived: 0 }]
      : [],
  execAsync: async () => {},
};
const crypt = require("node:crypto");
const mocks = {
  "react-native": { Platform: { OS: "android", Version: 24 } },
  "expo-modules-core": { requireOptionalNativeModule: () => null },
  "expo-file-system/legacy": {
    StorageAccessFramework: {
      requestDirectoryPermissionsAsync: async () => ({ granted: true }),
      createFileAsync: async () => "backup",
    },
    documentDirectory: "mem://docs/",
    cacheDirectory: "mem://cache/",
    writeAsStringAsync: async (uri, v) => {
      captured = v;
      files.set(uri, v);
      stamps.set(uri, ++fileClock);
    },
    readAsStringAsync: async (uri) => {
      if (!files.has(uri)) throw Error("Missing file");
      return files.get(uri);
    },
    getInfoAsync: async (uri) =>
      files.has(uri)
        ? {
            exists: true,
            size: Buffer.byteLength(files.get(uri)),
            modificationTime: stamps.get(uri) || 0,
          }
        : { exists: false },
    readDirectoryAsync: async (dir) =>
      [...files.keys()]
        .filter((uri) => uri.startsWith(dir))
        .map((uri) => uri.slice(dir.length)),
    deleteAsync: async (uri) => {
      files.delete(uri);
    },
  },
  "expo-crypto": {
    getRandomBytesAsync: async (n) => crypt.randomBytes(n),
    randomUUID: crypt.randomUUID,
  },
  "expo-sharing": {},
  "expo-document-picker": {},
  "expo-sqlite": {
    openDatabaseAsync: async () => ({
      ...db,
      getFirstAsync: async (sql, ...args) =>
        sql.includes("user_version")
          ? { user_version: 1 }
          : db.getFirstAsync(sql, ...args),
    }),
  },
  "@react-native-async-storage/async-storage": {},
};
Module._load = function (request, ...args) {
  if (request in mocks) return mocks[request];
  return original.call(this, request, ...args);
};
const {
  validate,
  decode,
  backup,
  legacy,
  replace,
  recovery,
  pick,
  finishRecoveryCleanup,
} = require("../src/offline/backup.ts");
Module._load = original;
const settings = {
  currency: "INR",
  lang: "en",
  method: "Piece",
  employer: "personal",
};
const companies = [{ id: "personal", name: "", details: "", archived: 0 }];
const entries = legacy(
  {
    format: "daily-work-legacy-1",
    currency: "INR",
    records: [{ id: "a", date: "2026-01-02", kind: "Work", amount: "120.50" }],
  },
  "personal",
);
const snapshot = {
  format: "daily-work-1",
  settings,
  companies,
  entries,
  templates: [],
};
test("legacy entries preserve amounts and stable IDs", () => {
  assert.equal(validate(snapshot).entries[0].value, 12050);
  assert.equal(entries[0].id, "legacy-Work-a");
});
test("three-decimal currency backups retain their recorded minor units", () => {
  const entry = {
    ...entries[0],
    data: JSON.stringify({ method: "Fixed", rate: "12.345", currency: "KWD" }),
    value: 12345,
  };
  const exportData = { ...snapshot, settings: { ...settings, currency: "KWD" }, entries: [entry] };
  assert.equal(validate(exportData).entries[0].value, 12345);
  assert.throws(() => validate({ ...exportData, entries: [{ ...entry, value: 1234 }] }));
});
test("reject mismatched totals, missing employers, duplicate IDs and future formats", () => {
  for (const patch of [
    { entries: [{ ...entries[0], value: 9 }] },
    { companies: [] },
    { entries: [...entries, ...entries] },
    { format: "future" },
  ])
    assert.throws(() => validate({ ...snapshot, ...patch }));
});
test("encrypted backup roundtrip and incorrect password", async () => {
  db.getFirstAsync = async () => ({ data: JSON.stringify(settings) });
  mocks["expo-sqlite"].openDatabaseAsync = async () => ({
    ...db,
    getFirstAsync: async (sql, ...args) =>
      sql.includes("user_version")
        ? { user_version: 1 }
        : db.getFirstAsync(sql, ...args),
  });
  await backup("diary-test-only");
  const out = JSON.parse(captured);
  assert.equal((await decode(out, "diary-test-only")).settings.currency, "INR");
  await assert.rejects(() => decode(out, "incorrect-password"));
});

test("repeated replacements retain two verified recovery copies and skip a corrupt latest", async () => {
  files.clear();
  for (let i = 0; i < 5; i++) await replace(snapshot);
  const names = [...files.keys()].filter((n) =>
    n.startsWith("mem://docs/before-"),
  );
  assert.equal(names.length, 2);
  const newest = names.sort((a, b) => stamps.get(b) - stamps.get(a))[0];
  files.set(newest, "broken");
  assert.equal((await recovery()).format, "daily-work-1");
});
test("oversized imports are rejected before reading and their staged cache copy is removed", async () => {
  const uri = "mem://cache/oversized.json";
  files.set(uri, "{}");
  mocks["expo-document-picker"].getDocumentAsync = async () => ({
    canceled: false,
    assets: [{ uri, size: 64000000 }],
  });
  await assert.rejects(pick(), /64 MB/);
  assert.equal(files.has(uri), false);
});
test("missing size metadata is checked through filesystem info", async () => {
  const uri = "mem://cache/valid.json";
  files.set(uri, JSON.stringify(snapshot));
  mocks["expo-document-picker"].getDocumentAsync = async () => ({
    canceled: false,
    assets: [{ uri }],
  });
  assert.equal((await pick()).format, "daily-work-1");
  assert.equal(files.has(uri), false);
});

test("cleared-diary cleanup is separate from the replacement and can retry safely", async () => {
  files.clear();
  const oldRead = db.getFirstAsync;
  const fs = mocks["expo-file-system/legacy"];
  const oldDelete = fs.deleteAsync;
  db.getFirstAsync = async () => ({
    data: JSON.stringify({ ...settings, recoveryCleanupPending: "1" }),
  });
  files.set("mem://docs/before-old-1.json", JSON.stringify(snapshot));
  fs.deleteAsync = async () => {
    throw Error("storage unavailable");
  };
  try {
    await assert.rejects(finishRecoveryCleanup(), /storage unavailable/);
    assert.equal(files.has("mem://docs/before-old-1.json"), true);
    fs.deleteAsync = oldDelete;
    await finishRecoveryCleanup();
    assert.equal(files.has("mem://docs/before-old-1.json"), false);
  } finally {
    db.getFirstAsync = oldRead;
    fs.deleteAsync = oldDelete;
  }
});
test("temporary export retention keeps recent receiver files and external backups", async () => {
  const { cleanupTemporaryExports } = require("../src/offline/backup.ts");
  files.clear();
  const old = "mem://cache/DailyWork-1.json",
    recent = "mem://cache/DailyWork-2.pdf",
    external = "external://DailyWork-3.json";
  for (const file of [old, recent, external]) files.set(file, "synthetic");
  stamps.set(old, 1);
  stamps.set(recent, Date.now() / 1000);
  await cleanupTemporaryExports();
  assert.equal(files.has(old), false);
  assert.equal(files.has(recent), true);
  assert.equal(files.has(external), true);
});

test("a failed safety-copy write preserves existing recovery files and prevents replacement", async () => {
  files.clear();
  const uri = "mem://docs/before-good-1.json";
  files.set(uri, JSON.stringify(snapshot));
  const fs = mocks["expo-file-system/legacy"];
  const old = fs.writeAsStringAsync;
  fs.writeAsStringAsync = async () => {
    throw Error("disk full");
  };
  try {
    await assert.rejects(replace(snapshot), /disk full/);
    assert.equal(files.get(uri), JSON.stringify(snapshot));
    assert.equal((await recovery()).format, "daily-work-1");
  } finally {
    fs.writeAsStringAsync = old;
  }
});
