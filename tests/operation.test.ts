import assert from "node:assert/strict";
import { test } from "node:test";
import { performOperation } from "../src/offline/operation";

test("post-commit refresh failure never reports a failed save or replays it", async () => {
  let writes = 0,
    acknowledgements = 0,
    reads = 0;
  const refresh = async () => {
    reads++;
    if (reads === 1) throw Error("read unavailable");
  };
  const result = await performOperation(
    async () => {
      writes++;
    },
    () => {
      acknowledgements++;
    },
    refresh,
  );
  assert.equal(result.saved, true);
  assert.ok(result.saved && result.refreshError);
  await refresh(); // UI recovery retries only this stage.
  assert.equal(writes, 1);
  assert.equal(acknowledgements, 1);
});

test("failed writes preserve the draft and do not acknowledge or run later stages", async () => {
  let later = 0;
  const result = await performOperation(
    async () => {
      throw Error("transaction rolled back");
    },
    () => {
      later++;
    },
    async () => {
      later++;
    },
    async () => {
      later++;
    },
  );
  assert.equal(result.saved, false);
  assert.equal(later, 0);
});

test("restore cleanup failure preserves commit acknowledgement and still refreshes", async () => {
  const steps: string[] = [];
  const result = await performOperation(
    async () => {
      steps.push("replace");
    },
    () => {
      steps.push("acknowledge");
    },
    async () => {
      steps.push("refresh");
    },
    async () => {
      steps.push("cleanup");
      throw Error("notifications unavailable");
    },
  );
  assert.equal(result.saved, true);
  assert.ok(result.saved && result.followUpError);
  assert.deepEqual(steps, ["replace", "acknowledge", "cleanup", "refresh"]);
});
