export function bannerUnit(
  development: boolean,
  config: { productionEnabled: boolean; bannerUnitId: string },
  testId: string,
) {
  if (development) return testId;
  return config.productionEnabled &&
    /^ca-app-pub-3399958321382235\/\d{10}$/.test(config.bannerUnitId)
    ? config.bannerUnitId
    : null;
}

export function fullScreenUnit(
  development: boolean,
  enabled: boolean,
  id: string,
  testId: string,
) {
  return bannerUnit(
    development,
    { productionEnabled: enabled, bannerUnitId: id },
    testId,
  );
}

export const HOUR = 60 * 60 * 1000;
// Higher-frequency placements still require a completed task or app return.
// These are publisher choices, not Google-prescribed frequency limits.
export const AD_LIMITS = {
  interstitialGap: 2 * 60 * 1000,
  interstitialSession: 3,
  interstitialDay: 8,
  interstitialWarmup: 60 * 1000,
  workBatch: 3,
  reportReview: 20 * 1000,
  appOpenGap: 3 * 60 * 1000,
  appOpenSession: 2,
  appOpenDay: 4,
} as const;
export const INTERSTITIAL_GAP = AD_LIMITS.interstitialGap;
export const AD_MAX_AGE = 45 * 60 * 1000;
export const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10);
export type AdHistory = {
  version: 1;
  day: string;
  interstitials: number;
  lastFullScreen: number;
  adFreeUntil: number;
  appOpens?: number;
  launches?: number;
};
export function emptyHistory(now: number): AdHistory {
  return {
    version: 1,
    day: utcDay(now),
    interstitials: 0,
    lastFullScreen: 0,
    adFreeUntil: 0,
    appOpens: 0,
    launches: 0,
  };
}
function validCount(value: unknown): number {
  if (value === undefined) return 0; // Upgrade from earlier ad preferences.
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
    throw Error("Invalid ad preferences");
  return value;
}
export function readHistory(value: string | null, now: number): AdHistory {
  if (value === null) return emptyHistory(now);
  const v = JSON.parse(value);
  if (
    v?.version !== 1 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v.day) ||
    ![v.interstitials, v.lastFullScreen, v.adFreeUntil].every(
      (n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0,
    )
  )
    throw Error("Invalid ad preferences");
  return {
    version: 1,
    day: v.day,
    interstitials: v.interstitials,
    lastFullScreen: v.lastFullScreen,
    adFreeUntil: v.adFreeUntil,
    appOpens: validCount(v.appOpens),
    launches: validCount(v.launches),
  };
}
export function fullScreenAllowed(
  h: AdHistory,
  now: number,
  session: number,
  engaged: number,
) {
  return (
    h.adFreeUntil <= now &&
    engaged >= AD_LIMITS.interstitialWarmup &&
    session < AD_LIMITS.interstitialSession &&
    (h.day !== utcDay(now) || h.interstitials < AD_LIMITS.interstitialDay) &&
    (!h.lastFullScreen || now - h.lastFullScreen >= INTERSTITIAL_GAP)
  );
}
export function interstitialAllowed(
  h: AdHistory,
  now: number,
  session: number,
  engaged: number,
  reportEngaged: number,
) {
  return (
    reportEngaged >= AD_LIMITS.reportReview &&
    fullScreenAllowed(h, now, session, engaged)
  );
}

export function adFailureCode(error: unknown) {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof error.code === "string" &&
    /^[a-z0-9_./-]{1,100}$/i.test(error.code)
  )
    return error.code;
  return "unknown";
}

export type ConsentInfo = {
  canRequestAds: boolean;
  privacyOptionsRequirementStatus: string;
};

export interface ConsentPort {
  requestInfoUpdate(): Promise<unknown>;
  loadAndShowConsentFormIfRequired(): Promise<unknown>;
  getConsentInfo(): Promise<ConsentInfo>;
}

// Diary data is deliberately absent from this interface.
// An offline/error response never grants permission by itself.
export async function gatherAdsConsent(
  consent: ConsentPort,
  active: () => boolean,
): Promise<ConsentInfo | null> {
  try {
    await consent.requestInfoUpdate();
    if (!active()) return null;
    await consent.loadAndShowConsentFormIfRequired();
  } catch {
    // UMP may still hold a valid decision from an earlier session.
  }
  if (!active()) return null;
  try {
    return await consent.getConsentInfo();
  } catch {
    return null;
  }
}
