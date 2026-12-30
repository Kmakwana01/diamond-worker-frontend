const { test } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const original = Module._load;
let rows = new Map(),
  templates = 0,
  settings = 0,
  failInsert = false;
const db = {
  execAsync: async () => {},
  getAllAsync: async (sql, employer) =>
    sql.startsWith("SELECT id,data FROM entries WHERE employer=")
      ? [...rows.values()].filter(
          (row) =>
            row.employer === employer &&
            row.kind === "Payment" &&
            JSON.parse(row.data).type === "Settlement",
        )
      : [],
  getFirstAsync: async (sql, id) =>
    sql.includes("user_version")
      ? { user_version: 1 }
      : sql.startsWith("SELECT * FROM entries WHERE id=")
        ? rows.get(id)
        : null,
  withExclusiveTransactionAsync: async (fn) => {
    const before = new Map(rows),
      oldTemplates = templates,
      oldSettings = settings;
    try {
      await fn(db);
    } catch (error) {
      rows = before;
      templates = oldTemplates;
      settings = oldSettings;
      throw error;
    }
  },
  runAsync: async (sql, ...args) => {
    if (sql.startsWith("DELETE FROM entries")) {
      const entry = rows.get(args[0]);
      if (!entry || entry.modified !== args[1]) return { changes: 0 };
      rows.delete(entry.id);
      return { changes: 1 };
    }
    if (sql.startsWith("INSERT INTO entries")) {
      if (failInsert) throw Error("write failed");
      if (rows.has(args[0])) throw Error("UNIQUE");
      const keys = [
        "id",
        "employer",
        "date",
        "kind",
        "title",
        "data",
        "value",
        "created",
        "modified",
      ];
      rows.set(
        args[0],
        Object.fromEntries(keys.map((key, i) => [key, args[i]])),
      );
    } else if (sql.includes("INSERT INTO templates")) templates++;
    else if (sql.includes("INSERT OR REPLACE INTO settings")) settings++;
    return { changes: 1 };
  },
};
const mocks = {
  "expo-sqlite": { openDatabaseAsync: async () => db },
  "@react-native-async-storage/async-storage": {},
  "expo-crypto": { randomUUID: require("node:crypto").randomUUID },
};
Module._load = function (request, ...args) {
  return request in mocks
    ? mocks[request]
    : original.call(this, request, ...args);
};
const { save, make, workCount } = require("../src/offline/ledger.ts");
Module._load = original;
function reset() {
  rows.clear();
  templates = 0;
  settings = 0;
  failInsert = false;
}

test("replaying an already committed work draft does not duplicate records or templates", async () => {
  reset();
  const entry = make("Work", "personal", "2026-12-01", "Synthetic", {
    method: "Fixed",
    rate: "10",
  });
  await save([entry], undefined, true, { currency: "INR" });
  await save([{ ...entry, modified: entry.modified + 1 }], undefined, true, {
    currency: "INR",
  });
  assert.equal(rows.size, 1);
  assert.equal(templates, 1);
  assert.equal(settings, 1);
});
test("a changed payload with an existing new-draft ID cannot overwrite a saved payment", async () => {
  reset();
  const entry = make("Payment", "personal", "2026-12-01", "", {
    amount: "10",
    type: "Partial",
    channel: "Cash",
  });
  await save([entry]);
  await assert.rejects(save([{ ...entry, value: 2000 }]), /UNIQUE/);
  assert.equal(rows.get(entry.id).value, 1000);
});
test("failed edits roll back and a committed edit can be replayed safely", async () => {
  reset();
  const old = make("Payment", "personal", "2026-12-01", "", {
    amount: "10",
    type: "Partial",
    channel: "Cash",
  });
  await save([old]);
  const edit = {
    ...old,
    data: JSON.stringify({ amount: "20", type: "Partial", channel: "Cash" }),
    value: 2000,
    modified: old.modified + 1,
  };
  failInsert = true;
  await assert.rejects(save([edit], old), /write failed/);
  assert.equal(rows.get(old.id).value, 1000);
  failInsert = false;
  await save([edit], old);
  await save([edit], old);
  assert.equal(rows.size, 1);
  assert.equal(rows.get(old.id).value, 2000);
});

test("report counts respect selected type while Home can explicitly request Work", async () => {
  reset();
  const originalRead = db.getFirstAsync;
  db.getFirstAsync = async (sql, ...args) => {
    if (sql.startsWith("SELECT count(*)")) {
      assert.ok(sql.includes("kind=?"));
      return { count: args.flat()[0] === "Expense" ? 1 : 2, value: 0 };
    }
    return originalRead(sql, ...args);
  };
  try {
    assert.equal((await workCount({ kind: "Expense" })).count, 1);
    assert.equal((await workCount({ kind: "Work" })).count, 2);
  } finally {
    db.getFirstAsync = originalRead;
  }
});

test("an old month label and a report range cannot create duplicate settlement payments", async () => {
  reset();
  const old = make("Payment", "personal", "2026-12-31", "", {
    amount: "10",
    type: "Settlement",
    channel: "Cash",
    period: "2026-12",
  });
  await save([old]);
  const equivalent = make("Payment", "personal", "2026-12-31", "", {
    amount: "20",
    type: "Settlement",
    channel: "Cash",
    period: "2026-12-01 – 2026-12-31",
    periodStart: "2026-12-01",
    periodEnd: "2026-12-31",
  });
  await assert.rejects(save([equivalent]), /Duplicate/);
  assert.equal(rows.size, 1);
  assert.equal(rows.get(old.id).value, 1000);
  const different = make("Payment", "personal", "2026-12-15", "", {
    amount: "5",
    type: "Settlement",
    channel: "Cash",
    period: "2026-12-01 – 2026-12-15",
    periodStart: "2026-12-01",
    periodEnd: "2026-12-15",
  });
  await save([different]);
  assert.equal(rows.size, 2);
});

test("an older unknown settlement label remains editable without rewriting its identity", async () => {
  reset();
  const old = make("Payment", "personal", "2026-02-28", "", {
    amount: "10",
    type: "Settlement",
    channel: "Cash",
    period: "February",
  });
  rows.set(old.id, old); // existing data written by a historical release
  const edit = make(
    "Payment",
    "personal",
    "2026-02-28",
    "",
    {
      amount: "12",
      type: "Settlement",
      channel: "Cash",
      period: "February",
    },
    old,
  );
  await save([edit], old);
  assert.equal(rows.size, 1);
  assert.equal(rows.get(old.id).value, 1200);
  assert.equal(JSON.parse(rows.get(old.id).data).period, "February");
});
