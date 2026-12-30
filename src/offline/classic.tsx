import React, { useState } from "react";
import {
  View,
  Pressable,
  Text,
  ScrollView,
  Modal,
  useWindowDimensions,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { useTranslation } from "react-i18next";
import { format, parseISO, differenceInCalendarDays } from "date-fns";
import { enUS, es, fr, hi, gu } from "date-fns/locale";
import MonthYearPickerModal from "../components/work/MonthYearPickerModal";
import { useApp, Row, Fill, Txt, Card, Btn, Line } from "./ui";
import { Entry, timeline } from "./ledger";
import theme from "../styles/dashboard";
import { languages } from "./words";
import { AdPrivacyChoices, RewardOption } from "./ads";

const purple = theme.colors.primary;
const accent = ["#6C5CE7", "#00D9A3", "#FFB800", "#74B9FF"];
function useDateLabel() {
  const { p } = useApp();
  const locale = p.lang === "gu" ? gu : p.lang === "hi" ? hi : p.lang === "es" ? es : p.lang === "fr" ? fr : enUS;
  return (date: Date, pattern: string) => format(date, pattern, { locale });
}
export function MonthBar({
  start,
  onChange,
  year = false,
}: {
  start: Date;
  onChange: (v: Date) => void;
  year?: boolean;
}) {
  const { c, t } = useApp(),
    label = useDateLabel();
  const [visible, set] = useState(false);
  function step(n: number) {
    onChange(
      new Date(start.getFullYear(), start.getMonth() + n * (year ? 12 : 1), 1),
    );
  }
  return (
    <LinearGradient
      colors={["rgba(108,92,231,0.18)", c.card]}
      style={{
        borderRadius: 16,
        padding: 5,
        borderColor: c.line,
        borderWidth: 1,
      }}
    >
      <Row>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="‹"
          onPress={() => step(-1)}
          style={{ padding: 11 }}
        >
          <Icon name="chevron-left" size={26} color={c.ink} />
        </Pressable>
        <Fill>
          <Pressable
            accessibilityRole="button"
            onPress={() => set(true)}
            style={{
              alignItems: "center",
              minHeight: 48,
              justifyContent: "center",
            }}
          >
            <Row>
              <Icon name="calendar-month" size={20} color={c.blue} />
              <Txt bold size={16}>
                {label(start, year ? "yyyy" : "MMMM yyyy")}
              </Txt>
              <Icon name="chevron-down" size={18} color={c.dim} />
            </Row>
          </Pressable>
        </Fill>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="›"
          onPress={() => step(1)}
          style={{ padding: 11 }}
        >
          <Icon name="chevron-right" size={26} color={c.ink} />
        </Pressable>
      </Row>
      {visible && (
        <MonthYearPickerModal
          visible
          selectedDate={start}
          onClose={() => set(false)}
          onSelect={(d) => {
            set(false);
            onChange(d);
          }}
        />
      )}
    </LinearGradient>
  );
}
export function Action({
  label,
  icon,
  on,
  primary = false,
  active = false,
}: {
  label: string;
  icon: string;
  on: () => void;
  primary?: boolean;
  active?: boolean;
}) {
  const { t, c } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(label)}
      onPress={on}
      style={({ pressed }) => ({
        opacity: pressed ? 0.65 : 1,
        paddingHorizontal: 12,
        minHeight: 44,
        borderRadius: 22,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        backgroundColor: primary ? purple : active ? c.soft : c.card,
        borderWidth: 1,
        borderColor: primary ? purple : active ? c.blue : c.line,
        flexShrink: 1,
      })}
    >
      <Icon name={icon} size={19} color={primary ? "white" : c.blue} />
      <Txt bold size={13} color={primary ? "white" : c.ink}>
        {t(label)}
      </Txt>
    </Pressable>
  );
}
export function Wallet({ amount }: { amount: number }) {
  const { money, c, p, t: word } = useApp(),
    { t } = useTranslation();
  return (
    <LinearGradient
      colors={["rgba(108,92,231,0.28)", c.card]}
      style={{
        padding: 16,
        borderWidth: 1,
        borderColor: c.line,
        borderRadius: 16,
      }}
    >
      <Row>
        <Fill>
          <Txt color={c.dim} size={13}>
            {amount < 0 ? word("Advance") : t("work.overallRemaining")}
          </Txt>
          <Txt bold size={27}>
            {p.hidden === "1" ? "••••" : money(Math.abs(amount))}
          </Txt>
          <Txt color={c.dim} size={11}>
            {t("work.basedOnAllWork")}
          </Txt>
        </Fill>
        <View
          style={{ padding: 12, borderRadius: 30, backgroundColor: c.soft }}
        >
          <Icon name="wallet-outline" size={30} color={c.blue} />
        </View>
      </Row>
    </LinearGradient>
  );
}
export function PaymentItem({ e }: { e: Entry }) {
  const { t, c, money, open, employers } = useApp(),
    d = JSON.parse(e.data),
    label = useDateLabel();
  const icon =
    (
      {
        Cash: "cash-multiple",
        UPI: "qrcode-scan",
        Bank: "bank",
        Cheque: "checkbook",
      } as Record<string, string>
    )[d.channel] || "credit-card";
  const color =
    d.type === "Advance"
      ? accent[3]
      : d.type === "Partial"
        ? accent[2]
        : accent[1];
  const employer = employers.find((x) => x.id === e.employer)?.name;
  return (
    <Pressable
      onPress={() => open({ page: "Payment", row: e })}
      accessibilityRole="button"
      style={{
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.card,
        padding: 12,
        borderRadius: 12,
        marginBottom: 12,
      }}
    >
      <Row>
        <View
          style={{
            height: 44,
            width: 44,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: color + "22",
            borderRadius: 22,
          }}
        >
          <Icon name={icon} color={color} size={22} />
        </View>
        <Fill>
          <Txt bold>{t(d.type)}</Txt>
          <Txt color={c.dim} size={12}>
            {label(parseISO(e.date), "dd MMM yyyy")}
          </Txt>
          {!!employer && (
            <Txt color={c.dim} size={12}>
              {employer}
            </Txt>
          )}
          {!!d.note && <Txt size={12}>{d.note}</Txt>}
        </Fill>
        <View style={{ maxWidth: "44%", gap: 6, alignItems: "flex-end" }}>
          <Txt bold size={17}>
            {money(e.value)}
          </Txt>
          <View
            style={{
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 6,
              backgroundColor: color + "20",
            }}
          >
            <Txt bold color={c.ink === "#FFFFFF" ? color : c.ink} size={11}>
              {t(d.channel)}
            </Txt>
          </View>
        </View>
      </Row>
    </Pressable>
  );
}
type Days = Awaited<ReturnType<typeof timeline>>;
export function WorkTable({
  rows,
  selected,
  choose,
  unit,
  children,
}: {
  rows: Days;
  selected: string;
  choose: (v: string) => void;
  unit: string;
  children: React.ReactNode;
}) {
  const { c, money, t } = useApp(),
    { t: tr } = useTranslation(),
    label = useDateLabel();
  const { width, fontScale } = useWindowDimensions();
  const scale = Math.max(fontScale, (width - 34) / 356);
  const widths = [60, 62, 44, 61, 59, 70].map((w) => w * scale);
  const cell = (v: string, i: number, color = c.ink) => (
    <View key={i} style={{ width: widths[i], paddingHorizontal: 4 }}>
      <Txt bold size={11} center color={color}>
        {v}
      </Txt>
    </View>
  );
  const line = (values: string[], header = false) => (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        minHeight: 43,
        backgroundColor: header ? c.soft : c.card,
      }}
    >
      {values.map((v, i) =>
        cell(
          v,
          i,
          header ? c.dim : i === 3 ? c.green : i === 4 ? c.red : c.ink,
        ),
      )}
    </View>
  );
  const net = rows.reduce((n, r) => n + r.amount - r.paid + r.opening, 0);
  return (
    <View style={{ gap: 10 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        persistentScrollbar
        style={{ borderRadius: 13, borderColor: c.line, borderWidth: 1 }}
      >
        <View style={{ backgroundColor: c.card }}>
          {line(
            [
              tr("work.date"),
              unit,
              tr("work.rate"),
              tr("work.earned"),
              tr("work.paid"),
              tr("work.balance"),
            ],
            true,
          )}
          {rows.map((d, i) => {
            const balance = d.amount - d.paid + d.opening;
            return (
              <Pressable
                key={d.date}
                accessibilityRole="button"
                accessibilityState={{ expanded: d.date === selected }}
                onPress={() => choose(selected === d.date ? "" : d.date)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  minHeight: 55,
                  backgroundColor:
                    d.date === selected
                      ? c.soft
                      : i % 2
                        ? "rgba(108,92,231,0.07)"
                        : c.card,
                  borderTopWidth: 1,
                  borderColor: c.line,
                }}
              >
                <View style={{ width: widths[0], alignItems: "center" }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Icon
                      name={d.date === selected ? "chevron-up" : "chevron-down"}
                      color={c.blue}
                      size={17}
                    />
                    <Txt bold size={13}>
                      {label(parseISO(d.date), "dd")}
                    </Txt>
                  </View>
                  <Txt size={10} color={c.dim}>
                    {label(parseISO(d.date), "EEE")} · {d.records}
                  </Txt>
                </View>
                {cell(
                  d.units === 1 && d.qty
                    ? String(Number(d.qty.toFixed(5))) + " " + t(d.unit)
                    : "—",
                  1,
                )}
                {cell(d.rate || "—", 2, c.dim)}
                {cell(money(d.amount), 3, c.green)}
                {cell(money(d.paid), 4, c.red)}
                {cell(money(balance), 5, balance < 0 ? c.red : c.green)}
              </Pressable>
            );
          })}
          {line([
            tr("work.monthlyTotal"),
            "",
            "",
            money(rows.reduce((n, r) => n + r.amount, 0)),
            money(rows.reduce((n, r) => n + r.paid, 0)),
            money(net),
          ])}
        </View>
      </ScrollView>
      {selected && (
        <Line
          label={label(parseISO(selected), "dd MMM yyyy")}
          value={t("Details")}
        />
      )}
      {children}
    </View>
  );
}
export function Metrics({
  from,
  to,
  entries,
  earned,
  remaining,
}: {
  from: string;
  to: string;
  entries: number;
  earned: number;
  remaining: number;
}) {
  const { c, money, t: word } = useApp(),
    { t } = useTranslation();
  const days = differenceInCalendarDays(parseISO(to), parseISO(from)) + 1;
  const cards = [
    [
      "calendar-today",
      t("reports.statistics.dailyAvg"),
      money(Math.round(earned / days)),
      "",
    ],
    [
      "briefcase",
      t("reports.statistics.totalEntries"),
      String(entries),
      money(earned),
    ],
    [
      "calendar-range",
      t("reports.statistics.period"),
      String(days),
      t("reports.statistics.days"),
    ],
  ];
  return (
    <View style={{ gap: 12 }}>
      <Row>
        {cards.map(([icon, name, value, sub], i) => (
          <LinearGradient
            key={icon}
            colors={[accent[i] + "25", accent[i] + "08"]}
            style={{
              flex: 1,
              alignSelf: "stretch",
              alignItems: "center",
              gap: 6,
              paddingVertical: 14,
              paddingHorizontal: 4,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: c.line,
            }}
          >
            <View
              style={{
                backgroundColor: accent[i],
                padding: 9,
                borderRadius: 20,
              }}
            >
              <Icon name={icon} size={20} color="white" />
            </View>
            <Txt bold center size={15}>
              {value}
            </Txt>
            {!!sub && <Txt center size={12}>{sub}</Txt>}
            <Txt color={c.dim} center size={11}>
              {name}
            </Txt>
          </LinearGradient>
        ))}
      </Row>
      <Row>
        {[earned, remaining].map((n, i) => (
          <LinearGradient
            key={i}
            colors={[accent[i] + "28", accent[i] + "09"]}
            style={{
              flex: 1,
              alignSelf: "stretch",
              padding: 12,
              gap: 8,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: c.line,
            }}
          >
            <Row>
              <Icon
                name={i ? "wallet" : "cash-multiple"}
                color={i ? c.green : c.blue}
                size={22}
              />
              <Txt size={12} color={c.dim}>
                {i && n < 0
                  ? word("Advance")
                  : t(
                      i
                        ? "reports.financial.availableBalance"
                        : "reports.financial.totalEarnings",
                    )}
              </Txt>
            </Row>
            <Txt bold size={19}>
              {money(i ? Math.abs(n) : n)}
            </Txt>
          </LinearGradient>
        ))}
      </Row>
    </View>
  );
}
export function Profile({ toggleLock }: { toggleLock: () => void }) {
  const { p, c, open, t } = useApp(),
    { t: tr } = useTranslation();
  const name = p.name || t(p.job === "Custom" ? p.custom : p.job);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x.slice(0, 1))
    .join("")
    .toUpperCase();
  const group = (label: string, items: string[][]) => (
    <View
      style={{
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.card,
        borderRadius: 16,
        overflow: "hidden",
      }}
    >
      <View style={{ padding: 16 }}>
        <Txt bold size={18}>
          {label}
        </Txt>
      </View>
      {items.map(([page, icon, title, sub]) => (
        <Pressable
          key={page}
          accessibilityRole="button"
          onPress={page === "Device lock" ? toggleLock : () => open({ page })}
          style={{ borderTopWidth: 1, borderColor: c.line, padding: 14 }}
        >
          <Row>
            <View
              style={{ padding: 10, borderRadius: 12, backgroundColor: c.soft }}
            >
              <Icon name={icon} color={c.blue} size={22} />
            </View>
            <Fill>
              <Txt bold>{title || t(page)}</Txt>
              {!!sub && (
                <Txt color={c.dim} size={12}>
                  {sub}
                </Txt>
              )}
            </Fill>
            <Icon name="chevron-right" size={23} color={c.dim} />
          </Row>
        </Pressable>
      ))}
    </View>
  );
  return (
    <>
      <Card>
        <View style={{ alignItems: "center", gap: 8, padding: 4 }}>
          <View
            style={{
              width: 100,
              height: 100,
              backgroundColor: purple,
              borderRadius: 50,
              borderColor: c.bg,
              borderWidth: 4,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {p.name ? (
              <Txt bold color="white" size={34}>
                {initials}
              </Txt>
            ) : (
              <Icon name="account" color="white" size={50} />
            )}
          </View>
          <Txt size={23} center bold>
            {name}
          </Txt>
          <Txt color={c.dim}>
            {t(p.job === "Custom" ? p.custom : p.job)} · {t(p.method)}
          </Txt>
        </View>
      </Card>
      <RewardOption />
      {group(tr("profile.accountSettings"), [
        [
          "Details",
          "account-edit",
          tr("profile.editProfile"),
          tr("profile.updateInfo"),
        ],
        ["Language", "translate", tr("profile.language"), languages[p.lang]],
        ["Employers", "office-building"],
        ["Templates", "bookmark-multiple-outline"],
        ["Reminders", "bell-outline"],
      ])}
      {group(t("Privacy"), [
        ["Backup and restore", "database-sync"],
        ["PIN", "key-outline"],
        [
          "Device lock",
          "fingerprint",
          "",
          t("Device lock limits access. The database is not encrypted."),
        ],
      ])}
      <AdPrivacyChoices />
      {group(tr("profile.support"), [
        [
          "Help",
          "help-circle-outline",
          tr("profile.helpCenter"),
          "Daily Work " + require("../../app.json").expo.version,
        ],
      ])}
    </>
  );
}
