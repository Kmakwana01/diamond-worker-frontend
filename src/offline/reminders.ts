import * as N from "expo-notifications";
import { Fields } from "./money";
import { prefs, setPrefs } from "./ledger";
const weekdays = [0, 1, 2, 3, 4, 5, 6];
export const reminders = ["Work", "Attendance", "Salary", "Payment", "Backup"];
export function validateReminderSettings(f: Fields) {
  const active = reminders.filter((x) => f["notify" + x] === "1");
  if (!active.length) return;
  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time) ||
    !/^([1-9]|1\d|2[0-8])$/.test(f.payday) ||
    !/^[0-6]$/.test(f.off)
  )
    throw Error("Check values");
  if (
    active.some((k) => k === "Work" || k === "Attendance") &&
    weekdays.every((i) => f["skip" + i] === "1")
  )
    throw Error("Check values");
}
async function schedule(
  f: Fields,
  t: (k: string) => string,
  askPermission: boolean,
) {
  validateReminderSettings(f);
  const types = N.SchedulableTriggerInputTypes;
  const active = reminders.filter((x) => f["notify" + x] === "1");
  if (!active.length) {
    await N.cancelAllScheduledNotificationsAsync();
    return;
  }
  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time) ||
    !/^([1-9]|1\d|2[0-8])$/.test(f.payday)
  )
    throw Error("Check values");
  if (!/^[0-6]$/.test(f.off)) throw Error("Check values");
  const [hour, minute] = f.time.split(":").map(Number);
  await N.setNotificationChannelAsync("diary", {
    name: "Daily Work",
    importance: N.AndroidImportance.DEFAULT,
  });
  if (
    !(
      askPermission
        ? await N.requestPermissionsAsync()
        : await N.getPermissionsAsync()
    ).granted
  )
    throw Error("Reminders");
  await N.cancelAllScheduledNotificationsAsync();
  const added: string[] = [];
  try {
    for (const key of active) {
      const monthly = key === "Salary" || key === "Payment";
      const days = monthly
        ? [0]
        : key === "Backup"
          ? [Number(f.off)]
          : weekdays.filter((i) => f["skip" + i] !== "1");
      if (!days.length) throw Error("Check values");
      for (const d of days) {
        const base = { hour, minute, channelId: "diary" };
        added.push(
          await N.scheduleNotificationAsync({
            content: { title: "Daily Work", body: t(key) },
            trigger: monthly
              ? { ...base, type: types.MONTHLY, day: Number(f.payday) }
              : { ...base, type: types.WEEKLY, weekday: d + 1 },
          }),
        );
      }
    }
  } catch (e) {
    await Promise.all(added.map((i) => N.cancelScheduledNotificationAsync(i)));
    throw e;
  }
}

let queue = Promise.resolve();
export function reconcileReminders(
  t: (key: string) => string,
  askPermission = false,
) {
  const operation = queue
    .catch(() => {})
    .then(async () => {
      const intended = await prefs();
      if (intended.remindersPending !== "1") {
        if (!reminders.some((k) => intended["notify" + k] === "1")) return;
        if ((await N.getPermissionsAsync()).granted) return;
        const latest = await prefs();
        await setPrefs({ ...latest, remindersPending: "1" });
        throw Error("Reminders");
      }
      await schedule(intended, t, askPermission);
      const latest = await prefs();
      // A newer save remains pending and must receive its own reconciliation.
      if (latest.reminderRevision === intended.reminderRevision)
        await setPrefs({ ...latest, remindersPending: "" });
    });
  queue = operation;
  return operation;
}
