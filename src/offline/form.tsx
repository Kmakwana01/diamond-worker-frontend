import {
  CATEGORY_STATS_CONFIG,
  CategoryId,
} from "../config/categoryStatsConfig";
import i18n from "../utils/i18n";
import { View } from "react-native";
import React, { useEffect, useRef, useState } from "react";

import { randomUUID } from "expo-crypto";

import {
  Fields,
  calculate,
  dayKey,
  fromCash,
  jobs,
  methods,
  suggested,
  payments,
  channels,
  statuses,
  bases,
  duration,
} from "./money";
import { make, save, remove, saveEmployer, totals, Entry } from "./ledger";
import { settlementBounds } from "./settlement";
import {
  useApp,
  Panel,
  Input,
  Btn,
  Options,
  DateField,
  Line,
  EmployerChoice,
  Row,
  Fill,
  Card,
  confirm,
  Txt,
} from "./ui";
export function occupation(
  job: string,
  method: string,
  change: (f: Fields) => void,
) {
  return (
    <>
      <Options
        label="Occupation"
        items={jobs}
        value={job}
        set={(v) => change({ job: v, method: suggested(v), rate: "" })}
      />
      <Options
        grid
        label="How do you earn?"
        items={methods}
        value={method}
        set={(method) =>
          change({
            method,
            rate: "",
            qty: "1",
            unit: "",
            start: "",
            end: "",
            ot: "",
            minutes: "",
          })
        }
      />
    </>
  );
}
export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function Form({ page, row, id, date, copy, amount, period }: Panel) {
  const { p, t, money, c, templates, employers, dirty, run, open } = useApp();
  const draftEntries = useRef(new Map<string, Entry>());
  const draftEmployer = useRef<string | undefined>(undefined);
  const [notes, showNotes] = useState(false);
  const [expanded, expand] = useState(false);
  const old = copy ? undefined : row;
  const company = employers.find((e) => e.id === id);
  const [f, set] = useState<Fields>(() => ({
    date: date || dayKey(),
    employer: id || p.employer,
    method: p.method,
    job: p.job,
    custom: p.custom || "",
    rate: p.rate,
    title: p.lastTitle || "",
    qty: "1",
    unit: p.unit || "",
    basis: p.basis || "Fixed",
    off: p.off,
    status: "Present",
    type: period ? "Settlement" : "Partial",
    channel: "Cash",
    sign: "Outstanding",
    category: "Transport",
    amount: amount ? fromCash(amount, p.currency) : "",
    period: period || "",
    ...(page !== "Work" ? { title: "" } : {}),
    ...(company && page === "Employer"
      ? { title: company.name, note: company.details }
      : {}),
    ...(row
      ? {
          ...JSON.parse(row.data),
          employer: row.employer,
          title: row.title,
          date: copy ? dayKey() : row.date,
        }
      : {}),
    ...(copy ? { period: "", type: "Partial" } : {}),
    template: "",
  }));
  const [balance, setBalance] = useState(0);
  const [extra, setExtra] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    totals({ employer: f.employer, to: f.date })
      .then((x) => {
        if (alive)
          setBalance(
            x.balance +
              (old?.kind === "Payment" &&
              old.employer === f.employer &&
              old.date <= f.date
                ? old.value
                : 0),
          );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [f.employer, f.date]);
  function change(diff: Fields) {
    dirty.current = true;
    set((v) => ({ ...v, ...diff }));
  }
  const field = (key: string, label: string, numeric = false) => (
    <Input
      label={label}
      numeric={numeric}
      value={f[key]}
      set={(v) => change({ [key]: v })}
    />
  );
  const choose = (
    key: string,
    label: string,
    items: string[],
    labels?: string[],
  ) => (
    <Options
      label={label}
      items={items}
      labels={labels}
      value={f[key]}
      set={(v) => change({ [key]: v })}
    />
  );
  const toggle = (key: string, label: string) => (
    <Btn
      icon={f[key] === "1" ? "check-square" : "square"}
      label={label}
      on={() => change({ [key]: f[key] === "1" ? "" : "1" })}
    />
  );
  const m = f.method;
  const config = CATEGORY_STATS_CONFIG[f.job.toUpperCase() as CategoryId];
  const preset = config
    ? "workType" in config.fields
      ? config.fields.workType
      : config.fields.serviceType
    : undefined;
  const options: string[] = preset ? [...preset.options] : [];

  const work = page === "Work",
    attendance = page === "Attendance";
  const paidDay =
    attendance && ["Present", "Half", "Paid leave"].includes(f.status);
  function data() {
    const v = { ...f };
    if (work) {
      if (m === "Hour") {
        if (f.start || f.end) v.minutes = duration(f.start, f.end, f.rest);
        v.qty = String(Number(v.minutes) / 60);
      } else if (["Salary", "Fixed"].includes(m)) v.qty = "";
      if (m !== "Unit") v.unit = m;
      if (m === "Unit" && !v.unit?.trim()) throw Error("Check values");
      if (f.job === "Custom" && !v.custom?.trim()) throw Error("Check values");
    }
    if (!work) {
      for (const key of [
        "method",
        "unit",
        "qty",
        "template",
        "job",
        "custom",
        "basis",
      ])
        delete v[key];
    }
    if (attendance && !paidDay) v.wage = "";
    if (page === "Payment" && f.type !== "Settlement") {
      v.period = "";
      delete v.periodStart;
      delete v.periodEnd;
    }
    if (page === "Payment" && f.type === "Settlement") {
      if (!v.period) v.period = f.date.slice(0, 7);
      const bounds = settlementBounds(v);
      if (!bounds && !(old && JSON.parse(old.data).period === v.period))
        throw Error("Check values");
      if (bounds) Object.assign(v, bounds);
    }
    return v;
  }
  let value: number | undefined;
  try {
    value = calculate(page, f.date, data());
  } catch {}
  const submit = (again = false) => {
    const commit = () =>
      run(async () => {
        if (page === "Employer") {
          if (!f.title?.trim()) throw Error("Check values");
          const employer = id || (draftEmployer.current ??= randomUUID());
          await saveEmployer(
            {
              id: employer,
              name: f.title.trim(),
              details: f.note || "",
              archived: 0,
            },
            !id && f.amount
              ? make("Opening", employer, f.date, "", {
                  amount: f.amount,
                  sign: f.sign,
                  currency: p.currency,
                })
              : undefined,
            { ...p, employer },
          );
          return;
        }
        const v = data();
        const title =
          page === "Expense" && f.category !== "Custom" ? f.category : f.title;
        const dates = attendance ? [...new Set([f.date, ...extra])] : [f.date];
        const rows = dates.map((d) => {
          const entry = make(page, v.employer, d, title, v, old);
          if (old) return entry;
          const previous = draftEntries.current.get(d);
          if (previous) {
            entry.id = previous.id;
            entry.created = previous.created;
          }
          draftEntries.current.set(d, entry);
          return entry;
        });
        await save(
          rows,
          old,
          work && v.template === "1",
          work
            ? {
                ...p,
                employer: v.employer,
                job: v.job,
                custom: v.custom || "",
                method: m,
                rate: v.rate,
                unit: v.unit || "",
                lastTitle: title,
                basis: v.basis,
              }
            : { ...p, employer: v.employer },
        );
        if (again) {
          draftEntries.current.clear();
          dirty.current = false;
          set({
            ...v,
            qty: m === "Day" ? "1" : "",
            note: "",
            template: "",
            ot: "",
            minutes: "",
            start: "",
            end: "",
          });
        }
      }, again);
    if (page === "Payment" && value !== undefined && value > balance)
      confirm(t, "Overpayment", commit);
    else commit();
  };
  const ts = templates.filter((x) => x.employer === f.employer);
  return (
    <>
      {page === "Employer" ? (
        <>
          {field("title", "Name")}
          {field("note", "Details")}
          {!id && (
            <>
              {field("amount", "Opening", true)}
              {choose("sign", "Opening", ["Outstanding", "Advance"])}
              <DateField value={f.date} set={(date) => change({ date })} />
            </>
          )}
        </>
      ) : (
        <>
          {page === "Payment" && (
            <View
              style={{
                borderRadius: 16,
                padding: 14,
                gap: 12,
                borderWidth: 1,
                borderColor: c.line,
                backgroundColor: c.soft,
              }}
            >
              <Line label="Outstanding" value={money(balance)} />
              {field("amount", "Amount", true)}
              {value !== undefined && (
                <Line
                  label="Balance after payment"
                  value={money(balance - value)}
                  color={c.green}
                />
              )}
            </View>
          )}
          {employers.length > 1 && (
            <EmployerChoice
              value={f.employer}
              set={(employer) => change({ employer })}
            />
          )}
          <DateField value={f.date} set={(date) => change({ date })} />
          {work && (
            <>
              {!!ts.length && (
                <Options
                  label="Templates"
                  items={ts.map((x) => x.id)}
                  labels={ts.map((x) => x.title)}
                  value=""
                  set={(id) => {
                    const v = JSON.parse(ts.find((x) => x.id === id)!.data);
                    change({
                      ...v,
                      date: f.date,
                      employer: f.employer,
                      note: "",
                      template: "",
                      ot: "",
                      unpaid: "",
                      minutes: "",
                      start: "",
                      end: "",
                      qty: "1",
                    });
                  }}
                />
              )}
              <Btn
                active={expanded}
                icon={expanded ? "chevron-up" : "chevron-down"}
                label={t(f.job) + "  ·  " + t(m)}
                on={() => expand(!expanded)}
              />
              {expanded && occupation(f.job, m, change)}
              {f.job === "Custom" && field("custom", "Occupation")}
              {preset && (
                <Options
                  label={i18n.t(preset.labelKey)}
                  items={options}
                  value={f.title}
                  set={(title) => change({ title })}
                />
              )}
              {(!preset ||
                !options.includes(f.title) ||
                f.title === "Other" ||
                f.title === "Custom") &&
                field("title", "Title")}
              {preset &&
                options.includes(f.title) &&
                f.title !== "Other" &&
                f.title !== "Custom" && (
                  <Btn
                    label="Custom"
                    icon="edit-2"
                    on={() => change({ title: "" })}
                  />
                )}
              {m === "Unit" && (
                <>
                  {choose("unit", "Unit", [
                    "m",
                    "ft",
                    "ft²",
                    "kg",
                    "g",
                    "ct",
                    "Box",
                    "Packet",
                    "Trip",
                  ])}
                  {field("unit", "Unit")}
                </>
              )}
              {["Piece", "Job", "Unit"].includes(m) && (
                <Row>
                  <Fill>
                    {field(
                      "qty",
                      m === "Piece" && f.job === "Diamond"
                        ? i18n.t("work.fields.pieces")
                        : "Quantity",
                      true,
                    )}
                  </Fill>
                  <Fill>{field("rate", "Rate", true)}</Fill>
                </Row>
              )}
              {m === "Day"
                ? choose("qty", "Day", ["1", "0.5"], ["Present", "Half"])
                : null}
              {m === "Hour" && (
                <>
                  <Row>
                    <Fill>{field("start", "Start HH:mm")}</Fill>
                    <Fill>{field("end", "End HH:mm")}</Fill>
                  </Row>
                  {f.start || f.end
                    ? field("rest", "Break minutes", true)
                    : field("minutes", "Time in minutes", true)}
                </>
              )}
              {m === "Salary" && (
                <>
                  {choose("basis", "Salary", bases)}
                  {f.basis === "Scheduled days" &&
                    choose(
                      "off",
                      "Weekly off",
                      weekdays.map((_, i) => String(i)),
                      weekdays,
                    )}
                  {f.basis !== "Fixed" && field("unpaid", "Unpaid days", true)}
                </>
              )}
              {!["Piece", "Job", "Unit"].includes(m) &&
                field("rate", m === "Fixed" ? "Amount" : "Rate", true)}
            </>
          )}
          {attendance && (
            <>
              {choose("status", "Status", statuses)}
              {field("minutes", "Time in minutes", true)}
              {paidDay && toggle("wage", "Add daily wage")}
              {paidDay && f.wage === "1" && field("rate", "Rate", true)}
              {!old && (
                <>
                  <DateField
                    label="Add"
                    value={f.date}
                    set={(v) => setExtra([...new Set([...extra, v])])}
                  />
                  <Row wrap>
                    {extra.map((d) => (
                      <Btn
                        key={d}
                        label={d}
                        icon="x"
                        on={() => setExtra(extra.filter((i) => i !== d))}
                      />
                    ))}
                  </Row>
                </>
              )}
            </>
          )}
          {(attendance || (work && ["Hour", "Day", "Salary"].includes(m))) && (
            <>
              {field("ot", "Overtime minutes", true)}
              {!!Number(f.ot) && field("otRate", "Hourly overtime rate", true)}
            </>
          )}
          {page === "Expense" && (
            <>
              {choose("category", "Expense", [
                "Transport",
                "Food",
                "Tools",
                "Material",
                "Machine",
                "Labourer",
                "Rent",
                "Other",
                "Custom",
              ])}
              {f.category === "Custom" && field("title", "Name")}
              {toggle("reimbursed", "Reimbursed")}
            </>
          )}
          {page === "Opening" &&
            choose("sign", "Opening", ["Outstanding", "Advance"])}
          {page === "Payment" && (
            <>
              {choose("type", "Payment", payments)}
              {choose("channel", "Method", channels)}
              {(notes || !!f.ref) && field("ref", "Reference")}
              {!!f.period && <Txt>{f.period}</Txt>}
            </>
          )}
          {!work &&
            !attendance &&
            page !== "Payment" &&
            field("amount", "Amount", true)}
          {(work || page === "Payment") && (
            <Row>
              <Fill>
                <Btn
                  icon="edit-3"
                  label="Notes"
                  active={notes}
                  on={() => showNotes(!notes)}
                />
              </Fill>
              {work && <Fill>{toggle("template", "Save template")}</Fill>}
            </Row>
          )}
          {((!work && page !== "Payment") || notes || !!f.note) &&
            field("note", "Notes")}
          {page !== "Payment" && (
            <View
              style={{ backgroundColor: c.soft, padding: 14, borderRadius: 12 }}
            >
              <Line
                label={work ? "Earned" : "Amount"}
                value={value === undefined ? "—" : money(value)}
                color={c.green}
              />
            </View>
          )}
        </>
      )}
      <Btn
        primary
        label={
          old
            ? "Save"
            : work
              ? i18n.t("common.submit")
              : page === "Payment"
                ? "Record payment"
                : "Save"
        }
        icon="check"
        on={() => submit()}
        disabled={page !== "Employer" && value === undefined}
      />
      {work && !old && (
        <Btn
          label="Save and add another"
          disabled={value === undefined}
          on={() => submit(true)}
        />
      )}
      {old && (
        <Row>
          <Fill>
            <Btn
              icon="copy"
              label="Copy"
              on={() => open({ page, row, copy: true })}
            />
          </Fill>
          <Fill>
            <Btn
              danger
              label="Delete"
              icon="trash-2"
              on={() =>
                confirm(t, "Delete", () => run(() => remove(old.id)), old.title)
              }
            />
          </Fill>
        </Row>
      )}
    </>
  );
}
