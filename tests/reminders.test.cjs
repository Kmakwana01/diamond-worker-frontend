const assert = require("node:assert/strict");
const { test } = require("node:test");
const Module = require("node:module");
const original = Module._load;
let desired, scheduled, failAt, permission, prompts, cancelFails;
let persistFails = false;
function reset() {
  desired = {
    time: "19:00",
    payday: "1",
    off: "0",
    notifyWork: "1",
    remindersPending: "1",
    reminderRevision: "one",
  };
  scheduled = [];
  failAt = -1;
  permission = true;
  prompts = 0;
  cancelFails = false;
}
const api = {
  SchedulableTriggerInputTypes: { WEEKLY: "weekly", MONTHLY: "monthly" },
  AndroidImportance: { DEFAULT: 3 },
  setNotificationChannelAsync: async () => {},
  getPermissionsAsync: async () => ({ granted: permission }),
  requestPermissionsAsync: async () => {
    prompts++;
    return { granted: permission };
  },
  cancelAllScheduledNotificationsAsync: async () => {
    if (cancelFails) throw Error("cancel failed");
    scheduled = [];
  },
  cancelScheduledNotificationAsync: async (id) => {
    scheduled = scheduled.filter((x) => x.id !== id);
  },
  scheduleNotificationAsync: async (request) => {
    if (scheduled.length === failAt) throw Error("schedule failed");
    const id = String(scheduled.length);
    scheduled.push({ id, request });
    return id;
  },
};
const mocks = {
  "expo-notifications": api,
  "./ledger": {
    prefs: async () => ({ ...desired }),
    setPrefs: async (p) => {
      if (persistFails) throw Error("preferences unavailable");
      desired = p;
    },
  },
};
Module._load = function (request, ...args) {
  return request in mocks
    ? mocks[request]
    : original.call(this, request, ...args);
};
const {
  reconcileReminders,
  validateReminderSettings,
} = require("../src/offline/reminders.ts");
Module._load = original;
test("partial scheduling stays durably pending and retry cannot accumulate duplicates", async () => {
  reset();
  failAt = 2;
  await assert.rejects(
    reconcileReminders((x) => x),
    /schedule failed/,
  );
  assert.equal(desired.remindersPending, "1");
  failAt = -1;
  await reconcileReminders((x) => x);
  assert.equal(scheduled.length, 7);
  assert.equal(desired.remindersPending, "");
  await reconcileReminders((x) => x);
  assert.equal(scheduled.length, 7);
});
test("denial on startup never prompts and explicit save can request permission", async () => {
  reset();
  permission = false;
  await assert.rejects(
    reconcileReminders((x) => x),
    /Reminders/,
  );
  assert.equal(prompts, 0);
  assert.equal(desired.remindersPending, "1");
  permission = true;
  await reconcileReminders((x) => x, true);
  assert.equal(prompts, 1);
  assert.equal(scheduled.length, 7);
});
test("disable and cancellation failures are reconciled without losing intent", async () => {
  reset();
  desired.notifyWork = "";
  scheduled = [{ id: "old" }];
  cancelFails = true;
  await assert.rejects(
    reconcileReminders((x) => x),
    /cancel failed/,
  );
  assert.equal(desired.remindersPending, "1");
  cancelFails = false;
  await reconcileReminders((x) => x);
  assert.equal(scheduled.length, 0);
  assert.equal(desired.remindersPending, "");
});
test("invalid days/time are rejected before native cancellation", () => {
  reset();
  for (let i = 0; i < 7; i++) desired["skip" + i] = "1";
  assert.throws(() => validateReminderSettings(desired), /Check values/);
  assert.throws(
    () => validateReminderSettings({ ...desired, time: "25:00" }),
    /Check values/,
  );
});

test("failed applied-marker persistence leaves durable intent and retry converges", async () => {
  reset();
  persistFails = true;
  try {
    await assert.rejects(
      reconcileReminders((x) => x),
      /preferences unavailable/,
    );
    assert.equal(desired.remindersPending, "1");
    persistFails = false;
    await reconcileReminders((x) => x);
    assert.equal(scheduled.length, 7);
    assert.equal(desired.remindersPending, "");
  } finally {
    persistFails = false;
  }
});

test("permission revoked after setup marks pending without prompting and recovers after grant", async () => {
  reset();
  await reconcileReminders((x) => x);
  assert.equal(desired.remindersPending, "");
  permission = false;
  await assert.rejects(
    reconcileReminders((x) => x),
    /Reminders/,
  );
  assert.equal(desired.remindersPending, "1");
  assert.equal(prompts, 0);
  permission = true;
  await reconcileReminders((x) => x);
  assert.equal(desired.remindersPending, "");
  assert.equal(scheduled.length, 7);
});

test("weekly backup and monthly salary/payment preserve selected time and day", async () => {
  reset();
  Object.assign(desired, {
    notifyWork: "",
    notifyBackup: "1",
    notifySalary: "1",
    notifyPayment: "1",
    off: "6",
    payday: "28",
    time: "23:59",
  });
  await reconcileReminders((x) => x);
  assert.equal(scheduled.length, 3);
  assert.deepEqual(
    scheduled.map((x) => x.request.trigger),
    [
      { hour: 23, minute: 59, channelId: "diary", type: "monthly", day: 28 },
      { hour: 23, minute: 59, channelId: "diary", type: "monthly", day: 28 },
      { hour: 23, minute: 59, channelId: "diary", type: "weekly", weekday: 7 },
    ],
  );
});

test("a newer intended revision cannot be acknowledged by an older scheduling operation", async () => {
  reset();
  const old = api.scheduleNotificationAsync;
  let changed = false;
  api.scheduleNotificationAsync = async (request) => {
    if (!changed) {
      changed = true;
      desired = { ...desired, reminderRevision: "two", time: "20:00" };
    }
    return old(request);
  };
  try {
    await reconcileReminders((x) => x);
    assert.equal(desired.remindersPending, "1");
    await reconcileReminders((x) => x);
    assert.equal(desired.remindersPending, "");
    assert.equal(scheduled.length, 7);
    assert.ok(scheduled.every((x) => x.request.trigger.hour === 20));
  } finally {
    api.scheduleNotificationAsync = old;
  }
});
