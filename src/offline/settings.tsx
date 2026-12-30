import {
  reminders,
  reconcileReminders,
  validateReminderSettings,
} from "./reminders";
import { Profile } from "./classic";
import { AdPrivacyChoices } from "./ads";
import { ImageBackground } from "react-native";
import MaterialIcon from "react-native-vector-icons/MaterialCommunityIcons";
import { PIN, device } from "./privacy";
import React, { useState, useEffect, useRef } from "react";
import {
  Alert,
  Keyboard,
  Linking,
  Share,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import Icon from "react-native-vector-icons/Feather";
import * as Local from "expo-local-authentication";
import * as Secure from "expo-secure-store";
import * as N from "expo-notifications";
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
import { randomUUID } from "expo-crypto";
import {
  Fields,
  asCash,
  dayKey,
  jobs,
  suggested,
  kinds,
  methods,
} from "./money";
import {
  database,
  make,
  saveEmployer,
  totals,
  remove,
  save,
  setPrefs,
} from "./ledger";
import {
  backup,
  pick,
  decode,
  replace,
  recovery,
  legacy,
  finishRecoveryCleanup,
} from "./backup";
import { languages } from "./words";
import { currencyDigits, preferredLanguage, readDeviceLocale, readDeviceLocales, numberLocale } from "./locale";
import { occupation, weekdays } from "./form";
import {
  Btn,
  Input,
  Options,
  Card,
  Line,
  Txt,
  Row,
  Fill,
  Head,
  confirm,
  useApp,
} from "./ui";
export async function authenticate(label: string) {
  return device(label);
}
const commonCurrencies = [
  "USD", "EUR", "GBP", "INR", "CAD", "AUD", "NZD", "JPY", "CNY",
  "KRW", "SGD", "HKD", "AED", "SAR", "QAR", "KWD", "BHD", "OMR",
  "ZAR", "NGN", "KES", "EGP", "GHS", "BRL", "MXN", "ARS", "CLP",
  "COP", "CHF", "SEK", "NOK", "DKK", "PLN", "TRY", "IDR", "MYR",
  "THB", "PHP", "VND", "BDT", "PKR", "LKR", "NPR",
];
function CurrencyChoice({
  value,
  set,
  locked = false,
  hint,
}: {
  value: string;
  set: (currency: string) => void;
  locked?: boolean;
  hint: string;
}) {
  const { t, c } = useApp();
  const [editing, show] = useState(false);
  const [query, search] = useState("");
  const code = query.trim().toUpperCase();
  const options = [...new Set([value, ...commonCurrencies, code])]
    .filter((currency) => currencyDigits(currency) !== null)
    .filter((currency) => !code || currency.includes(code))
    .slice(0, 18);
  const displayLocale = numberLocale(readDeviceLocale());
  const labels = options.map((currency) => {
    try {
      const symbol = new Intl.NumberFormat(displayLocale, {
        style: "currency",
        currency,
      }).formatToParts(0).find((part) => part.type === "currency")?.value;
      return symbol && symbol !== currency ? `${currency} · ${symbol}` : currency;
    } catch {
      return currency;
    }
  });
  return (
    <Card>
      <Row>
        <Fill>
          <Txt bold>{t("Currency")} · {value}</Txt>
          <Txt color={c.dim} size={13}>
            {t(hint)}
          </Txt>
        </Fill>
        {!locked && <Btn label="Change" on={() => show(!editing)} />}
      </Row>
      {locked && (
        <Txt color={c.dim} size={13}>
          {t("Currency cannot change after entries are saved. A new currency does not convert old amounts.")}
        </Txt>
      )}
      {editing && !locked && (
        <>
          <Input label="Currency code" value={query} set={search} />
          <Options grid items={options} labels={labels} value={value} set={(currency) => {
            set(currency);
            show(false);
            search("");
          }} />
          {code.length === 3 && currencyDigits(code) === null && (
            <Txt color={c.red} size={13}>{t("Enter a valid three-letter currency code.")}</Txt>
          )}
        </>
      )}
    </Card>
  );
}
export function Setup({ first = false }: { first?: boolean }) {
  const { p, t, c, run, update, dirty } = useApp();
  const { width, fontScale } = useWindowDimensions();
  const scroll = useRef<ScrollView>(null);
  const [s, step] = useState(first ? 0 : 3);
  const [jobChosen, chooseJob] = useState(false);
  const [q, search] = useState("");
  const [hasEntries, setHasEntries] = useState(!first);
  const phoneLanguage = preferredLanguage(readDeviceLocales());
  useEffect(() => {
    if (first) return;
    database()
      .then((db) => db.getFirstAsync("SELECT 1 FROM entries LIMIT 1"))
      .then((row) => setHasEntries(!!row))
      .catch(() => {});
  }, [first]);
  const [f, set] = useState<Fields>({
    ...p,
    company: "",
    opening: "",
    sign: "Outstanding",
  });
  const change = (v: Fields) => {
    dirty.current = true;
    set({ ...f, ...v });
  };
  const moveStep = (next: number) => {
    Keyboard.dismiss();
    step(next);
    requestAnimationFrame(() => scroll.current?.scrollTo({ y: 0, animated: false }));
  };
  const field = (key: string, label: string, numeric = false) => (
    <Input
      label={label}
      numeric={numeric}
      value={f[key]}
      set={(v) => change({ [key]: v })}
    />
  );
  const languagesUI = (
    <Options
      grid
      label={first ? "Choose your language" : "Language"}
      items={["auto", ...Object.keys(languages)]}
      labels={[`${t("Phone language")} (${languages[phoneLanguage]})`, ...Object.values(languages)]}
      value={p.langMode === "auto" ? "auto" : p.lang}
      set={(choice) => {
        const langMode = choice === "auto" ? "auto" : "manual";
        const lang = choice === "auto" ? phoneLanguage : choice;
        set({ ...f, lang, langMode });
        update({ ...p, lang, langMode });
      }}
    />
  );
  const submit = () =>
    run(async () => {
      const { company, opening, sign, ...settings } = f;
      if (currencyDigits(f.currency) === null) throw Error("Currency");
      if (f.goal) asCash(f.goal, f.currency);
      if (f.rate && !/^\d{1,11}(\.\d{1,6})?$/.test(f.rate))
        throw Error("Check values");
      if (f.job === "Custom" && !f.custom?.trim()) throw Error("Check values");
      const base = { ...settings, ready: "1" };
      if (first) {
        const id = company.trim() ? randomUUID() : "personal";
        await saveEmployer(
          { id, name: company.trim(), details: "", archived: 0 },
          opening
            ? make("Opening", id, dayKey(), "", { amount: opening, sign, currency: f.currency })
            : undefined,
          { ...base, employer: id },
        );
      } else {
        if (
          f.currency !== p.currency &&
          (await (
            await database()
          ).getFirstAsync("SELECT 1 FROM entries LIMIT 1"))
        )
          throw Error("Currency");
        await setPrefs(base);
      }
    });
  const currency = (
    <CurrencyChoice
      value={f.currency}
      set={(currency) => change({ currency })}
      locked={!first && hasEntries}
      hint={first
        ? currencyDigits((readDeviceLocale().currencyCode || "").toUpperCase()) !== null
          ? "Suggested from your phone region. Check before saving work."
          : "Choose your currency before saving work."
        : "Saved currency for this diary."}
    />
  );
  if (!first)
    return (
      <>
        {languagesUI}
        {field("name", "Name")}
        {occupation(f.job, f.method, change)}
        {f.job === "Custom" && field("custom", "Occupation")}
        {field("rate", "Rate", true)}
        {currency}
        {field("goal", "Monthly goal", true)}
        <Options
          label="Theme"
          items={["Auto", "Light", "Dark"]}
          value={f.theme}
          set={(theme) => change({ theme, chosenTheme: "1" })}
        />
        <Options
          label="Weekly off"
          items={weekdays.map((_, i) => String(i))}
          labels={weekdays}
          value={f.off}
          set={(off) => change({ off })}
        />
        {["attendance", "expenses", "advanced"].map((k, i) => (
          <Btn
            key={k}
            icon={f[k] ? "check-square" : "square"}
            label={["Attendance", "Expense", "Insights"][i]}
            on={() => change({ [k]: f[k] ? "" : "1" })}
          />
        ))}
        <Btn label="Save" primary on={submit} />
      </>
    );
  const icons = [
    "hexagon",
    "scissors",
    "package",
    "home",
    "tool",
    "users",
    "tool",
    "droplet",
    "zap",
    "edit-3",
    "truck",
    "scissors",
    "settings",
    "sun",
    "box",
    "shopping-bag",
    "briefcase",
    "monitor",
    "grid",
    "plus",
  ];
  const matchingJobs = jobs.filter((job) =>
    t(job).toLowerCase().includes(q.trim().toLowerCase()),
  );
  const compact = width < 390 || fontScale > 1.2;
  const rateValid = !f.rate || /^\d{1,11}(\.\d{1,6})?$/.test(f.rate);
  const methodHelp: Record<string, string> = {
    Piece: "Paid for each piece you finish.",
    Day: "Paid for each day you work.",
    Hour: "Paid for each hour you work.",
    Job: "Paid for each job you finish.",
    Unit: "Paid for each unit you make.",
    Salary: "Paid a monthly salary.",
    Fixed: "Paid one amount for the work.",
  };
  const setupSurface =
    c.ink === "#FFFFFF" ? "rgba(15,23,36,0.94)" : "rgba(244,242,255,0.97)";
  return (
    <ImageBackground
      style={{ flex: 1 }}
      source={require("../../assets/images/auth-bg.png")}
    >
      <ScrollView
        ref={scroll}
        keyboardDismissMode="on-drag"
        style={{ flex: 1, backgroundColor: setupSurface }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: compact ? 16 : 22,
          paddingBottom: 30,
          gap: 18,
          flexGrow: 1,
        }}
      >
        <Row>
          <MaterialIcon name="diamond-stone" size={28} color={c.blue} />
          <Fill>
            <Txt bold size={18}>
              Daily Work
            </Txt>
          </Fill>
          <Txt color={c.dim}>{t("Step")} {s + 1} / 4</Txt>
        </Row>
        <Row>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={{
                height: 5,
                borderRadius: 4,
                backgroundColor: i <= s ? c.blue : c.line,
                flex: 1,
              }}
            />
          ))}
        </Row>
        {s === 0 && (
          <>
            <View
              style={{
                alignItems: "center",
                paddingVertical: compact ? 24 : 40,
                paddingHorizontal: 16,
                gap: 16,
                backgroundColor: c.soft,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: c.line,
              }}
            >
              <MaterialIcon name="briefcase-check" color={c.blue} size={compact ? 50 : 64} />
              <Txt size={compact ? 21 : 24} center bold>
                {t("Your work, in one place")}
              </Txt>
              <Txt center color={c.dim}>
                {t("Track earnings and payments offline")}
              </Txt>
            </View>
            <Txt center color={c.dim}>
              {t("Start in four easy steps. You can change these choices later.")}
            </Txt>
            {languagesUI}
            <Txt center color={c.dim} size={13}>
              {t("Auto uses a supported phone language. Other languages use English for now.")}
            </Txt>
            {currency}
          </>
        )}
        {s === 1 && (
          <>
            <Head label="Occupation" />
            <Txt color={c.dim}>{t("What work do you do? Choose one.")}</Txt>
            <Input label="Search" value={q} set={search} />
            <Row wrap>
              {matchingJobs.map((job) => {
                const i = jobs.indexOf(job);
                return (
                  <View key={job} style={{ width: compact ? "100%" : "48%" }}>
                    <Btn
                      icon={icons[i]}
                      active={jobChosen && f.job === job}
                      label={job}
                      on={() => {
                        chooseJob(true);
                        change({ job, method: suggested(job), rate: "" });
                      }}
                    />
                  </View>
                );
              })}
            </Row>
            {matchingJobs.length === 0 && (
              <Card>
                <Txt color={c.dim}>
                  {t("No matching work. Clear search to see all work types.")}
                </Txt>
                <Btn label="Show all work types" on={() => search("")} />
              </Card>
            )}
            {f.job === "Custom" && field("custom", "Occupation")}
          </>
        )}
        {s === 2 && (
          <>
            <Head label="How do you earn?" />
            <Txt color={c.dim}>{t("Choose how your pay is calculated.")}</Txt>
            <Options
              grid
              items={methods}
              value={f.method}
              set={(method) => change({ method, rate: "" })}
            />
            <Card>
              <Txt>{t(methodHelp[f.method] || "Paid one amount for the work.")}</Txt>
            </Card>
            {field("rate", "Your usual rate (optional)", true)}
            <Txt color={rateValid ? c.dim : c.red}>
              {t(rateValid
                ? "You can change the rate when you add work. Leave this empty if you do not know it yet."
                : "Enter a valid rate or leave it empty.")}
            </Txt>
          </>
        )}
        {s === 3 && (
          <>
            <Head label="Details" />
            <Txt color={c.dim}>
              {t("These details are optional. You can add them later.")}
            </Txt>
            {field("name", "Your name (optional)")}
            {field("company", "Who gives you work? (optional)")}
            {field("opening", "Past balance (optional)", true)}
            <Txt color={c.dim}>
              {t("Enter a past balance only if you already have money to receive or an advance to repay.")}
            </Txt>
            {!!f.opening && (
              <Options
                grid
                label="This past balance is"
                items={["Outstanding", "Advance"]}
                value={f.sign}
                set={(sign) => change({ sign })}
              />
            )}
            <Txt color={c.dim}>
              {t("Your work is saved on this phone. You do not need an account or internet.")}
            </Txt>
          </>
        )}
      </ScrollView>
      <View
        style={{
          paddingHorizontal: compact ? 16 : 22,
          paddingTop: 12,
          paddingBottom: 16,
          backgroundColor: setupSurface,
          borderTopWidth: 1,
          borderColor: c.line,
        }}
      >
        <Row>
          {s > 0 && <Btn label="Back" on={() => moveStep(s - 1)} />}
          <Fill>
            <Btn
              primary
              label={s === 3 ? "Get started" : "Continue"}
              disabled={(s === 1 && (!jobChosen || (f.job === "Custom" && !f.custom?.trim()))) || (s === 2 && !rateValid)}
              on={s === 3 ? submit : () => moveStep(s + 1)}
            />
          </Fill>
        </Row>
      </View>
    </ImageBackground>
  );
}
function Companies() {
  const { employers, money, t, open, run, p } = useApp();
  const [q, set] = useState(""),
    [amounts, put] = useState<
      Record<string, Awaited<ReturnType<typeof totals>>>
    >({});
  useEffect(() => {
    Promise.all(
      employers.map(async (e) => [e.id, await totals({ employer: e.id })]),
    )
      .then((rows) => put(Object.fromEntries(rows)))
      .catch(() => {});
  }, [employers]);
  return (
    <>
      <Input label="Search" value={q} set={set} />
      <Btn
        label="Employer"
        icon="plus"
        primary
        on={() => open({ page: "Employer" })}
      />
      {employers
        .filter((e) => e.name.toLowerCase().includes(q.toLowerCase()))
        .map((e) => (
          <Card key={e.id}>
            <Head label={e.name || "Personal"} />
            <Txt>{e.details}</Txt>
            {amounts[e.id] && (
              <>
                <Line label="Earned" value={money(amounts[e.id].earned)} />
                <Line label="Received" value={money(amounts[e.id].paid)} />
                <Line
                  label="Outstanding"
                  value={money(amounts[e.id].balance)}
                />
              </>
            )}
            <Row wrap>
              {!e.archived && (
                <Btn label="Work" on={() => open({ page: "Work", id: e.id })} />
              )}
              <Btn
                label="Edit"
                on={() => open({ page: "Employer", id: e.id })}
              />
              {e.id !== "personal" && (
                <Btn
                  label={e.archived ? "Restore" : "Archive"}
                  on={() =>
                    run(() =>
                      saveEmployer(
                        { ...e, archived: 1 - e.archived },
                        undefined,
                        p.employer === e.id
                          ? { ...p, employer: "personal" }
                          : undefined,
                      ),
                    )
                  }
                />
              )}
            </Row>
          </Card>
        ))}
    </>
  );
}
function Backups() {
  const { p, t, run, rev, canInteract } = useApp();
  const [pass, password] = useState(""),
    [last, setLast] = useState("");
  useEffect(() => {
    database()
      .then((db) =>
        db.getFirstAsync<{ stamp: number }>(
          "SELECT stamp FROM backups ORDER BY stamp DESC LIMIT 1",
        ),
      )
      .then((x) => setLast(x ? new Date(x.stamp).toLocaleDateString() : "—"))
      .catch(() => {});
  }, [rev]);
  const restore = (local = false) =>
    run(async () => {
      const raw = local ? await recovery() : await pick();
      if (!raw || !canInteract()) return;
      if (raw.format === "daily-work-legacy-1") {
        if (p.currency !== "INR") throw Error("Currency");
        const rows = legacy(raw, p.employer);
        confirm(
          t,
          "Add",
          () => run(() => save(rows)),
          String(rows.length) + " · " + t("Work") + " / " + t("Payments"),
        );
        return;
      }
      const s = await decode(raw, pass);
      if (!canInteract()) return;
      confirm(
        t,
        "Replace all entries?",
        () =>
          run(
            () => replace(s),
            false,
            async () => {
              await finishRecoveryCleanup();
              await reconcileReminders(t);
            },
          ),
        t("Employers") +
          " " +
          s.companies.length +
          " · " +
          t("Details") +
          " " +
          s.entries.length +
          " · " +
          s.settings.currency,
      );
    }, true);
  return (
    <>
      <Card>
        <Line label="Backup" value={last} />
        <Input secret label="Password" value={pass} set={password} />
        <Txt>{t("Keep your password safe. It cannot be recovered.")}</Txt>
        <Txt>
          {t(
            "Blank password saves readable data. Minimum 8 characters for encryption.",
          )}
        </Txt>
        <Btn
          primary
          label="Backup"
          on={() =>
            run(async () => {
              if (await backup(pass)) Alert.alert(t("Saved"));
            }, true)
          }
        />
        <Btn
          label="Share"
          on={() =>
            run(async () => {
              await backup(pass, true);
            }, true)
          }
        />
        <Btn label="Restore" on={() => restore()} />
        <Btn label="Previous copy" on={() => restore(true)} />
        <Btn
          label="Retry maintenance"
          on={() =>
            run(
              async () => {},
              true,
              async () => {
                await finishRecoveryCleanup();
                await reconcileReminders(t);
              },
            )
          }
        />
        {(p.recoveryCleanupPending === "1" || p.remindersPending === "1") && (
          <Txt>{t("Maintenance is pending. Your saved diary is safe.")}</Txt>
        )}
      </Card>
      <Btn
        danger
        label="Clear local diary"
        on={() =>
          confirm(
            t,
            "Clear local diary",
            () =>
              run(
                () => replace(),
                false,
                async () => {
                  await finishRecoveryCleanup();
                  await reconcileReminders(t);
                },
              ),
            "Back up first. This cannot be undone.",
          )
        }
      />
    </>
  );
}
export function Settings({ page }: { page: string }) {
  const { p, t, run, open, templates } = useApp();
  const [f, set] = useState<Fields>({ time: "19:00", payday: "1", ...p });
  const link = (url: string) =>
    run(async () => {
      await Linking.openURL(url);
    }, true);
  const url =
    "https://play.google.com/store/apps/details?id=com.kmsoftx.dailywork";
  if (page === "Employers") return <Companies />;
  if (page === "Backup and restore") return <Backups />;
  if (page === "Details") return <Setup />;
  if (page === "Templates")
    return (
      <>
        {!templates.length && <Txt>{t("No entries yet")}</Txt>}
        {templates.map((v) => (
          <Card key={v.id}>
            <Head label={v.title} />
            <Line label="Rate" value={JSON.parse(v.data).rate} />
            <Btn
              danger
              label="Delete"
              on={() =>
                confirm(t, "Delete", () => run(() => remove(v.id, true)))
              }
            />
          </Card>
        ))}
      </>
    );
  if (page === "Add")
    return (
      <>
        {kinds
          .filter(
            (k) =>
              !(
                (k === "Expense" && !p.expenses) ||
                (k === "Attendance" && !p.attendance)
              ),
          )
          .map((k) => (
            <Btn label={k} key={k} icon="plus" on={() => open({ page: k })} />
          ))}
      </>
    );
  if (page === "Reminders")
    return (
      <>
        {p.remindersPending === "1" && (
          <Txt>{t("Reminder setup is pending. Save to retry.")}</Txt>
        )}
        {reminders.map((k) => (
          <Btn
            key={k}
            label={k}
            icon={f["notify" + k] ? "check-square" : "square"}
            on={() => set({ ...f, ["notify" + k]: f["notify" + k] ? "" : "1" })}
          />
        ))}
        <Input
          label="Start HH:mm"
          value={f.time}
          set={(time) => set({ ...f, time })}
        />
        <Input
          numeric
          label={t("Salary") + " (1–28)"}
          value={f.payday}
          set={(payday) => set({ ...f, payday })}
        />
        <Row wrap>
          {weekdays.map((w, i) => (
            <Btn
              key={w}
              label={w}
              active={!f["skip" + i]}
              on={() => set({ ...f, ["skip" + i]: f["skip" + i] ? "" : "1" })}
            />
          ))}
        </Row>
        <Btn
          primary
          label="Save"
          on={() =>
            run(
              async () => {
                validateReminderSettings(f);
                await setPrefs({
                  ...f,
                  remindersPending: "1",
                  reminderRevision: randomUUID(),
                });
              },
              false,
              () => reconcileReminders(t, true),
            )
          }
        />
      </>
    );
  if (page === "PIN") return <PIN />;
  if (page === "Help")
    return (
      <>
        <Head label="Daily Work 3.1.19" />
        <Txt>
          {t(
            "Add work to earn. Record only money received as payments. Back up before uninstalling.",
          )}
        </Txt>
        <Btn
          label="Privacy"
          on={() =>
            link("https://sites.google.com/view/dailywork-privacy-policy/home")
          }
        />
        <AdPrivacyChoices />
        <Btn
          label="Terms"
          on={() =>
            link(
              "https://sites.google.com/view/dailywork-terms-and-condition/home",
            )
          }
        />
        <Btn
          label="kmakwana8232@gmail.com"
          on={() => link("mailto:kmakwana8232@gmail.com")}
        />
        <Btn label="Google Play" on={() => link(url)} />
        <Btn label="Share" on={() => Share.share({ message: url })} />
      </>
    );

  if (page === "Language")
    return (
      <Options
        grid
        label="Language"
        items={["auto", ...Object.keys(languages)]}
        labels={[`${t("Phone language")} (${languages[preferredLanguage(readDeviceLocales())]})`, ...Object.values(languages)]}
        value={p.langMode === "auto" ? "auto" : p.lang}
        set={(choice) => run(() => setPrefs({
          ...p,
          langMode: choice === "auto" ? "auto" : "manual",
          lang: choice === "auto" ? preferredLanguage(readDeviceLocales()) : choice,
        }))}
      />
    );
  return (
    <Profile
      toggleLock={() =>
        run(async () => {
          if (!(await authenticate(t("Unlock")))) throw Error("Unlock");
          const enabled = await Secure.getItemAsync("local-lock");
          if (enabled) await Secure.deleteItemAsync("local-lock");
          else await Secure.setItemAsync("local-lock", "on");
          Alert.alert(t("Device lock"), t(enabled ? "Off" : "On"));
        })
      }
    />
  );
}
