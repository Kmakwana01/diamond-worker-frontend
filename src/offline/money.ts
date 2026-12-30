import Decimal from "decimal.js";
import { currencyDigits, currencyScale } from "./locale";
import {
  format,
  parseISO,
  getDaysInMonth,
  startOfMonth,
  addDays,
  isValid,
} from "date-fns";
const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
export const dayKey = (d = new Date()) => format(d, "yyyy-MM-dd");
export const dateOK = (s: string) =>
  typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && isValid(parseISO(s));
export const jobs = [
  "Diamond",
  "Textile",
  "Factory",
  "Construction",
  "Mason",
  "Labourer",
  "Carpenter",
  "Plumber",
  "Electrician",
  "Painter",
  "Driver",
  "Tailor",
  "Mechanic",
  "Agriculture",
  "Delivery",
  "Shop",
  "Employee",
  "Freelancer",
  "Other",
  "Custom",
];
export const methods = [
  "Piece",
  "Day",
  "Hour",
  "Job",
  "Unit",
  "Salary",
  "Fixed",
];
export const suggested = (job: string) =>
  methods[
    [0, 4, 0, 1, 1, 1, 3, 3, 3, 4, 4, 0, 3, 1, 4, 5, 5, 2, 6, 6][
      jobs.indexOf(job)
    ]
  ] || "Fixed";
export const kinds = [
  "Work",
  "Payment",
  "Attendance",
  "Expense",
  "Bonus",
  "Deduction",
  "Opening",
];
export const statuses = [
  "Present",
  "Half",
  "Absent",
  "Paid leave",
  "Unpaid leave",
  "Holiday",
  "Weekly off",
];
export const payments = ["Advance", "Partial", "Salary", "Settlement", "Other"];
export const channels = ["Cash", "Bank", "Card", "Mobile money", "UPI", "Cheque", "Other"];
export const bases = ["Fixed", "Calendar days", "Scheduled days"];
export type Fields = Record<string, string>;
function check(ok: boolean) {
  if (!ok) throw Error("Check values");
}
function num(s: string, places = 2) {
  check(
    typeof s === "string" &&
      new RegExp(
        "^\\d{1,11}" + (places ? "(?:\\.\\d{1," + places + "})?" : "") + "$",
      ).test(s),
  );
  return new D(s);
}
function minor(n: Decimal, currency = "INR") {
  const x = n.mul(currencyScale(currency)).toDecimalPlaces(0).toNumber();
  check(Number.isSafeInteger(x) && Math.abs(x) <= 1e12);
  return x;
}
export const asCash = (s: string, currency = "INR") => {
  const digits = currencyDigits(currency);
  check(digits !== null);
  return minor(num(s, digits!), currency);
};
export const fromCash = (n: number, currency = "INR") => {
  const digits = currencyDigits(currency);
  check(digits !== null);
  return new D(n).div(currencyScale(currency)).toFixed(digits!);
};
export function duration(start: string, end: string, rest: string) {
  const minutes = (s: string) => {
    check(/^([01]\d|2[0-3]):[0-5]\d$/.test(s));
    return Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  };
  const m =
    ((minutes(end) - minutes(start) + 1440) % 1440) -
    num(rest || "0").toNumber();
  check(Number.isInteger(m) && m > 0);
  return String(m);
}
export function calculate(kind: string, date: string, f: Fields) {
  check(dateOK(date) && kinds.includes(kind));
  if (kind === "Attendance") {
    check(statuses.includes(f.status));
    for (const s of [f.minutes, f.ot]) {
      const n = num(s || "0");
      check(n.isInteger() && n.lte(1440));
    }
    if (f.wage !== "1") return 0;
    check(["Present", "Half", "Paid leave"].includes(f.status));
    return calculate("Work", date, {
      ...f,
      method: "Day",
      qty: f.status === "Half" ? "0.5" : "1",
    });
  }
  if (kind !== "Work") {
    const amount = asCash(f.amount, f.currency || "INR");
    check(amount > 0 || kind === "Opening");
    if (kind === "Payment")
      check(payments.includes(f.type) && channels.includes(f.channel));
    return kind === "Opening" && f.sign === "Advance" ? -amount : amount;
  }
  const { method } = f;
  check(methods.includes(method));
  const rate = num(f.rate, 6);
  let gross = rate;
  if (["Piece", "Unit", "Job", "Day"].includes(method)) {
    const q = num(f.qty, 5);
    check(q.gt(0));
    if (method === "Day") check(q.eq(1) || q.eq(0.5));
    if (method === "Piece" || method === "Job") check(q.isInteger());
    gross = rate.mul(q);
  }
  if (method === "Hour") {
    const m = num(
      f.start || f.end ? duration(f.start, f.end, f.rest) : f.minutes,
    );
    check(m.gt(0) && m.isInteger() && m.lte(1440));
    gross = rate.mul(m).div(60);
  }
  if (method === "Salary") {
    check(bases.includes(f.basis));
    const first = startOfMonth(parseISO(date));
    const days = getDaysInMonth(first);
    if (f.basis !== "Fixed") {
      let count = days;
      if (f.basis === "Scheduled days") {
        check(/^[0-6]$/.test(f.off));
        for (let i = 0; i < days; i++)
          if (addDays(first, i).getDay() === Number(f.off)) count--;
      }
      const unpaid = num(f.unpaid || "0");
      check(unpaid.lte(count));
      gross = rate.mul(new D(count).minus(unpaid)).div(count);
    }
  }
  if (["Salary", "Day", "Hour"].includes(method)) {
    const ot = num(f.ot || "0");
    check(ot.isInteger() && ot.lte(method === "Salary" ? 44640 : 1440));
    if (ot.gt(0)) gross = gross.plus(num(f.otRate, 6).mul(ot).div(60));
  }
  const value = minor(gross, f.currency || "INR");
  check(value > 0 || method === "Salary");
  return value;
}
export type Totals = {
  work: number;
  bonus: number;
  deduction: number;
  paid: number;
  cost: number;
  opening: number;
  days: number;
};
export const zero: Totals = {
  work: 0,
  bonus: 0,
  deduction: 0,
  paid: 0,
  cost: 0,
  opening: 0,
  days: 0,
};
export function summary(t: Totals) {
  const earned = t.work + t.bonus - t.deduction;
  const balance = t.opening + earned - t.paid;
  const net = earned - t.cost;
  check([earned, balance, net].every(Number.isSafeInteger));
  return { ...t, earned, balance, net };
}
