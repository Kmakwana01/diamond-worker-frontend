import AppHeader from "../components/common/AppHeader";
import i18n from "../utils/i18n";
import * as SplashScreen from "expo-splash-screen";
import { protectedDiary, protectDiaryScreen, Unlock } from "./privacy";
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
  syncAutoLanguage,
} from "./ledger";
import { reconcileReminders, reminders } from "./reminders";
import { kinds } from "./money";
import { performOperation } from "./operation";
import { translate } from "./words";
import { currencyDigits, currencyScale, numberLocale, readDeviceLocale, readDeviceLocales } from "./locale";
import { Settings, Setup } from "./settings";
import { Form } from "./form";
import { Home } from "./home";
import { Advertising, DiaryBanner } from "./ads";
import { BottomNavigation } from "./navigation";
void SplashScreen.preventAutoHideAsync().catch(() => {});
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
  const [refreshNeeded, setRefreshNeeded] = useState(false);
  const [workCompletions, completedWork] = useState(0);
  const [deviceLocale, setDeviceLocale] = useState(readDeviceLocale);
  const dirty = useRef(false),
    guard = useRef(false),
    lock = useRef(false);
  const interaction = useRef({ state, foreground });
  interaction.current = { state, foreground };
  const canInteract = () =>
    interaction.current.state === "ready" && interaction.current.foreground;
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
      new Intl.NumberFormat(numberLocale(deviceLocale), {
        style: "currency",
        currency: p.currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: currencyDigits(p.currency) ?? 2,
      }),
    [p.currency, deviceLocale],
  );
  const money = (n: number) => formatter.format(n / currencyScale(p.currency));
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
      await protectDiaryScreen(lock.current);
      await syncAutoLanguage().catch(() => false);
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
      interaction.current.foreground = s === "active";
      setForeground(s === "active");
      if (s === "background" && lock.current) status("locked");
      if (s === "active") {
        const locales = readDeviceLocales();
        setDeviceLocale(locales[0] || {});
        void syncAutoLanguage(locales)
          .then((changed) => {
            if (changed) return reload();
          })
          .catch(() => {});
        dispatch(nav.actions.refresh());
      }
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (state !== "loading") void SplashScreen.hideAsync().catch(() => {});
  }, [state]);
  useEffect(() => {
    // Neither first-run setup nor unlocking is an app-open placement.
    if (state === "locked" || (state === "ready" && !p.ready))
      setStartupPending(false);
  }, [state, p.ready]);
  useEffect(() => {
    if (
      state !== "ready" ||
      !foreground ||
      busy ||
      (p.remindersPending !== "1" &&
        !reminders.some((k) => p["notify" + k] === "1"))
    )
      return;
    let active = true;
    void reconcileReminders(t)
      .then(() => {
        if (active && canInteract())
          void reload().catch(() => setRefreshNeeded(true));
      })
      .catch(() => {
        if (active && canInteract())
          void reload().catch(() => setRefreshNeeded(true));
      });
    return () => {
      active = false;
    };
  }, [state, foreground, busy, p.remindersPending, p.reminderRevision]);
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
  async function refreshSaved() {
    try {
      lock.current = await protectedDiary();
      await protectDiaryScreen(lock.current);
    } catch (error) {
      status("error");
      throw error;
    }
    await reload();
    setRefreshNeeded(false);
  }
  async function retryRefresh() {
    if (guard.current) return;
    guard.current = true;
    working(true);
    try {
      await refreshSaved();
    } catch {
      Alert.alert(
        t("Saved"),
        t("Your changes are saved. Refresh the screen to see them."),
      );
    } finally {
      guard.current = false;
      working(false);
    }
  }
  async function run(
    fn: () => Promise<void>,
    stay = false,
    afterCommit?: () => Promise<void>,
  ) {
    if (guard.current || !canInteract()) return;
    guard.current = true;
    working(true);
    try {
      const newWork = panel?.page === "Work" && (!panel.row || !!panel.copy);
      const result = await performOperation(
        fn,
        () => {
          dirty.current = false;
          if (!stay) close();
        },
        refreshSaved,
        afterCommit,
      );
      if (result.saved) {
        // Release busy and signal the completed task in the same render, so
        // existing work-break ad eligibility is preserved after a good refresh.
        if (newWork && !result.refreshError) completedWork((n) => n + 1);
        if (result.refreshError) {
          setRefreshNeeded(true);
          Alert.alert(
            t("Saved"),
            t("Your changes are saved. Refresh the screen to see them."),
          );
        } else if (result.followUpError) {
          Alert.alert(
            t("Saved"),
            t(
              "Your changes are saved. Maintenance is pending. Check Backup and restore or Reminders.",
            ),
          );
        }
        return;
      }
      const err = result.error;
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
              "Backup is too large or its size cannot be verified. Limit: 64 MB.",
              "No valid recovery copy is available.",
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
        canInteract,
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
              {refreshNeeded && (
                <Btn
                  label="Refresh saved changes"
                  icon="refresh-cw"
                  on={() => void retryRefresh()}
                />
              )}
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
                  visible={state === "ready" && foreground}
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
          {!foreground && lock.current && (
            <View
              pointerEvents="auto"
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: c.bg,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Icon name="lock" size={48} color={c.blue} />
              <Txt bold>Daily Work</Txt>
            </View>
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
