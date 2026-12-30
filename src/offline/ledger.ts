import * as SQLite from "expo-sqlite";
import { settlementBounds } from "./settlement";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { firstRunLocale, preferredLanguage, readDeviceLocales } from "./locale";
import { randomUUID } from "expo-crypto";
import {
  calculate,
  dayKey,
  Fields,
  jobs,
  suggested,
  Totals,
  summary,
  zero,
} from "./money";
type DB = SQLite.SQLiteDatabase;
export type Employer = {
  id: string;
  name: string;
  details: string;
  archived: number;
};
export type Template = {
  id: string;
  employer: string;
  title: string;
  data: string;
};
export type Entry = {
  id: string;
  employer: string;
  date: string;
  kind: string;
  title: string;
  data: string;
  value: number;
  created: number;
  modified: number;
};
export type Filter = {
  employer?: string;
  from?: string;
  to?: string;
  kind?: string;
  search?: string;
  method?: string;
};
export const initial: Fields = {
  lang: "en",
  langMode: "manual",
  theme: "Dark",
  currency: "INR",
  job: "Diamond",
  method: "Piece",
  employer: "personal",
  off: "0",
  attendance: "1",
  expenses: "1",
  advanced: "1",
  goal: "",
  name: "",
  rate: "",
};
export const schema = `
CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS employers(id TEXT PRIMARY KEY NOT NULL,name TEXT NOT NULL,details TEXT NOT NULL,archived INTEGER NOT NULL CHECK(archived IN (0,1)));
CREATE TABLE IF NOT EXISTS templates(id TEXT PRIMARY KEY NOT NULL,employer TEXT NOT NULL REFERENCES employers(id),title TEXT NOT NULL,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY NOT NULL, employer TEXT NOT NULL REFERENCES employers(id),date TEXT NOT NULL,kind TEXT NOT NULL,title TEXT NOT NULL,data TEXT NOT NULL CHECK(json_valid(data)),value INTEGER NOT NULL,created INTEGER NOT NULL,modified INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS by_day ON entries(date DESC,created DESC);
CREATE INDEX IF NOT EXISTS by_employer ON entries(employer,date,kind);
CREATE UNIQUE INDEX IF NOT EXISTS one_opening ON entries(employer) WHERE kind='Opening';
CREATE UNIQUE INDEX IF NOT EXISTS one_attendance ON entries(employer,date) WHERE kind='Attendance';
CREATE UNIQUE INDEX IF NOT EXISTS one_salary ON entries(employer,substr(date,1,7)) WHERE kind='Work' AND json_extract(data,'$.method')='Salary';
CREATE UNIQUE INDEX IF NOT EXISTS settlement ON entries(employer,json_extract(data,'$.period')) WHERE kind='Payment' AND json_extract(data,'$.type')='Settlement' AND length(json_extract(data,'$.period'))>0;
CREATE TRIGGER IF NOT EXISTS valid_employer BEFORE INSERT ON entries
 WHEN NOT EXISTS(SELECT 1 FROM employers WHERE id=NEW.employer)
 BEGIN SELECT RAISE(ABORT,'Unknown employer'); END;
CREATE INDEX IF NOT EXISTS wage_month ON entries(employer,substr(date,1,7)) WHERE kind='Attendance' AND json_extract(data,'$.wage')='1';
CREATE TRIGGER IF NOT EXISTS no_paid_attendance BEFORE INSERT ON entries
 WHEN NEW.kind='Attendance' AND json_extract(NEW.data,'$.wage')='1' AND (
 EXISTS(SELECT 1 FROM entries WHERE employer=NEW.employer AND date=NEW.date AND kind='Work') OR
 EXISTS(SELECT 1 FROM entries WHERE employer=NEW.employer AND substr(date,1,7)=substr(NEW.date,1,7) AND kind='Work' AND json_extract(data,'$.method')='Salary'))
 BEGIN SELECT RAISE(ABORT,'Duplicate'); END;
CREATE TRIGGER IF NOT EXISTS no_double_wage BEFORE INSERT ON entries
 WHEN NEW.kind='Work' AND (
 EXISTS(SELECT 1 FROM entries WHERE employer=NEW.employer AND date=NEW.date AND kind='Attendance' AND json_extract(data,'$.wage')='1') OR
 (json_extract(NEW.data,'$.method')='Salary' AND EXISTS(SELECT 1 FROM entries WHERE employer=NEW.employer AND substr(date,1,7)=substr(NEW.date,1,7) AND kind='Attendance' AND json_extract(data,'$.wage')='1')))
 BEGIN SELECT RAISE(ABORT,'Duplicate'); END;
CREATE TABLE IF NOT EXISTS backups(id TEXT PRIMARY KEY NOT NULL, stamp INTEGER, count INTEGER,destination TEXT);
PRAGMA user_version=1;`;
let handle: Promise<DB> | undefined;
export function database() {
  return (handle ??= open().catch((e) => {
    handle = undefined;
    throw e;
  }));
}
async function open() {
  const db = await SQLite.openDatabaseAsync("daily-work.db");
  await db.execAsync(
    "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;",
  );
  const version = (await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  ))!.user_version;
  if (version > 1) throw Error("Newer database");
  if (!version) {
    const [lang, category, user] = await Promise.all(
      ["@worker_app:language", "selectedCategory", "@worker_app:user"].map(
        (k) => AsyncStorage.getItem(k),
      ),
    );
    const job =
      jobs.find((j) => j.toUpperCase() === category?.toUpperCase()) ||
      "Diamond";
    let name = "";
    try {
      name = JSON.parse(user || "{}")?.name || "";
    } catch {}
    const legacy = !!(user || category);
    const localDefaults = legacy ? undefined : firstRunLocale(readDeviceLocales());
    const prefs = {
      ...initial,
      ...localDefaults,
      langMode: legacy ? "manual" : "auto",
      job,
      method: suggested(job),
      lang: ["en", "gu", "hi", "es", "fr"].includes(lang || "")
        ? lang!
        : legacy
          ? "en"
          : localDefaults!.lang,
      name: typeof name === "string" ? name : "",
      legacy: legacy ? "1" : "",
      ready: legacy ? "1" : "",
    };
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(schema);
      await tx.runAsync("INSERT INTO employers VALUES('personal','','',0)");
      await setPrefs(prefs, tx);
    });
  }
  return db;
}
export async function prefs(db?: DB): Promise<Fields> {
  const row = await (db || (await database())).getFirstAsync<{ data: string }>(
    "SELECT data FROM settings WHERE id=1",
  );
  if (!row) throw Error("Missing settings");
  return { ...initial, ...JSON.parse(row.data) };
}
export async function setPrefs(p: Fields, db?: DB) {
  await (db || (await database())).runAsync(
    "INSERT OR REPLACE INTO settings VALUES(1,?)",
    JSON.stringify(p),
  );
}
export async function syncAutoLanguage(locales = readDeviceLocales()) {
  const db = await database();
  let changed = false;
  await db.withExclusiveTransactionAsync(async (tx) => {
    const current = await prefs(tx);
    const next = preferredLanguage(locales);
    if (current.langMode === "auto" && current.lang !== next) {
      await setPrefs({ ...current, lang: next }, tx);
      changed = true;
    }
  });
  return changed;
}
export async function employers() {
  return (await database()).getAllAsync<Employer>(
    "SELECT * FROM employers ORDER BY archived,name",
  );
}
export async function templates() {
  return (await database()).getAllAsync<Template>(
    "SELECT * FROM templates ORDER BY title",
  );
}
export async function saveEmployer(e: Employer, opening?: Entry, p?: Fields) {
  await (
    await database()
  ).withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      "INSERT INTO employers VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,details=excluded.details,archived=excluded.archived",
      e.id,
      e.name,
      e.details,
      e.archived,
    );
    if (opening) await insert(tx, opening);
    if (p) await setPrefs(p, tx);
  });
}
export function make(
  kind: string,
  employer: string,
  date: string,
  title: string,
  f: Fields,
  old?: Entry,
): Entry {
  const now = Date.now();
  return {
    id: old?.id || randomUUID(),
    employer,
    date,
    kind,
    title: title.trim(),
    value: calculate(kind, date, f),
    data: JSON.stringify(f),
    created: old?.created || now,
    modified: now,
  };
}
export async function insert(db: DB, e: Entry) {
  await db.runAsync(
    "INSERT INTO entries VALUES(?,?,?,?,?,?,?,?,?)",
    e.id,
    e.employer,
    e.date,
    e.kind,
    e.title,
    e.data,
    e.value,
    e.created,
    e.modified,
  );
}
export function sameEntry(a: Entry, b: Entry) {
  return (
    [
      "id",
      "employer",
      "date",
      "kind",
      "title",
      "data",
      "value",
      "created",
    ] as const
  ).every((key) => a[key] === b[key]);
}
export async function save(
  rows: Entry[],
  old?: Entry,
  template = false,
  p?: Fields,
) {
  await (
    await database()
  ).withExclusiveTransactionAsync(async (tx) => {
    // A retry with the same draft IDs/content is already committed. Do not
    // duplicate templates/preferences or overwrite a subsequently edited row.
    if (rows.length) {
      let replay = true;
      for (const e of rows) {
        const existing = await tx.getFirstAsync<Entry>(
          "SELECT * FROM entries WHERE id=?",
          e.id,
        );
        if (!existing || !sameEntry(existing, e)) {
          replay = false;
          break;
        }
      }
      if (replay) return;
    }
    if (
      old &&
      !(
        await tx.runAsync(
          "DELETE FROM entries WHERE id=? AND modified=?",
          old.id,
          old.modified,
        )
      ).changes
    )
      throw Error("Changed");
    for (const e of rows) {
      const f = JSON.parse(e.data);
      if (e.kind === "Payment" && f.type === "Settlement") {
        const bounds = settlementBounds(f);
        if (!bounds && !(old && JSON.parse(old.data).period === f.period))
          throw Error("Check values");
        const prior = await tx.getAllAsync<{ id: string; data: string }>(
          "SELECT id,data FROM entries WHERE employer=? AND kind='Payment' AND json_extract(data,'$.type')='Settlement'",
          e.employer,
        );
        if (
          bounds &&
          prior.some((other) => {
            const same = settlementBounds(JSON.parse(other.data));
            return (
              same?.periodStart === bounds.periodStart &&
              same?.periodEnd === bounds.periodEnd
            );
          })
        )
          throw Error("Duplicate");
      }
      if (e.kind === "Work" || e.kind === "Attendance") {
        const conflict = await tx.getFirstAsync(
          "SELECT id FROM entries WHERE employer=? AND date=? AND ((kind='Work' AND ?=1) OR (kind='Attendance' AND json_extract(data,'$.wage')='1' AND ?='Work'))",
          e.employer,
          e.date,
          e.kind === "Attendance" && f.wage === "1" ? 1 : 0,
          e.kind,
        );
        if (conflict) throw Error("Duplicate");
      }
      await insert(tx, e);
    }
    const e = rows[0];
    if (template)
      await tx.runAsync(
        "INSERT INTO templates VALUES(?,?,?,?)",
        randomUUID(),
        e.employer,
        e.title || JSON.parse(e.data).method,
        e.data,
      );
    if (p) await setPrefs(p, tx);
  });
}
export async function remove(id: string, template = false) {
  await (
    await database()
  ).runAsync(
    template
      ? "DELETE FROM templates WHERE id=?"
      : "DELETE FROM entries WHERE id=?",
    id,
  );
}
function where(f: Filter) {
  const parts = ["1=1"],
    args: string[] = [];
  for (const [key, expr] of Object.entries({
    employer: "employer=",
    from: "date>=",
    to: "date<=",
    kind: "kind=",
    method: "kind='Work' AND json_extract(data,'$.method')=",
  })) {
    const v = f[key as keyof Filter];
    if (v) {
      parts.push(expr + "?");
      args.push(v);
    }
  }
  if (f.search) {
    parts.push(
      "(instr(lower(title||' '||coalesce(json_extract(data,'$.note'),'')),lower(?))>0)",
    );
    args.push(f.search);
  }
  return { sql: " FROM entries WHERE " + parts.join(" AND "), args };
}
export async function list(f: Filter, take = 60, skip = 0) {
  const { sql, args } = where(f);
  return (await database()).getAllAsync<Entry>(
    "SELECT *" + sql + " ORDER BY date DESC,created DESC,id LIMIT ? OFFSET ?",
    ...args,
    take,
    skip,
  );
}
export const sums = `SELECT
 SUM(CASE WHEN kind='Work' OR kind='Attendance' THEN value ELSE 0 END) work,
 SUM(CASE WHEN kind='Opening' THEN value ELSE 0 END) opening,
 SUM(CASE WHEN kind='Bonus' THEN value ELSE 0 END) bonus,
 SUM(CASE WHEN kind='Deduction' THEN value ELSE 0 END) deduction,
 SUM(CASE WHEN kind='Payment' THEN value ELSE 0 END) paid,
 SUM(CASE WHEN kind='Expense' AND coalesce(json_extract(data,'$.reimbursed'),'')!='1' THEN value ELSE 0 END) cost,
 COUNT(DISTINCT CASE WHEN (kind='Work' AND json_extract(data,'$.method')!='Salary') OR (kind='Attendance' AND json_extract(data,'$.status') IN ('Present','Half')) THEN date END) days`;
