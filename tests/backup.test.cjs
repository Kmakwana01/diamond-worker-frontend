const { test } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const original = Module._load;
const files = new Map();
let captured = "";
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
  "expo-modules-core": { requireOptionalNativeModule: () => null },
  "expo-file-system/legacy": {
    StorageAccessFramework: {
      requestDirectoryPermissionsAsync: async () => ({ granted: true }),
      createFileAsync: async () => "backup",
    },
    writeAsStringAsync: async (_, v) => (captured = v),
    readAsStringAsync: async () => captured,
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
      getFirstAsync: async () => ({ user_version: 1 }),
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
    getFirstAsync: async () => ({ user_version: 1 }),
  });
  await backup("diary-test-only");
  const out = JSON.parse(captured);
  assert.equal((await decode(out, "diary-test-only")).settings.currency, "INR");
  await assert.rejects(() => decode(out, "incorrect-password"));
});
