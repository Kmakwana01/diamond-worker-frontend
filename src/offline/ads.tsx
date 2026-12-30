import { canRecoverBanner } from "./lifecycle";
import { numberLocale, readDeviceLocale } from "./locale";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Alert,
  AppState,
  Platform,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import mobileAds, {
  AdsConsent,
  BannerAd,
  BannerAdSize,
  MaxAdContentRating,
  TestIds,
} from "react-native-google-mobile-ads";
import config from "../ads/config.json";
import {
  bannerUnit,
  adFailureCode,
  ConsentInfo,
  fullScreenUnit,
  gatherAdsConsent,
} from "../ads/policy";
import { FullScreenAds } from "../ads/fullscreen";
import { createFullScreenAd } from "../ads/native";
import { rewardState } from "../ads/reward";
import { Btn, Txt, useApp } from "./ui";

const unitId =
  Platform.OS === "android"
    ? bannerUnit(__DEV__, config, TestIds.ADAPTIVE_BANNER)
    : null;
const fullScreenIds = {
  appOpen:
    Platform.OS === "android"
      ? fullScreenUnit(
          __DEV__,
          config.productionEnabled,
          config.appOpenUnitId,
          TestIds.APP_OPEN,
        )
      : null,
  interstitial:
    Platform.OS === "android"
      ? fullScreenUnit(
          __DEV__,
          config.productionEnabled,
          config.interstitialUnitId,
          TestIds.INTERSTITIAL,
        )
      : null,
  rewarded:
    Platform.OS === "android"
      ? fullScreenUnit(
          __DEV__,
          config.productionEnabled,
          config.rewardedUnitId,
          TestIds.REWARDED,
        )
      : null,
};
const anyAds = !!(
  unitId ||
  fullScreenIds.appOpen ||
  fullScreenIds.interstitial ||
  fullScreenIds.rewarded
);
let initialization: Promise<unknown> | undefined;
async function initialize() {
  if (!initialization) {
    initialization = (async () => {
      await mobileAds().setRequestConfiguration({
        maxAdContentRating: MaxAdContentRating.PG,
        ...(__DEV__ ? { testDeviceIdentifiers: ["EMULATOR"] } : {}),
      });
      return mobileAds().initialize();
    })().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  await initialization;
}

const AdsContext = createContext<{
  ready: boolean;
  revision: number;
  privacyRequired: boolean;
  changing: boolean;
  privacy: () => Promise<void>;
  fullScreens: FullScreenAds | null;
  adFree: boolean;
  adFreeUntil: number;
  historyReady: boolean;
  preparing: boolean;
  retryAt: number;
  prepareAds: (stillHere?: () => boolean) => Promise<boolean>;
}>({
  ready: false,
  revision: 0,
  privacyRequired: false,
  changing: false,
  privacy: async () => {},
  fullScreens: null,
  adFree: false,
  adFreeUntil: 0,
  historyReady: false,
  preparing: false,
  retryAt: 0,
  prepareAds: async () => false,
});

export function Advertising({
  eligible,
  interactive,
  workCompletions,
  startupPending,
  onStartupComplete,
  children,
}: {
  eligible: boolean;
  interactive: boolean;
  workCompletions: number;
  startupPending: boolean;
  onStartupComplete: () => void;
  children: React.ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [resumeRevision, resumed] = useState(0);
  const startupHandled = useRef(false);
  const [info, setInfo] = useState<ConsentInfo | null>(null);
  const [revision, refresh] = useState(0);
  const [changing, setChanging] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [retrySignal, wake] = useState(0);
  const autoAttempts = useRef(0);
  const interactiveNow = useRef(interactive);
  interactiveNow.current = interactive;
  const [, updateAds] = useState(0);
  const [fullScreens] = useState(
    () =>
      new FullScreenAds(
        fullScreenIds,
        createFullScreenAd,
        {
          get: () => AsyncStorage.getItem("@dailywork:ads:v1"),
          put: (value) => AsyncStorage.setItem("@dailywork:ads:v1", value),
        },
        () => updateAds((v) => v + 1),
        Date.now,
        (format, state) => console.info(`[DailyWorkAds] ${format}: ${state}`),
      ),
  );
  const adState = fullScreens.snapshot();
  const active = useRef(eligible);
  const pending = useRef(false);
  const lastAttempt = useRef(0);
  const gathered = useRef(false);
  const mounted = useRef(true);
  const { t } = useApp();
  active.current = eligible;
  useEffect(() => {
    mounted.current = true;
    void fullScreens.activate().then(() => {
      if (!mounted.current) return;
      fullScreens.beginLaunch();
      fullScreens.warm();
    });
    const listener = AppState.addEventListener("change", (state) => {
      fullScreens.appState(state);
      if (state === "active") resumed((n) => n + 1);
    });
    return () => {
      mounted.current = false;
      active.current = false;
      listener.remove();
      fullScreens.dispose();
    };
  }, []);
  useEffect(() => {
    fullScreens.setEligibility(eligible, interactive);
  }, [eligible, interactive, resumeRevision, fullScreens]);
  useEffect(() => {
    if (!startupPending || !eligible || startupHandled.current) return;
    startupHandled.current = true;
    // Show only behind the branded startup view, with a short hard deadline.
    // Slow ad/consent responses must never become an ad over main content.
    let expired = false;
    const finish = () => {
      if (expired) return;
      expired = true;
      if (mounted.current) onStartupComplete();
    };
    // Never trap startup on a stalled local preferences read.
    const timeout = setTimeout(finish, 500);
    void fullScreens.start().then(() => {
      if (!mounted.current || expired) return;
      clearTimeout(timeout);
      fullScreens.beginLaunch();
      if (!active.current) finish();
      else fullScreens.startupAd(finish, 1500);
    });
    return () => {
      clearTimeout(timeout);
      fullScreens.cancelStartup();
      finish();
    };
  }, [startupPending, eligible, fullScreens, onStartupComplete]);
  useEffect(() => {
    fullScreens.setPermission(false);
    if (ready && !changing) fullScreens.setPermission(true);
  }, [ready, changing, revision, fullScreens]);
  const lastWorkCompletion = useRef(workCompletions);
  useEffect(() => {
    const count = workCompletions - lastWorkCompletion.current;
    lastWorkCompletion.current = workCompletions;
    for (let n = 0; n < count; n++) fullScreens.workCompleted();
  }, [workCompletions, fullScreens]);
  useEffect(() => {
    const remaining = adState.adFreeUntil - Date.now();
    if (remaining <= 0) return;
    const expiry = setTimeout(
      () => {
        updateAds((v) => v + 1);
        fullScreens.warm();
      },
      Math.min(remaining + 100, 2147483647),
    );
    return () => clearTimeout(expiry);
  }, [adState.adFreeUntil, fullScreens]);

  async function apply(next: ConsentInfo | null) {
    if (!mounted.current) return false;
    if (next) setInfo(next);
    setReady(false);
    if (next?.canRequestAds) {
      try {
        await initialize();
        if (mounted.current) {
          setReady(true);
          return true;
        }
      } catch {
        // The diary remains usable when the SDK/network is unavailable.
      }
    }
    return false;
  }
  async function prepareAds(stillHere?: () => boolean) {
    const wanted = () =>
      mounted.current &&
      (stillHere ? interactiveNow.current && stillHere() : active.current);
    if (!anyAds || !wanted() || pending.current) return false;
    if (gathered.current) return true;
    if (Date.now() - lastAttempt.current < 60000) return false;
    pending.current = true;
    lastAttempt.current = Date.now();
    setPreparing(true);
    try {
      const next = await gatherAdsConsent(AdsConsent, wanted);
      if (!next && !wanted()) {
        lastAttempt.current = 0;
        autoAttempts.current = Math.max(0, autoAttempts.current - 1);
        return false;
      }
      gathered.current = await apply(next);
      if (mounted.current)
        setRetryAt(gathered.current ? 0 : lastAttempt.current + 60000);
      return gathered.current;
    } finally {
      pending.current = false;
      if (mounted.current) {
        setPreparing(false);
        wake((n) => n + 1);
      }
    }
  }
  useEffect(() => {
    if (
      !anyAds ||
      !eligible ||
      gathered.current ||
      pending.current ||
      autoAttempts.current >= 3
    )
      return;
    const timer = setTimeout(
      () => {
        if (!active.current || !mounted.current) return;
        autoAttempts.current++;
        void prepareAds();
      },
      Math.max(0, lastAttempt.current + 60000 - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [eligible, retrySignal]);

  async function privacy() {
    if (pending.current) return;
    pending.current = true;
    setChanging(true);
    setReady(false);
    try {
      await AdsConsent.showPrivacyOptionsForm();
    } catch {
      Alert.alert(t("Ad privacy choices"), t("Try again"));
    } finally {
      try {
        gathered.current = await apply(await AdsConsent.getConsentInfo());
      } catch {
        gathered.current = false;
        await apply(null);
      }
      autoAttempts.current = 3;
      lastAttempt.current = Date.now();
      if (mounted.current) {
        setRetryAt(gathered.current ? 0 : lastAttempt.current + 60000);
        refresh((v) => v + 1);
        setChanging(false);
      }
      pending.current = false;
    }
  }
  return (
    <AdsContext.Provider
      value={{
        ready,
        revision,
        privacyRequired: info?.privacyOptionsRequirementStatus === "REQUIRED",
        changing,
        privacy,
        fullScreens,
        adFree: adState.adFree,
        adFreeUntil: adState.adFreeUntil,
        historyReady: adState.storageReady,
        preparing,
        retryAt,
        prepareAds,
      }}
    >
      {children}
    </AdsContext.Provider>
  );
}

function BannerSlot({ visible }: { visible: boolean }) {
  const { c, t } = useApp();
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(
    Math.min(90, Math.max(50, Math.round((width * 50) / 320))),
  );
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const lastFailure = useRef(0);
  const wasVisible = useRef(visible);
  useEffect(() => {
    const returned = visible && !wasVisible.current;
    wasVisible.current = visible;
    if (
      canRecoverBanner(
        returned,
        failed,
        attempt,
        lastFailure.current,
        Date.now(),
      )
    ) {
      setAttempt(0);
      setFailed(false);
    }
  }, [visible, failed, attempt]);
  useEffect(() => {
    if (!failed || !visible || attempt >= 2) return;
    const retry = setTimeout(() => {
      setAttempt((v) => v + 1);
      setFailed(false);
    }, 60000);
    return () => clearTimeout(retry);
  }, [failed, visible, attempt]);
  if (!unitId || failed) return null;
  return (
    <View
      style={{
        backgroundColor: c.bg,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: c.line,
        alignItems: "center",
        minHeight: height + 18,
      }}
    >
      <BannerAd
        key={attempt}
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onSizeChange={({ height: h }) => {
          if (Number.isFinite(h) && h > 0) setHeight(h);
        }}
        onAdLoaded={() => console.info("[DailyWorkAds] banner: loaded")}
        onAdFailedToLoad={(error) => {
          console.info(
            `[DailyWorkAds] banner: failed (${adFailureCode(error)})`,
          );
          lastFailure.current = Date.now();
          setFailed(true);
        }}
      />
      <Text
        style={{
          color: c.dim,
          fontSize: 10,
          lineHeight: 12,
          paddingVertical: 2,
          width: "100%",
          textAlign: "center",
        }}
      >
        {t("Advertisement")}
      </Text>
    </View>
  );
}

export function DiaryBanner({ visible }: { visible: boolean }) {
  const { ready, revision, changing, adFree, historyReady } =
    useContext(AdsContext);
  const appeared = useRef(false);
  if (visible && ready) appeared.current = true;
  if (!appeared.current || !ready || changing || adFree || !historyReady)
    return null;
  // Keep the same loaded banner across tabs/sheets; hiding it does not request
  // another ad. The SDK controls refresh while the native view is visible.
  return (
    <View style={{ display: visible ? "flex" : "none" }}>
      <BannerSlot key={revision} visible={visible} />
    </View>
  );
}

export function AdPrivacyChoices() {
  const { privacyRequired, privacy, changing } = useContext(AdsContext);
  if (!anyAds || !privacyRequired) return null;
  return <Btn label="Ad privacy choices" disabled={changing} on={privacy} />;
}

export function useReportCompletion() {
  const { fullScreens } = useContext(AdsContext);
  const started = useRef(fullScreens?.activeMilliseconds() ?? 0);
  return (done: () => void) =>
    fullScreens ? fullScreens.finishReport(started.current, done) : done();
}

export function RewardOption() {
  const {
    fullScreens,
    ready,
    changing,
    adFree,
    adFreeUntil,
    preparing,
    prepareAds,
    retryAt,
  } = useContext(AdsContext);
  const { t, c, p } = useApp();
  const snapshot = fullScreens?.snapshot();
  const here = useRef(true);
  const [now, tick] = useState(Date.now);
  const availableAt = ready ? (snapshot?.rewardRetryAt ?? 0) : retryAt;
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  useEffect(() => {
    if (availableAt <= Date.now()) return;
    const timer = setInterval(() => {
      tick(Date.now());
      if (availableAt <= Date.now()) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [availableAt]);
  const state = rewardState({
    configured: !!snapshot?.rewardConfigured,
    adFree,
    storageReady: !!snapshot?.storageReady,
    storageError: !!snapshot?.storageError,
    preparing,
    changing,
    ready,
    rewardReady: !!snapshot?.rewardReady,
    rewardLoading: !!snapshot?.rewardLoading,
    retryAt: availableAt,
    now: Math.max(now, Date.now()),
  });
  if (state === "hidden") return null;
  const label = {
    hidden: "",
    active: "",
    checking: "Checking saved reward…",
    preparing: "Preparing reward ads…",
    waiting: "Try again shortly",
    enable: "Enable reward ads",
    recover: "Try again",
    ready: "Watch an ad for 1 ad-free hour",
    loading: "Loading ad…",
    retry: "Load reward ad",
  }[state];
  return (
    <View
      style={{
        padding: 16,
        gap: 10,
        borderRadius: 16,
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.line,
      }}
    >
      <Txt bold>{t("Ad-free hour")}</Txt>
      {state === "active" ? (
        <Txt>
          {t("Ads paused until")}{" "}
          {new Date(adFreeUntil).toLocaleTimeString(
            numberLocale(readDeviceLocale()),
            { hour: "2-digit", minute: "2-digit" },
          )}
        </Txt>
      ) : (
        <>
          <Txt>
            {t(
              "Complete one optional rewarded ad to pause banner and full-screen ads for one hour.",
            )}
          </Txt>
          <Btn
            label={label}
            disabled={
              !!snapshot?.showing ||
              ["checking", "preparing", "waiting", "loading"].includes(state)
            }
            on={async () => {
              if (state === "ready") {
                if (!fullScreens?.watchReward()) {
                  fullScreens?.retryReward();
                  Alert.alert(
                    t("Ad-free hour"),
                    t("Ad unavailable. Try again later."),
                  );
                }
              } else {
                await fullScreens?.start();
                if (!here.current) return;
                if (!ready && !(await prepareAds(() => here.current))) return;
                if (here.current) fullScreens?.retryReward();
              }
            }}
          />
          {state === "waiting" && (
            <>
              <Txt size={12} color={c.dim}>
                {t(
                  "No reward ad is available right now. Please try again later.",
                )}
              </Txt>
              <Txt size={12} color={c.dim}>
                {t("Retry in")}{" "}
                {Math.max(
                  1,
                  Math.ceil((availableAt - Math.max(now, Date.now())) / 1000),
                )}{" "}
                {t("seconds")}
              </Txt>
            </>
          )}
          {["retry", "enable", "recover"].includes(state) && (
            <Txt size={12} color={c.dim}>
              {t("Ads depend on availability. Your diary stays free to use.")}
            </Txt>
          )}
        </>
      )}
    </View>
  );
}