export async function totals(f: Filter) {
  const { sql, args } = where(f);
  const t = await (await database()).getFirstAsync<Totals>(sums + sql, args);
  return summary({
    ...zero,
    ...Object.fromEntries(
      Object.entries(t || {}).filter(([, v]) => v !== null),
    ),
  });
}
export async function timeline(f: Filter) {
  const { sql, args } = where(f);
  return (await database()).getAllAsync<{
    date: string;
    amount: number;
    kinds: string;
    paid: number;
    opening: number;
    records: number;
    units: number;
    unit: string;
    rate: string | null;
    qty: number | null;
  }>(
    `SELECT date, count(*) records,
 SUM(CASE WHEN kind='Payment' THEN value ELSE 0 END) paid,
 SUM(CASE WHEN kind='Opening' THEN value ELSE 0 END) opening,
 COUNT(DISTINCT CASE WHEN kind='Work' THEN json_extract(data,'$.unit') END) units,
 MAX(CASE WHEN kind='Work' THEN json_extract(data,'$.unit') END) unit,
 SUM(CASE WHEN kind='Work' THEN CAST(json_extract(data,'$.qty') AS REAL) END) qty,
 CASE WHEN COUNT(DISTINCT CASE WHEN kind='Work' THEN json_extract(data,'$.rate') END)=1 AND COUNT(DISTINCT CASE WHEN kind='Work' THEN json_extract(data,'$.unit') END)=1 THEN MAX(CASE WHEN kind='Work' THEN json_extract(data,'$.rate') END) END rate,
 SUM(CASE WHEN kind IN ('Work','Attendance','Bonus') THEN value WHEN kind='Deduction' THEN -value ELSE 0 END) amount,group_concat(DISTINCT kind) kinds` +
      sql +
      " GROUP BY date ORDER BY date",
    args,
  );
}
export async function overview(f: Filter) {
  const { sql, args } = where(f);
  return (await database()).getAllAsync<{
    label: string;
    qty: number;
    unit: string;
    value: number;
    count: number;
  }>(
    `SELECT coalesce(nullif(title,''),CASE kind WHEN 'Attendance' THEN json_extract(data,'$.status') WHEN 'Work' THEN json_extract(data,'$.method') WHEN 'Payment' THEN json_extract(data,'$.type') END,kind) label,CASE WHEN kind='Work' THEN coalesce(json_extract(data,'$.unit'),'') ELSE '' END unit,SUM(CASE WHEN kind='Work' THEN CAST(json_extract(data,'$.qty') AS REAL) END) qty,SUM(value) value,COUNT(*) count` +
      sql +
      " GROUP BY label,unit ORDER BY value DESC",
    args,
  );
}

export async function workCount(f: Filter) {
  const { sql, args } = where(f);
  const result = await (
    await database()
  ).getFirstAsync<{ count: number; value: number }>(
    "SELECT count(*) count,coalesce(sum(value),0) value" + sql,
    args,
  );
  return result || { count: 0, value: 0 };
}
export async function production(f: Filter) {
  const { sql, args } = where({ ...f, kind: "Work" });
  if (f.kind && f.kind !== "Work") return [];
  const result = await (
    await database()
  ).getAllAsync<{
    unit: string;
    method: string;
    quantity: number;
    total: number;
  }>(
    "SELECT json_extract(data,'$.method') method,coalesce(nullif(json_extract(data,'$.unit'),''),json_extract(data,'$.method')) unit, SUM(CAST(json_extract(data,'$.qty') AS REAL)) quantity, SUM(value) total" +
      sql +
      " GROUP BY method,unit ORDER BY total DESC",
    args,
  );
  return result.filter((x) => x.quantity > 0);
}
