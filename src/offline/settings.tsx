import { Profile } from "./classic";
import { AdPrivacyChoices } from "./ads";
import { ImageBackground } from "react-native";
import MaterialIcon from "react-native-vector-icons/MaterialCommunityIcons";
import { PIN, device } from "./privacy";
import React, { useState, useEffect } from "react";
import { Alert, Linking, Share, ScrollView, View } from "react-native";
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
import { backup, pick, decode, replace, recovery, legacy } from "./backup";
import { languages } from "./words";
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
const reminders = ["Work", "Attendance", "Salary", "Payment", "Backup"];
async function schedule(f: Fields, t: (k: string) => string) {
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
  const [hour, minute] = f.time.split(":").map(Number);
  await N.setNotificationChannelAsync("diary", {
    name: "Daily Work",
    importance: N.AndroidImportance.DEFAULT,
  });
  if (!(await N.requestPermissionsAsync()).granted) throw Error("Reminders");
  const old = await N.getAllScheduledNotificationsAsync();
  const added: string[] = [];
  try {
    for (const key of active) {
      const monthly = key === "Salary" || key === "Payment";
      const days = monthly
        ? [0]
        : key === "Backup"
          ? [Number(f.off)]
          : weekdays.map((_, i) => i).filter((i) => f["skip" + i] !== "1");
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
  await Promise.all(
    old.map((r) => N.cancelScheduledNotificationAsync(r.identifier)),
  );
}
export function Setup({ first = false }: { first?: boolean }) {
  const { p, t, c, run, update, dirty } = useApp();
  const [s, step] = useState(first ? 0 : 3);
  const [q, search] = useState("");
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
      label="Language"
      items={Object.keys(languages)}
      labels={Object.values(languages)}
      value={p.lang}
      set={(lang) => {
        set({ ...f, lang });
        update({ ...p, lang });
      }}
    />
  );
  const submit = () =>
    run(async () => {
      const { company, opening, sign, ...settings } = f;
      if (f.goal) asCash(f.goal);
      if (f.rate && !/^\d{1,11}(\.\d{1,6})?$/.test(f.rate))
        throw Error("Check values");
      if (f.job === "Custom" && !f.custom?.trim()) throw Error("Check values");
      const base = { ...settings, ready: "1" };
      if (first) {
        const id = company.trim() ? randomUUID() : "personal";
        await saveEmployer(
          { id, name: company.trim(), details: "", archived: 0 },
          opening
            ? make("Opening", id, dayKey(), "", { amount: opening, sign })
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
    <Options
      label="Currency"
      items={["INR", "USD", "GBP", "EUR"]}
      value={f.currency}
      set={(currency) => change({ currency })}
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
  return (
    <ImageBackground
      style={{ flex: 1 }}
      source={require("../../assets/images/auth-bg.png")}
    >
      <ScrollView
        style={{
          backgroundColor:
            c.ink === "#FFFFFF"
              ? "rgba(15,23,36,0.87)"
              : "rgba(244,242,255,0.93)",
        }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 22, gap: 20, flexGrow: 1 }}
      >
        <Row>
          <MaterialIcon name="diamond-stone" size={28} color={c.blue} />
          <Fill>
            <Txt bold size={18}>
              Daily Work
            </Txt>
          </Fill>
          <Txt color={c.dim}>{s + 1} / 4</Txt>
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
                paddingVertical: 44,
                gap: 16,
                backgroundColor: c.soft,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: c.line,
              }}
            >
              <MaterialIcon name="briefcase-check" color={c.blue} size={70} />
              <Txt size={25} center bold>
                {t("Your work, in one place")}
              </Txt>
              <Txt center color={c.dim}>
                {t("Track earnings and payments offline")}
              </Txt>
            </View>
            {languagesUI}
          </>
        )}
        {s === 1 && (
          <>
            <Head label="Occupation" />
            <Input label="Search" value={q} set={search} />
            <Row wrap>
              {jobs.map((job, i) =>
                t(job).toLowerCase().includes(q.toLowerCase()) ? (
                  <View key={job} style={{ width: "48%" }}>
                    <Btn
                      icon={icons[i]}
                      active={f.job === job}
                      label={job}
                      on={() => change({ job, method: suggested(job) })}
                    />
                  </View>
                ) : null,
              )}
            </Row>
            {f.job === "Custom" && field("custom", "Occupation")}
          </>
        )}
        {s === 2 && (
          <>
            <Head label="How do you earn?" />
            <Options
              grid
              items={methods}
              value={f.method}
              set={(method) => change({ method })}
            />
            {field("rate", "Rate", true)}
            <Card>
              <Line
                label={f.method}
                value={
                  ["Salary", "Fixed"].includes(f.method)
                    ? f.rate || "500"
                    : "2 × " +
                      (f.rate || "50") +
                      " = " +
                      Number(f.rate || 50) * 2
                }
              />
            </Card>
          </>
        )}
        {s === 3 && (
          <>
            <Head label="Details" />
            {field("name", "Name")}
            {field("company", "Employer")}
            {field("opening", "Opening", true)}
            <Options
              items={["Outstanding", "Advance"]}
              value={f.sign}
              set={(sign) => change({ sign })}
            />
            {currency}
          </>
        )}
        <View style={{ flex: 1 }} />
        <Row>
          {s > 0 && <Btn label="Back" on={() => step(s - 1)} />}
          <Fill>
            <Btn
              primary
              label={s === 3 ? "Get started" : "Continue"}
              disabled={s === 1 && f.job === "Custom" && !f.custom?.trim()}
              on={s === 3 ? submit : () => step(s + 1)}
            />
          </Fill>
        </Row>
      </ScrollView>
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
  const { p, t, run, rev } = useApp();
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
      if (!raw) return;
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
      confirm(
        t,
        "Replace all entries?",
        () =>
          run(async () => {
            await replace(s);
            await N.cancelAllScheduledNotificationsAsync();
          }),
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
      </Card>
      <Btn
        danger
        label="Clear local diary"
        on={() =>
          confirm(
            t,
            "Clear local diary",
            () =>
              run(async () => {
                await replace();
                await N.cancelAllScheduledNotificationsAsync();
              }),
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
            run(async () => {
              await schedule(f, t);
              await setPrefs(f);
            })
          }
        />
      </>
    );
  if (page === "PIN") return <PIN />;
  if (page === "Help")
    return (
      <>
        <Head label="Daily Work 3.1.5" />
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
        items={Object.keys(languages)}
        labels={Object.values(languages)}
        value={p.lang}
        set={(lang) => run(() => setPrefs({ ...p, lang }))}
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
