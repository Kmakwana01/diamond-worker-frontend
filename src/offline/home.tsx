import { QueryGeneration } from "./lifecycle";
import {
  Action,
  MonthBar,
  Wallet,
  WorkTable,
  PaymentItem,
  Metrics,
} from "./classic";
import FilterChips, { FilterType } from "../components/reports/FilterChips";
import BalanceCard from "../components/dashboard/BalanceCard";
import QuickActionsCard from "../components/dashboard/QuickActionsCard";
import StatsGrid from "../components/dashboard/StatsGrid";
import i18n from "../utils/i18n";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  FlatList,
  Pressable,
  ActivityIndicator,
  AppState,
} from "react-native";
import Icon from "react-native-vector-icons/Feather";
import {
  format,
  addMonths,
  addDays,
  parseISO,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  startOfWeek,
  endOfWeek,
  subYears,
  subWeeks,
  getDaysInMonth,
  differenceInCalendarDays,
} from "date-fns";
import { hi, gu, enUS } from "date-fns/locale";
import { dayKey, kinds, methods, asCash } from "./money";
import {
  Filter,
  Entry,
  totals,
  timeline,
  list,
  overview,
  workCount,
  production,
} from "./ledger";
import {
  Row,
  Fill,
  Card,
  Options,
  EmployerChoice,
  Head,
  Txt,
  Btn,
  DateField,
  Line,
  Input,
  useApp,
} from "./ui";
import { report } from "./reports";
import { weekdays } from "./form";
import { useReportCompletion } from "./ads";
const ranges = [
  "Today",
  "Yesterday",
  "This week",
  "Last week",
  "This month",
  "Last month",
  "This year",
  "Last year",
  "Custom",
];
function range(i: number, d = new Date()) {
  const x =
    i === 1
      ? addDays(d, -1)
      : i === 3
        ? subWeeks(d, 1)
        : i === 5
          ? addMonths(d, -1)
          : i === 7
            ? subYears(d, 1)
            : d;
  const dates =
    i < 2
      ? [x, x]
      : i < 4
        ? [startOfWeek(x), endOfWeek(x)]
        : i < 6
          ? [startOfMonth(x), endOfMonth(x)]
          : [startOfYear(x), endOfYear(x)];
  return dates.map(dayKey);
}
async function load(f: Filter, home = false) {
  const all = { employer: f.employer };
  const period = { ...all, from: f.from, to: f.to };
  const prev = addDays(parseISO(f.from!), -1);
  const [
    rows,
    summary,
    through,
    before,
    today,
    graph,
    stats,
    previous,
    periodSummary,
    units,
    counts,
    anyWork,
  ] = await Promise.all([
    list(f),
    totals(f),
    totals({ ...all, to: f.to }),
    totals({ ...all, to: dayKey(prev) }),
    totals({ ...all, from: dayKey(), to: dayKey() }),
    timeline(f),
    overview(f),
    totals({
      ...all,
      from: dayKey(
        addDays(
          prev,
          -differenceInCalendarDays(
            parseISO(period.to!),
            parseISO(period.from!),
          ),
        ),
      ),
      to: dayKey(prev),
    }),
    totals(period),
    production(f),
    workCount(home ? { ...f, kind: "Work" } : f),
    home ? workCount({ kind: "Work" }) : Promise.resolve({ count: 0, value: 0 }),
  ]);
  return {
    periodSummary,
    units,
    counts,
    anyWork,
    rows,
    summary,
    through,
    before,
    today,
    graph,
    stats,
    previous,
  };
}
const symbols: Record<string, string> = {
  Payment: "arrow-down-left",
  Work: "briefcase",
  Attendance: "check-circle",
  Expense: "shopping-bag",
  Opening: "bookmark",
  Deduction: "minus-circle",
  Bonus: "plus-circle",
};
function Item({ item: e }: { item: Entry }) {
  const { c, t, employers, money, open } = useApp();
  const f = JSON.parse(e.data);
  return (
    <Pressable
      onPress={() => open({ page: e.kind, row: e })}
      accessibilityRole="button"
      style={{
        padding: 14,
        backgroundColor: c.card,
        borderRadius: 16,
        marginBottom: 8,
      }}
    >
      <Row>
        <View
          style={{ padding: 11, borderRadius: 14, backgroundColor: c.soft }}
        >
          <Icon name={symbols[e.kind]} color={c.blue} size={19} />
        </View>
        <Fill>
          <Txt bold>
            {t(
              e.title ||
                (e.kind === "Attendance"
                  ? f.status
                  : e.kind === "Payment"
                    ? f.type
                    : e.kind === "Work"
                      ? f.method
                      : e.kind),
            )}
          </Txt>
          <Txt color={c.dim} size={12}>
            {e.date} ·{" "}
            {employers.find((x) => x.id === e.employer)?.name || t("Personal")}
          </Txt>
          {!!f.note && (
            <Txt size={13} color={c.dim}>
              {f.note}
            </Txt>
          )}
        </Fill>
        <View style={{ maxWidth: "42%", alignItems: "flex-end", gap: 4 }}>
          <Txt
            bold
            color={["Expense", "Deduction"].includes(e.kind) ? c.red : c.green}
          >
            {money(e.value)}
          </Txt>
          <Txt size={12} color={c.dim}>
            {e.kind === "Work" && f.qty
              ? Number(Number(f.qty).toFixed(3)) +
                " " +
                t(f.unit || "") +
                " × " +
                f.rate
              : t(e.kind)}
          </Txt>
        </View>
      </Row>
    </Pressable>
  );
}
export function Home({ tab, go }: { tab: string; go: (page: string) => void }) {
  const finishReport = useReportCompletion();
  const ctx = useApp();
  const { p, c, t, open, run, rev, money, update } = ctx;
  const home = tab === "Home",
    diary = tab === "Diary",
    payments = tab === "Payments",
    reports = tab === "Reports";
  const [chooseEmployer, showEmployers] = useState(false);
  const [employer, company] = useState("");
  const [dates, setDates] = useState(() => range(4));
  const [period, select] = useState(4);
  const [day, selectDay] = useState("");
  const [calendar, showCalendar] = useState(false);
  const [settlement, showSettlement] = useState(false);
  const [exporting, showExport] = useState(false);
  const [mode, setMode] = useState<FilterType>("monthly");
  const [filters, toggle] = useState(false);
  const [kind, kindSet] = useState(payments ? "Payment" : "");
  const [method, methodSet] = useState("");
  const [search, query] = useState("");
  const [data, change] = useState<Awaited<ReturnType<typeof load>>>();
  const [error, failed] = useState(false);
  const [retry, again] = useState(0);
  const [more, hasMore] = useState(false);
  const [from, to] = dates;
  const todayRef = useRef(dayKey());
  useEffect(() => {
    const rollover = () => {
      if (AppState.currentState !== "active") return;
      const today = dayKey();
      if (todayRef.current === today) return;
      todayRef.current = today;
      if (home) {
        setDates(range(4));
        selectDay("");
      }
      again((n) => n + 1);
    };
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") rollover();
    });
    const timer = setInterval(rollover, 60000);
    return () => {
      listener.remove();
      clearInterval(timer);
    };
  }, [home]);
  const start = React.useMemo(() => parseISO(from), [from]);
  const f: Filter = { from, to, employer, kind, method, search };
  const queryKey = JSON.stringify([
    from,
    to,
    kind,
    method,
    search,
    rev,
    employer,
    day,
    retry,
  ]);
  const queryGate = useRef(new QueryGeneration());
  const queryToken = queryGate.current.select(queryKey);
  const currentData = useRef(data);
  currentData.current = data;
  useEffect(() => {
    const token = queryGate.current.select(queryKey);
    let live = true;
    const timer = setTimeout(
      async () => {
        try {
          const result = await load(f, home);
          if (day) result.rows = await list({ ...f, from: day, to: day });
          if (live) {
            change(result);
            hasMore(result.rows.length === 60);
            failed(false);
          }
        } catch {
          if (live) failed(true);
        }
      },
      search ? 220 : 0,
    );
    return () => {
      live = false;
      queryGate.current.invalidate(token);
      clearTimeout(timer);
    };
  }, [from, to, kind, method, search, rev, employer, day, retry]);
  function setPeriod(d: Date, year = false) {
    setDates(range(year ? 6 : 4, d));
    selectDay("");
    select(year ? 6 : 4);
  }
  const stats = payments ? data?.periodSummary : data?.summary;
  const owing = data?.through.balance || 0;
  const unit = data?.units.find((u) => u.method === p.method) || data?.units[0];
  const key = unit?.unit || (p.method === "Unit" ? p.unit : p.method);
  const byDays = !unit && ["Salary", "Fixed"].includes(p.method);
  const displayQty = byDays
    ? stats?.days
    : Number((unit?.quantity || 0).toFixed(4));
  const displayUnit = byDays
    ? t("Working days")
    : key === "Piece"
      ? i18n.t("work.fields.pieces")
      : t(key || "Unit");
  const graph = data?.graph || [];
  const amounts = graph.map((g) => g.amount).filter((x) => x > 0);
  const goal = p.goal ? asCash(p.goal, p.currency) : 0;
  const filtered = !payments && !!(kind || method || search);
  const action = (page: string) =>
    open({ page, id: employer || p.employer, date: day || undefined });
  const header = (
    <View style={{ gap: 16, paddingBottom: 12 }}>
      {p.legacy === "1" && (
        <Card>
          <Txt>
            {t(
              "Old server records are unavailable. Import a backup or add an opening balance.",
            )}
          </Txt>
          <Row>
            <Btn label="Opening" on={() => action("Opening")} />
            <Btn label="Continue" on={() => update({ ...p, legacy: "" })} />
          </Row>
        </Card>
      )}
      {ctx.employers.length > 1 && (!home || chooseEmployer) && (
        <EmployerChoice
          value={employer}
          set={(id) => {
            company(id);
            showEmployers(false);
          }}
          all
        />
      )}
      {reports && (
        <View style={{ marginHorizontal: -16, marginVertical: -10 }}>
          <FilterChips
            selectedFilter={mode}
            onFilterChange={(v) => {
              setMode(v);
              if (v !== "custom") setPeriod(start, v === "yearly");
            }}
          />
        </View>
      )}
      {!home &&
        (reports && mode === "custom" ? (
          <>
            <Options
              items={ranges}
              value={ranges[period]}
              set={(v) => {
                const i = ranges.indexOf(v);
                select(i);
                if (i !== 8) setDates(range(i));
              }}
            />
            <Row>
              <Fill>
                <DateField
                  label="From"
                  value={from}
                  set={(v) => {
                    select(8);
                    setDates([v, v > to ? v : to]);
                  }}
                />
              </Fill>
              <Fill>
                <DateField
                  label="To"
                  value={to}
                  set={(v) => {
                    select(8);
                    setDates([v < from ? v : from, v]);
                  }}
                />
              </Fill>
            </Row>
          </>
        ) : (
          <MonthBar
            start={start}
            year={reports && mode === "yearly"}
            onChange={(v) => setPeriod(v, reports && mode === "yearly")}
          />
        ))}
      {!home && (
        <Row wrap>
          {diary && (
            <Action
              label="Add work"
              icon="briefcase-plus-outline"
              primary
              on={() => action("Work")}
            />
          )}
          {payments && (
            <Action
              label="Record payment"
              icon="cash-plus"
              primary
              on={() => action("Payment")}
            />
          )}
          {reports && (
            <Action
              label={i18n.t("reports.export.title")}
              icon="export-variant"
              primary
              on={() => showExport(!exporting)}
            />
          )}
          {diary && (
            <Action
              active={calendar}
              label="Calendar"
              icon="calendar-month"
              on={() => {
                showCalendar(!calendar);
                selectDay("");
              }}
            />
          )}
          <Action
            active={filters || filtered || !!search}
            label="Filter"
            icon="filter-variant"
            on={() => toggle(!filters)}
          />
        </Row>
      )}
      {reports && exporting && (
        <Card>
          <Row wrap>
            {["Preview", "PDF", "Save PDF", "CSV", "Share"].map((mode) => (
              <Btn
                key={mode}
                label={mode}
                on={() => run(() => report(ctx, f, mode), true)}
              />
            ))}
          </Row>
        </Card>
      )}
      {diary && filters && (
        <Btn
          icon="copy"
          label="Yesterday"
          on={() =>
            run(async () => {
              const y = dayKey(addDays(new Date(), -1));
              const row = (
                await list({ kind: "Work", from: y, to: y, employer }, 1)
              )[0];
              if (row) open({ page: "Work", row, copy: true });
              else throw Error("No entries yet");
            }, true)
          }
        />
      )}
      {!home && (
        <>
          {filters && (
            <Card>
              {!payments && (
                <Options
                  items={["", ...kinds]}
                  labels={["All", ...kinds]}
                  value={kind}
                  set={kindSet}
                />
              )}
              {!payments && (
                <Options
                  items={["", ...methods]}
                  labels={["All", ...methods]}
                  value={method}
                  set={methodSet}
                />
              )}
              <Input label="Search" value={search} set={query} />
            </Card>
          )}
        </>
      )}
      {error ? (
        <Btn label="Try again" on={() => again(retry + 1)} />
      ) : !stats ? (
        <ActivityIndicator />
      ) : (
        <>
          {home && (
            <View>
              <BalanceCard
                employerLabel={
                  home && ctx.employers.length > 1
                    ? employer
                      ? ctx.employers.find((e) => e.id === employer)?.name ||
                        t("Personal")
                      : t("All") + " · " + t("Employers")
                    : undefined
                }
                onChoose={
                  home && ctx.employers.length > 1
                    ? () => showEmployers(!chooseEmployer)
                    : undefined
                }
                balance={{
                  remainingBalance: owing,
                  totalEarnings: stats.earned,
                  totalPaid: stats.paid,
                }}
              />
              {home && (
                <>
                  {data!.anyWork.count === 0 && (
                    <Card>
                      <Row>
                        <Fill>
                          <Txt bold>{t("Record your first work")}</Txt>
                          <Txt size={13} color={c.dim}>
                            {t("Add work to start tracking your earnings.")}
                          </Txt>
                        </Fill>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t("Add work")}
                          onPress={() => action("Work")}
                          style={{
                            minWidth: 48,
                            minHeight: 48,
                            borderRadius: 14,
                            backgroundColor: c.blue,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Icon name="plus" size={24} color="#FFFFFF" />
                        </Pressable>
                      </Row>
                    </Card>
                  )}
                  <Txt bold size={16}>{t("This month")}</Txt>
                  <StatsGrid
                    stats={{
                      totalEntries: data!.counts.count,
                      avgEarnings: data!.counts.count
                        ? Math.round(data!.counts.value / data!.counts.count)
                        : 0,
                      totalQuantity: displayQty,
                      quantityLabel: displayUnit,
                    }}
                  />
                  <QuickActionsCard
                    onOpenAddWork={() => action("Work")}
                    onNavigateToWork={() => go("Diary")}
                    onNavigateToReports={() => go("Reports")}
                    onNavigateToPayments={() => go("Payments")}
                  />
                </>
              )}
            </View>
          )}

          {diary && <Wallet amount={owing} />}
          {payments && (
            <Row>
              <Fill>
                <Txt color={c.dim} size={13}>
                  {t("Received")}
                </Txt>
                <Txt bold size={20}>
                  {money(stats.paid)}
                </Txt>
              </Fill>
              <Action
                active={settlement}
                label="Settlement"
                icon="wallet-outline"
                on={() => showSettlement(!settlement)}
              />
            </Row>
          )}
          {reports && (
            <Metrics
              entries={data!.counts.count}
              from={from}
              to={to}
              earned={stats.earned}
              remaining={filtered ? stats.balance : owing}
            />
          )}
          {home && (
            <>
              <Row wrap>
                <Btn
                  label="More"
                  icon="grid"
                  on={() => open({ page: "Add" })}
                />
                <Btn
                  label="Employers"
                  icon="users"
                  on={() => open({ page: "Employers" })}
                />
                {!!p.attendance && (
                  <Btn
                    icon="check-circle"
                    label="Attendance"
                    on={() => action("Attendance")}
                  />
                )}
                {!!p.expenses && (
                  <Btn
                    icon="shopping-bag"
                    label="Expense"
                    on={() => action("Expense")}
                  />
                )}
              </Row>
              <Card>
                <Line
                  label="Today"
                  value={money(data!.today.earned)}
                  color={c.green}
                />
                <Line label="Working days" value={String(stats.days)} />
                {data!.units.map((u) => (
                  <Line
                    key={u.method + u.unit}
                    label={t(u.unit)}
                    value={String(Number(u.quantity.toFixed(5)))}
                  />
                ))}
                {!!p.expenses && (
                  <Line label="Expense" value={money(stats.cost)} />
                )}
                {!!p.expenses && (
                  <Line label="Net income" value={money(stats.net)} />
                )}
                {goal > 0 && (
                  <>
                    <Line label="Monthly goal" value={money(goal)} />
                    <View
                      style={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: c.soft,
                      }}
                    >
                      <View
                        style={{
                          width: (Math.min(
                            100,
                            Math.max(0, (stats.earned / goal) * 100),
                          ) + "%") as any,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: c.green,
                        }}
                      />
                    </View>
                  </>
                )}
              </Card>
            </>
          )}
          {diary && calendar && (
            <Card>
              <Row>
                <Fill>
                  <Head label="Calendar" />
                </Fill>
                <Btn label="All" active={!day} on={() => selectDay("")} />
              </Row>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {weekdays.map((w) => (
                  <View key={w} style={{ width: "14.28%" }}>
                    <Txt center color={c.dim} size={12}>
                      {t(w)}
                    </Txt>
                  </View>
                ))}
                {Array.from(
                  { length: start.getDay() + getDaysInMonth(start) },
                  (_, i) => {
                    const n = i - start.getDay(),
                      d = dayKey(addDays(start, n)),
                      types = graph.find((g) => g.date === d)?.kinds || "";
                    return n < 0 ? (
                      <View key={i} style={{ width: "14.28%" }} />
                    ) : (
                      <Pressable
                        key={i}
                        accessibilityLabel={
                          d + " " + types.split(",").map(t).join(" ")
                        }
                        onPress={() => selectDay(day === d ? "" : d)}
                        style={{
                          width: "14.28%",
                          height: 48,
                          borderRadius: 12,
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor:
                            day === d
                              ? c.blue
                              : d === dayKey()
                                ? c.soft
                                : c.card,
                        }}
                      >
                        <Txt bold={!!types} color={d === day ? c.card : c.ink}>
                          {n + 1}
                        </Txt>
                        <Txt size={10} color={d === day ? c.card : c.green}>
                          {types.includes("Work") ? "●" : ""}
                          {types.includes("Payment") ? "↓" : ""}
                          {types.includes("Attendance") ? "✓" : ""}
                          {types.includes("Expense") ? "−" : ""}
                        </Txt>
                      </Pressable>
                    );
                  },
                )}
              </View>
              {!!day && (
                <Line
                  label={day}
                  value={money(graph.find((g) => g.date === day)?.amount || 0)}
                />
              )}
            </Card>
          )}
          {(reports || (payments && settlement)) && (
            <Card>
              <Head label={filtered ? "Details" : "Settlement"} />
              {!filtered && (
                <Line
                  label="Opening"
                  value={money(data!.before.balance + stats.opening)}
                />
              )}
              <Line label="Work" value={money(stats.work)} />
              {reports &&
                data!.units.map((u) => (
                  <Line
                    key={u.method + u.unit}
                    label={t(u.unit) + " · " + Number(u.quantity.toFixed(5))}
                    value={
                      t("Average") +
                      " " +
                      money(Math.round(u.total / u.quantity))
                    }
                  />
                ))}
              <Line label="Bonus" value={money(stats.bonus)} />
              <Line label="Deduction" value={money(stats.deduction)} />
              <Line label="Received" value={money(stats.paid)} />
              {!filtered && (
                <Line
                  label="Outstanding"
                  value={money(owing)}
                  color={c.green}
                />
              )}
              {(!filtered || payments) &&
                (employer || ctx.employers.length === 1) && (
                  <Btn
                    label="Settlement"
                    disabled={owing <= 0}
                    on={() =>
                      open({
                        page: "Payment",
                        id: employer || "personal",
                        date: to < dayKey() ? to : dayKey(),
                        amount: owing,
                        period: from + " – " + to,
                      })
                    }
                  />
                )}
            </Card>
          )}
          {reports && !!p.advanced && graph.length > 0 && (
            <Card>
              <Head label="Insights" />
              <View
                style={{
                  height: 88,
                  flexDirection: "row",
                  gap: 3,
                  alignItems: "flex-end",
                }}
              >
                {graph.slice(-31).map((g) => (
                  <View
                    key={g.date}
                    accessibilityLabel={g.date + " " + money(g.amount)}
                    style={{
                      flex: 1,
                      height: Math.max(
                        3,
                        (86 * g.amount) / Math.max(1, ...amounts),
                      ),
                      backgroundColor: g.amount > 0 ? c.blue : c.line,
                      borderRadius: 4,
                    }}
                  />
                ))}
              </View>
              <Line
                label="Average"
                value={money(
                  stats.days ? Math.round(stats.earned / stats.days) : 0,
                )}
              />
              {!!amounts.length && (
                <>
                  <Line label="Highest" value={money(Math.max(...amounts))} />
                  <Line label="Lowest" value={money(Math.min(...amounts))} />
                </>
              )}
              <Line
                label="Previous period"
                value={money(data!.previous.earned)}
              />
              {data!.stats.slice(0, home ? 4 : 100).map((s, i) => (
                <Line
                  key={i}
                  label={
                    t(s.label) +
                    " · " +
                    (s.qty
                      ? Number(s.qty.toFixed(4)) + " " + t(s.unit)
                      : s.count)
                  }
                  value={money(s.value)}
                />
              ))}
            </Card>
          )}
          {reports && (
            <Card>
              <Line label="Expense" value={money(stats.cost)} />
              <Line label="Net income" value={money(stats.net)} />
            </Card>
          )}
        </>
      )}
      {diary && !calendar && graph.length > 0 && (
        <WorkTable
          rows={graph}
          unit={t("Quantity")}
          selected={day}
          choose={selectDay}
        >
          {null}
        </WorkTable>
      )}
      {(!diary || calendar) && (
        <Head
          label={home ? "Recent activity" : payments ? "Payments" : "Details"}
        />
      )}
    </View>
  );
  return (
    <FlatList
      data={
        diary && !calendar && !day
          ? []
          : home
            ? data?.rows.slice(0, 6)
            : data?.rows
      }
      keyExtractor={(e) => e.id}
      renderItem={({ item }) =>
        payments ? <PaymentItem e={item} /> : <Item item={item} />
      }
      ListHeaderComponent={header}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: 16, paddingBottom: 36 }}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={
        (diary && !calendar && !day && graph.length > 0) ||
        (home && data?.counts.count === 0) ? null : (
          <Card>
            <Txt center color={c.dim}>
              {t("No entries yet")}
            </Txt>
          </Card>
        )
      }
      ListFooterComponent={
        <View style={{ gap: 12 }}>
          {!home && (!diary || calendar || !!day) && more ? (
            <Btn
              label="More"
              on={() =>
                run(async () => {
                  const rows = await list(
                    day ? { ...f, from: day, to: day } : f,
                    60,
                    data!.rows.length,
                  );
                  if (
                    !queryGate.current.current(queryToken) ||
                    currentData.current !== data
                  )
                    return;
                  change((current) =>
                    current && current === data
                      ? { ...current, rows: [...current.rows, ...rows] }
                      : current,
                  );
                  hasMore(rows.length === 60);
                }, true)
              }
            />
          ) : null}
          {reports && data && !error && (
            <Btn
              label="Done reviewing"
              on={() => finishReport(() => go("Home"))}
            />
          )}
        </View>
      }
    />
  );
}
