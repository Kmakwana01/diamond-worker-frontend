import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BACKUP_BYTE_LIMIT,
  checkBackupSize,
  utf8Size,
  recoveryOrder,
} from "../src/offline/file-policy";
import { QueryGeneration, canRecoverBanner } from "../src/offline/lifecycle";

test("backup boundary is strict, byte based and rejects unverifiable metadata", () => {
  checkBackupSize(BACKUP_BYTE_LIMIT - 1);
  for (const size of [
    BACKUP_BYTE_LIMIT,
    BACKUP_BYTE_LIMIT + 1,
    NaN,
    Infinity,
    -1,
  ])
    assert.throws(() => checkBackupSize(size));
  for (const text of ["plain", "ગુજરાતી हिन्दी", "😀", "\ud800"])
    assert.equal(utf8Size(text), Buffer.byteLength(text));
});
test("recovery ordering is deterministic even when filesystem timestamps tie", () => {
  assert.deepEqual(
    recoveryOrder([
      { name: "before-1", stamp: 1 },
      { name: "before-2", stamp: 1 },
      { name: "before-3", stamp: 2 },
    ]).map((x) => x.name),
    ["before-3", "before-2", "before-1"],
  );
});
test("pagination discards delayed A requests even after switching A-B-A or unmounting", async () => {
  const gate = new QueryGeneration();
  const first = gate.select("A");
  gate.select("B");
  const latest = gate.select("A");
  assert.equal(gate.current(first), false);
  assert.equal(gate.current(latest), true);
  gate.invalidate(first);
  assert.equal(gate.current(latest), true);
  gate.invalidate(latest);
  assert.equal(gate.current(latest), false);
});
test("banner recovery needs a real return, exhausted retries and a full cooldown", () => {
  assert.equal(canRecoverBanner(true, true, 2, 1000, 61000), true);
  for (const args of [
    [false, true, 2, 1000, 61000],
    [true, true, 2, 1000, 60999],
    [true, false, 2, 1000, 61000],
    [true, true, 1, 1000, 61000],
  ] as const)
    assert.equal(canRecoverBanner(...args), false);
});

test("settlement boundaries normalize legacy monthly and report labels without altering old data", async () => {
  const { settlementBounds } = await import("../src/offline/settlement");
  assert.deepEqual(settlementBounds({ period: "2028-02" }), {
    periodStart: "2028-02-01",
    periodEnd: "2028-02-29",
  });
  assert.deepEqual(settlementBounds({ period: "2028-02-01 – 2028-02-29" }), {
    periodStart: "2028-02-01",
    periodEnd: "2028-02-29",
  });
  assert.equal(
    settlementBounds({ period: "2028-02-30 – 2028-02-31" }),
    undefined,
  );
});
