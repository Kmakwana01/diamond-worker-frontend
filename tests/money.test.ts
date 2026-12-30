import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  calculate,
  duration,
  summary,
  zero,
  Fields,
  asCash,
  fromCash,
} from "../src/offline/money";
import { currencyDigits, firstRunLocale, normalizeDecimalInput, preferredLanguage } from "../src/offline/locale";
const date = "2024-02-29";
const work = (f: Fields) => calculate("Work", date, f);
const samples: [Fields, number][] = [
  [{ method: "Piece", qty: "150", rate: "5.50" }, 82500],
  [{ method: "Hour", minutes: "480", rate: "100" }, 80000],
  [
    {
      method: "Hour",
      start: "22:00",
      end: "06:30",
      rest: "30",
      rate: "100",
      ot: "30",
      otRate: "120",
    },
    86000,
  ],
  [{ method: "Unit", qty: "100", rate: "8" }, 80000],
  [{ method: "Unit", qty: "0.25", rate: "0.02" }, 1],
  [{ method: "Unit", qty: "0.1", rate: "0.10" }, 1],
  [{ method: "Day", qty: "0.5", rate: "800" }, 40000],
  [{ method: "Job", qty: "2", rate: "500" }, 100000],
  [{ method: "Fixed", rate: "15.005" }, 1501],
  [
    { method: "Salary", basis: "Calendar days", unpaid: "1", rate: "29000" },
    2800000,
  ],
  [
    {
      method: "Salary",
      basis: "Scheduled days",
      unpaid: "2",
      off: "0",
      rate: "25000",
    },
    2300000,
  ],
  [
    {
      method: "Salary",
      basis: "Fixed",
      rate: "25000",
      ot: "120",
      otRate: "1000",
    },
    2700000,
  ],
];
for (const [fields, expected] of samples)
  test(JSON.stringify(fields), () => assert.equal(work(fields), expected));
test("26 daily entries", () =>
  assert.equal(26 * work({ method: "Day", qty: "1", rate: "800" }), 2080000));
test("attendance accrues only if opted in", () => {
  assert.equal(calculate("Attendance", date, { status: "Present" }), 0);
  assert.equal(
    calculate("Attendance", date, { status: "Half", rate: "800", wage: "1" }),
    40000,
  );
});
test("carry, bonus, expense and settlement", () => {
  const month = {
    ...zero,
    opening: 200000,
    work: 2450000,
    bonus: 100000,
    deduction: 50000,
    paid: 700000,
    cost: 150000,
  };
  assert.equal(summary(month).balance, 2000000);
  assert.equal(summary(month).net, 2350000);
  assert.equal(summary({ ...month, paid: 2700000 }).balance, 0);
  assert.equal(summary({ ...month, paid: 2700001 }).balance, -1);
});
test("invalid dates, precision, negatives and broken shifts", () => {
  assert.throws(() => duration("25:00", "06:00", ""));
  assert.throws(() => calculate("Opening", "2023-02-29", { amount: "1" }));
  for (const rate of ["-1", "Infinity", "NaN", "0.0000001", "", "1e9"])
    assert.throws(() => work({ method: "Fixed", rate }));
  assert.throws(() => work({ method: "Piece", qty: ".5", rate: "50" }));
});
test("new diaries suggest phone currency and supported language", () => {
  assert.deepEqual(firstRunLocale({ languageTag: "gu-IN", currencyCode: "INR" }), { lang: "gu", currency: "INR" });
  assert.deepEqual(firstRunLocale({ languageTag: "fr-CA", currencyCode: "CAD" }), { lang: "fr", currency: "CAD" });
  assert.deepEqual(firstRunLocale({ languageTag: "ja-JP", currencyCode: "JPY" }), { lang: "en", currency: "JPY" });
  assert.deepEqual(firstRunLocale({ languageTag: "en-US" }), { lang: "en", currency: "USD" });
  assert.deepEqual(firstRunLocale([
    { languageTag: "fr-CA", currencyCode: "CAD" },
    { languageTag: "hi-IN", currencyCode: "INR" },
  ]), { lang: "fr", currency: "CAD" });
  assert.equal(preferredLanguage([{ languageTag: "es-MX" }]), "es");
  assert.equal(normalizeDecimalInput("12,50", ","), "12.50");
});
test("currency minor units follow ISO precision without converting values", () => {
  assert.equal(currencyDigits("INR"), 2);
  assert.equal(currencyDigits("JPY"), 0);
  assert.equal(currencyDigits("KWD"), 3);
  assert.equal(currencyDigits("AAA"), null);
  assert.equal(asCash("12.34", "INR"), 1234);
  assert.equal(asCash("12", "JPY"), 12);
  assert.equal(asCash("12.345", "KWD"), 12345);
  assert.equal(fromCash(12345, "KWD"), "12.345");
  assert.throws(() => asCash("12.3", "JPY"));
  assert.equal(work({ method: "Fixed", rate: "1.2345", currency: "KWD" }), 1235);
  assert.equal(calculate("Opening", date, { amount: "50.125", currency: "KWD", sign: "Outstanding" }), 50125);
});
