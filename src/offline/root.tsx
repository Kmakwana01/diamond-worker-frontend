import AppHeader from "../components/common/AppHeader";
import i18n from "../utils/i18n";
import { protectedDiary, Unlock } from "./privacy";
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  View,
  StatusBar,
  ActivityIndicator,
  AppState,
  useColorScheme,
  Alert,
  BackHandler,
  Modal,
  Keyboard,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/Feather";

import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Provider, useDispatch, useSelector } from "react-redux";
import { Context, Panel, Txt, Btn, Sheet, confirm, palette } from "./ui";
import {
  employers,
  templates,
  prefs,
  initial,
  Employer,
  Template,
  setPrefs,
} from "./ledger";
import { kinds } from "./money";
import { translate } from "./words";
import { Settings, Setup } from "./settings";
import { Form } from "./form";
import { Home } from "./home";
import { Advertising, DiaryBanner } from "./ads";
import { BottomNavigation } from "./navigation";
const nav = createSlice({
  name: "diary",
  initialState: { tab: "Home", rev: 0 },
  reducers: {
    go(s, a: PayloadAction<string>) {
      s.tab = a.payload;
    },
    refresh(s) {
      s.rev++;
    },
  },
});
const store = configureStore({ reducer: nav.reducer });
const tabs = ["Home", "Diary", "Reports", "Payments"];
function Diary() {
  const tab = useSelector((s: ReturnType<typeof store.getState>) => s.tab);
  const rev = useSelector((s: ReturnType<typeof store.getState>) => s.rev);
  const dispatch = useDispatch();
  const [p, settings] = useState(initial);
  const [companies, setCompanies] = useState<Employer[]>([]);
  const [saved, setSaved] = useState<Template[]>([]);
  const [state, status] = useState("loading");
  const [startupPending, setStartupPending] = useState(true);
  const finishStartup = useCallback(() => setStartupPending(false), []);
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  const [panel, show] = useState<Panel>();
  const [busy, working] = useState(false);
  const [workCompletions, completedWork] = useState(0);
  const dirty = useRef(false),
    guard = useRef(false),
    lock = useRef(false);
  const scheme = useColorScheme();
  const dark =
    p.theme === "Dark" ||
    (p.theme === "Auto" && (!p.chosenTheme || scheme === "dark"));
  const c = palette(dark);
  useEffect(() => {
    void i18n.changeLanguage(p.lang);
  }, [p.lang]);
  const t = useMemo(() => translate(p.lang), [p.lang]);
  const formatter = useMemo(
    () =>
      new Intl.NumberFormat(p.lang === "en" ? "en-IN" : p.lang + "-IN", {
        style: "currency",
        currency: p.currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }),
    [p.currency, p.lang],
  );
  const money = (n: number) => formatter.format(n / 100);
  async function reload() {
    const [v, e, s] = await Promise.all([prefs(), employers(), templates()]);
    settings(v);
    setCompanies(e);
    setSaved(s);
    dispatch(nav.actions.refresh());
  }
  async function boot() {
    try {
      lock.current = await protectedDiary();
      await reload();
      status(lock.current ? "locked" : "ready");
    } catch (e) {
      if (__DEV__) console.warn((e as Error).name);
      status("error");
    }
  }
  useEffect(() => {
    boot();
    const sub = AppState.addEventListener("change", (s) => {
      setForeground(s === "active");
      if (s === "background" && lock.current) status("locked");
      if (s === "active") dispatch(nav.actions.refresh());
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    // Neither first-run setup nor unlocking is an app-open placement.
    if (state === "locked" || (state === "ready" && !p.ready))
      setStartupPending(false);
  }, [state, p.ready]);
  const profileParent = useRef(false);
  function close() {
    if (profileParent.current && panel?.page !== "Settings" && p.ready) {
      dirty.current = false;
      profileParent.current = false;
      show({ page: "Settings" });
      return;
    }
    profileParent.current = false;

    dirty.current = false;
    show(undefined);
  }
  function open(s: Panel) {
    const next = () => {
      dirty.current = false;
      if (panel?.page === "Settings") profileParent.current = true;
      show(s);
    };
    if (panel && dirty.current) confirm(t, "Discard changes?", next);
    else next();
  }
  function go(s: string) {
    if (s === "Add") open({ page: "Add" });
    else dispatch(nav.actions.go(s));
  }
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (tab === "Home") return false;
      go("Home");
      return true;
    });
    return () => back.remove();
  }, [tab]);
  async function run(fn: () => Promise<void>, stay = false) {
    if (guard.current) return;
    guard.current = true;
    working(true);
    try {
      await fn();
      lock.current = await protectedDiary();
      await reload();
      const newWork = panel?.page === "Work" && (!panel.row || !!panel.copy);
      if (newWork) completedWork((n) => n + 1);
      if (!stay) close();
    } catch (err) {
      const msg = (err as Error).message || "";
      const key = /UNIQUE|Duplicate/.test(msg)
        ? "Duplicate"
        : [
              "Check values",
              "Use 6–12 digits for your PIN.",
              "The PINs do not match.",
              "Set up a screen lock in Android Settings first.",
              "Currency",
              "Unlock",
              "Password",
              "Reminders",
              "No entries yet",
            ].includes(msg)
          ? msg
          : "Try again";
      Alert.alert(
        t(key),
        key === "Duplicate"
          ? t("Use a different date or remove the existing record.")
          : "",
      );
    } finally {
      guard.current = false;
      working(false);
    }
  }
  const update = (v: typeof p) => {
    void run(() => setPrefs(v), true);
  };
  function finishUnlock() {
    Keyboard.dismiss();
    requestAnimationFrame(() => status("ready"));
  }
  return (
    <Context.Provider
      value={{
        p,
        c,
        t,
        money,
        employers: companies,
        templates: saved,
        open,
        close,
        run,
        update,
        dirty,
        rev,
        busy,
      }}
    >
      <Advertising
        startupPending={startupPending}
        onStartupComplete={finishStartup}
        workCompletions={workCompletions}
        interactive={state === "ready" && !!p.ready && foreground && !busy}
        eligible={
          state === "ready" && !!p.ready && foreground && !panel && !busy
        }
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <StatusBar
            barStyle={dark ? "light-content" : "dark-content"}
            backgroundColor={c.bg}
          />
          {(state !== "ready" && state !== "locked") ||
          (state === "ready" && !!p.ready && startupPending) ? (
            <View
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                gap: 24,
              }}
            >
              <Icon name="layers" size={54} color={c.blue} />
              <Txt bold size={26}>
                Daily Work
              </Txt>
              {state === "loading" || (state === "ready" && startupPending) ? (
                <ActivityIndicator />
              ) : state === "locked" ? (
                <Unlock done={finishUnlock} />
              ) : (
                <Btn label="Try again" on={boot} />
              )}
            </View>
          ) : !p.ready ? (
            <Setup first />
          ) : (
            <>
              <AppHeader
                insets={{ top: 0, bottom: 0, left: 0, right: 0 }}
                showCategory={tab === "Home"}
                title={
                  tab === "Diary"
                    ? i18n.t("work.workEntries")
                    : tab === "Reports"
                      ? i18n.t("reports.title")
                      : t(tab)
                }
                subtitle={
                  tab === "Payments"
                    ? i18n.t("payment.managePayments")
                    : tab === "Diary"
                      ? i18n.t("work.smartOverview")
                      : i18n.t("reports.greeting")
                }
                onProfilePress={() => open({ page: "Settings" })}
              />
              <Home key={tab} tab={tab} go={go} />
              <DiaryBanner
                visible={
                  state === "ready" &&
                  foreground &&
                  !panel &&
                  !busy &&
                  tabs.includes(tab)
                }
              />
              <BottomNavigation tab={tab} dark={dark} go={go} />
              {panel && (
                <Sheet
                  visible={state !== "locked" || !foreground}
                  key={panel.page + String(panel.copy)}
                  title={panel.page}
                  editing={!!panel.row && !panel.copy}
                  back={() => {
                    if (!guard.current)
                      dirty.current
                        ? confirm(t, "Discard changes?", close)
                        : close();
                  }}
                >
                  {kinds.includes(panel.page) || panel.page === "Employer" ? (
                    <Form {...panel} />
                  ) : (
                    <Settings page={panel.page} />
                  )}
                </Sheet>
              )}
            </>
          )}
          {state === "locked" && (
            <Modal
              visible={foreground}
              onRequestClose={() => BackHandler.exitApp()}
            >
              <SafeAreaView
                style={{
                  flex: 1,
                  backgroundColor: c.bg,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 24,
                }}
              >
                <Icon name="layers" size={54} color={c.blue} />
                <Txt bold size={26}>
                  Daily Work
                </Txt>
                <Unlock done={finishUnlock} />
              </SafeAreaView>
            </Modal>
          )}
        </SafeAreaView>
      </Advertising>
    </Context.Provider>
  );
}
export default function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <Diary />
      </SafeAreaProvider>
    </Provider>
  );
}
