import {
  AD_MAX_AGE,
  AD_LIMITS,
  AdHistory,
  emptyHistory,
  fullScreenAllowed,
  HOUR,
  interstitialAllowed,
  readHistory,
  utcDay,
} from "./policy";

export type Format = "interstitial" | "rewarded" | "appOpen";
export type AdEvents = {
  loaded: () => void;
  error: () => void;
  closed: () => void;
  earned: () => void;
};
export type AdHandle = {
  load: () => void;
  show: () => Promise<void>;
  destroy: () => void;
};
export type AdFactory = (
  format: Format,
  id: string,
  events: AdEvents,
) => AdHandle;
type Slot = {
  ad: AdHandle;
  loaded: boolean;
  loadedAt: number;
  timeout?: ReturnType<typeof setTimeout>;
};
export type AdStorage = {
  get: () => Promise<string | null>;
  put: (value: string) => Promise<void>;
};

// Only ad preferences/caps are stored here, never diary or payment information.
export class FullScreenAds {
  private history: AdHistory;
  private hydrated = false;
  private storageFailed = false;
  private hydrating?: Promise<void>;
  private saving: Promise<void> = Promise.resolve();
  private allowed = false;
  private eligible = false;
  private interactive = false;
  private engaged = 0;
  private activeSince: number | null = null;
  private foreground = 0;
  private interactiveSince: number | null = null;
  private session = 0;
  private slots: Partial<Record<Format, Slot>> = {};
  private attempts: Partial<Record<Format, number>> = {};
  private errors: Partial<Record<Format, boolean>> = {};
  private current?: {
    format: Format;
    slot: Slot;
    done?: () => void;
    rewarded: boolean;
  };
  private disposed = false;
  private retryTimers: Partial<Record<Format, ReturnType<typeof setTimeout>>> =
    {};
  private retries: Record<Format, number> = {
    interstitial: 0,
    rewarded: 0,
    appOpen: 0,
  };
  private completedWorks = 0;
  private appOpenSession = 0;
  private backgroundAt: number | null = null;
  private resumePending = false;
  private launchCounted = false;
  private startup?: {
    done: () => void;
    expires: number;
    timer: ReturnType<typeof setTimeout>;
  };
  cancelStartup() {
    const pending = this.startup;
    this.startup = undefined;
    if (pending) {
      clearTimeout(pending.timer);
      pending.done();
    }
  }
  private maxAge(format: Format) {
    // Google expires app-open inventory after four hours; use a shorter cache.
    return format === "appOpen" ? 3 * HOUR : AD_MAX_AGE;
  }
  beginLaunch() {
    if (!this.hydrated || this.launchCounted || this.disposed) return;
    this.launchCounted = true;
    this.history.launches = Math.min((this.history.launches ?? 0) + 1, 1000000);
    this.save();
  }
  startupAd(done: () => void, loadingBudget = 0) {
    // A bounded cold-start window exists only behind the branded launch view.
    // Once continued, loaded callbacks may only cache inventory for a return.
    this.cancelStartup();
    if (this.tryAppOpen(done)) return;
    const now = this.clock();
    if (
      loadingBudget <= 0 ||
      !this.ids.appOpen ||
      !this.hydrated ||
      !this.eligible ||
      !this.interactive ||
      this.disposed ||
      this.current ||
      (this.history.launches ?? 0) < 3 ||
      this.appOpenSession >= AD_LIMITS.appOpenSession ||
      this.history.adFreeUntil > now ||
      (this.history.day === utcDay(now) &&
        (this.history.appOpens ?? 0) >= AD_LIMITS.appOpenDay) ||
      (this.history.lastFullScreen > 0 &&
        now - this.history.lastFullScreen < AD_LIMITS.appOpenGap)
    ) {
      done();
      return;
    }
    const budget = Math.min(loadingBudget, 1500);
    this.startup = {
      done,
      expires: now + budget,
      timer: setTimeout(() => this.cancelStartup(), budget),
    };
    this.prepare("appOpen");
  }
  appState(state: string) {
    if (this.disposed) return;
    if (state === "background") {
      this.backgroundAt = this.clock();
      this.resumePending = false;
    } else if (state === "active" && this.backgroundAt !== null) {
      this.resumePending = this.clock() - this.backgroundAt >= 30000;
      this.backgroundAt = null;
    }
  }
  private tryAppOpen(done?: () => void) {
    const now = this.clock(),
      slot = this.slots.appOpen;
    if (
      !this.canPrepare("appOpen") ||
      !this.eligible ||
      (this.history.launches ?? 0) < 3 ||
      this.appOpenSession >= AD_LIMITS.appOpenSession ||
      (this.history.day === utcDay(now) &&
        (this.history.appOpens ?? 0) >= AD_LIMITS.appOpenDay) ||
      (this.history.lastFullScreen > 0 &&
        now - this.history.lastFullScreen < AD_LIMITS.appOpenGap) ||
      !slot?.loaded ||
      now - slot.loadedAt >= this.maxAge("appOpen")
    )
      return false;
    this.show("appOpen", slot, done);
    return true;
  }
  private lastDiagnostic: Partial<Record<Format, string>> = {};

  constructor(
    private ids: {
      interstitial: string | null;
      rewarded: string | null;
      appOpen?: string | null;
    },
    private factory: AdFactory,
    private storage: AdStorage,
    private changed: () => void,
    private clock = Date.now,
    private diagnostic: (format: Format, state: string) => void = () => {},
  ) {
    this.history = emptyHistory(clock());
  }
  activate() {
    this.disposed = false;
    return this.start();
  }
  private notify() {
    if (!this.disposed) this.changed();
  }
  async start() {
    if (this.hydrated || this.disposed) return;
    if (this.hydrating) return this.hydrating;
    this.hydrating = (async () => {
      try {
        const value = await this.storage.get();
        if (this.disposed) return;
        const stored = readHistory(value, this.clock());
        stored.adFreeUntil = Math.max(
          stored.adFreeUntil,
          this.history.adFreeUntil,
        );
        stored.lastFullScreen = Math.max(
          stored.lastFullScreen,
          this.history.lastFullScreen,
        );
        stored.launches = Math.max(
          stored.launches ?? 0,
          this.history.launches ?? 0,
        );
        if (stored.day === this.history.day) {
          stored.appOpens = Math.max(
            stored.appOpens ?? 0,
            this.history.appOpens ?? 0,
          );
          stored.interstitials = Math.max(
            stored.interstitials,
            this.history.interstitials,
          );
        } else if (this.history.day === utcDay(this.clock())) {
          stored.day = this.history.day;
          stored.interstitials = this.history.interstitials;
          stored.appOpens = this.history.appOpens;
        }
        this.history = stored;
        this.hydrated = true;
        this.storageFailed = false;
      } catch {
        this.storageFailed = true;
        // Cannot safely enforce persisted caps: skip full-screen ads.
      } finally {
        this.hydrating = undefined;
        this.notify();
        this.warm();
      }
    })();
    return this.hydrating;
  }
  private save() {
    const value = JSON.stringify(this.history);
    this.saving = this.saving
      .then(() => this.storage.put(value))
      .catch(() => {
        // Honor an earned reward in memory even if storage becomes unavailable.
        this.hydrated = false;
        this.storageFailed = true;
        this.notify();
      });
  }
  // Exposed for deterministic persistence checks; not used to delay navigation.
  async flush() {
    await this.saving;
  }
  activeMilliseconds() {
    return (
      this.engaged +
      (this.activeSince === null
        ? 0
        : Math.max(0, this.clock() - this.activeSince))
    );
  }
  foregroundMilliseconds() {
    return (
      this.foreground +
      (this.interactiveSince === null
        ? 0
        : Math.max(0, this.clock() - this.interactiveSince))
    );
  }
  setEligibility(eligible: boolean, interactive: boolean) {
    if (this.disposed) return;
    if (interactive !== this.interactive) {
      this.foreground = this.foregroundMilliseconds();
      this.interactiveSince = interactive ? this.clock() : null;
    }
    if (eligible !== this.eligible) {
      this.engaged = this.activeMilliseconds();
      this.activeSince = eligible ? this.clock() : null;
    }
    this.eligible = eligible;
    this.interactive = interactive;
    if (!eligible || !interactive) this.cancelStartup();
    if (this.resumePending) {
      // Consume on the first return render even if locked or a form is open.
      // Unlocking/closing that form later must never trigger an app-open ad.
      this.resumePending = false;
      this.tryAppOpen();
    }
    if (!interactive) this.cancelRetries();
    else this.warm();
  }
  setPermission(allowed: boolean) {
    if (this.disposed || this.allowed === allowed) return;
    this.allowed = allowed;
    if (!allowed) {
      this.cancelStartup();
      this.cancelRetries();
      this.clearPreloads();
    } else {
      this.retries = { interstitial: 0, rewarded: 0, appOpen: 0 };
      this.warm();
    }
    this.notify();
  }
  private clear(format: Format) {
    const slot = this.slots[format];
    if (slot && slot !== this.current?.slot) {
      if (slot.timeout) clearTimeout(slot.timeout);
      slot.ad.destroy();
      delete this.slots[format];
    }
  }
  private clearPreloads() {
    this.clear("interstitial");
    this.clear("rewarded");
    this.clear("appOpen");
  }
  private blockedReason(format: Format) {
    if (this.disposed) return "stopped";
    if (!this.allowed) return "waiting for consent/SDK";
    if (!this.hydrated) return "waiting for saved preferences";
    if (!this.interactive) return "background/locked/busy";
    if (this.current) return "another full-screen ad is open";
    if (this.history.adFreeUntil > this.clock()) return "earned ad-free period";
    if (!this.ids[format]) return "unit not configured";
    if (format === "appOpen") {
      if (!this.eligible) return "form or sheet is open";
      if ((this.history.launches ?? 0) < 3) return "first-use grace period";
      if (this.appOpenSession >= AD_LIMITS.appOpenSession)
        return "session frequency cap";
      if (
        this.history.day === utcDay(this.clock()) &&
        (this.history.appOpens ?? 0) >= AD_LIMITS.appOpenDay
      )
        return "daily frequency cap";
    }
    if (format === "interstitial") {
      if (!this.eligible) return "form or sheet is open";
      if (this.session >= AD_LIMITS.interstitialSession)
        return "session frequency cap";
      if (
        this.history.day === utcDay(this.clock()) &&
        this.history.interstitials >= AD_LIMITS.interstitialDay
      )
        return "daily frequency cap";
    }
    return null;
  }
  private canPrepare(format: Format) {
    return this.blockedReason(format) === null;
  }
  private trace(format: Format, state: string) {
    if (this.lastDiagnostic[format] === state) return;
    this.lastDiagnostic[format] = state;
    this.diagnostic(format, state);
  }
  private cancelRetry(format: Format) {
    if (this.retryTimers[format]) clearTimeout(this.retryTimers[format]);
    delete this.retryTimers[format];
  }
  private cancelRetries() {
    this.cancelRetry("rewarded");
    this.cancelRetry("interstitial");
    this.cancelRetry("appOpen");
  }
  private scheduleRetry(format: Format) {
    this.cancelRetry(format);
    if (!this.canPrepare(format) || this.retries[format] >= 2) return;
    const at = (this.attempts[format] ?? this.clock()) + 60000;
    this.retryTimers[format] = setTimeout(
      () => {
        delete this.retryTimers[format];
        this.retries[format]++;
        this.prepare(format);
      },
      Math.max(0, at - this.clock()),
    );
  }
  warm() {
    this.prepare("rewarded");
    this.prepare("interstitial");
    this.prepare("appOpen");
  }
  retryReward() {
    this.retries.rewarded = 0;
    this.prepare("rewarded");
  }
  snapshot() {
    const now = this.clock();
    const reward = this.slots.rewarded;
    return {
      storageReady: this.hydrated,
      storageError: this.storageFailed,
      adFreeUntil: this.history.adFreeUntil,
      adFree: this.history.adFreeUntil > now,
      showing: !!this.current,
      rewardConfigured: !!this.ids.rewarded,
      rewardReady: !!reward?.loaded && now - reward.loadedAt < AD_MAX_AGE,
      rewardLoading: !!reward && !reward.loaded,
      rewardError: !!this.errors.rewarded,
      rewardRetryAt:
        !reward && this.attempts.rewarded !== undefined
          ? this.attempts.rewarded + 60000
          : 0,
    };
  }
  prepare(format: Format) {
    const now = this.clock();
    const reason = this.blockedReason(format);
    if (reason) {
      this.trace(format, reason);
      return;
    }
    this.cancelRetry(format);
    const existing = this.slots[format];
    if (
      existing &&
      (!existing.loaded || now - existing.loadedAt < this.maxAge(format))
    )
      return;
    this.clear(format);
    if (
      this.attempts[format] !== undefined &&
      now - this.attempts[format]! < 60000
    ) {
      this.trace(format, "waiting for retry interval");
      this.scheduleRetry(format);
      return;
    }
    this.attempts[format] = now;
    this.errors[format] = false;
    this.trace(format, "loading");
    try {
      const slot = {} as Slot;
      slot.loaded = false;
      slot.loadedAt = 0;
      slot.ad = this.factory(format, this.ids[format]!, {
        loaded: () => {
          if (this.slots[format] !== slot || this.disposed) return;
          slot.loaded = true;
          slot.loadedAt = this.clock();
          if (slot.timeout) clearTimeout(slot.timeout);
          this.retries[format] = 0;
          this.trace(format, "ready");
          slot.timeout = setTimeout(() => {
            this.clear(format);
            this.prepare(format);
            this.notify();
          }, this.maxAge(format));
          this.notify();
          if (format === "appOpen" && this.startup) {
            const pending = this.startup;
            this.startup = undefined;
            clearTimeout(pending.timer);
            if (
              this.clock() > pending.expires ||
              !this.tryAppOpen(pending.done)
            )
              pending.done();
          }
        },
        error: () => this.failed(format, slot),
        closed: () => this.closed(format, slot),
        earned: () => {
          const current = this.current;
          if (
            format !== "rewarded" ||
            current?.slot !== slot ||
            current.rewarded ||
            this.disposed
          )
            return;
          current.rewarded = true;
          this.history.adFreeUntil = this.clock() + HOUR;
          this.save();
          this.clear("interstitial");
          this.clear("appOpen");
          this.cancelRetries();
          this.notify();
        },
      });
      this.slots[format] = slot;
      slot.timeout = setTimeout(() => this.failed(format, slot), 65000);
      slot.ad.load();
      this.notify();
    } catch {
      this.clear(format);
      this.errors[format] = true;
      this.scheduleRetry(format);
      this.notify();
    }
  }
  private finish() {
    const current = this.current;
    this.current = undefined;
    if (current) {
      this.history.lastFullScreen = this.clock();
      this.save();
      this.clear(current.format);
      current.done?.();
    }
    this.notify();
    this.warm();
  }
  private failed(format: Format, slot: Slot) {
    if (this.slots[format] !== slot || this.disposed) return;
    if (format === "appOpen") this.cancelStartup();
    this.errors[format] = true;
    if (this.current?.slot === slot) this.finish();
    else {
      this.clear(format);
      this.scheduleRetry(format);
      this.notify();
    }
  }
  private closed(format: Format, slot: Slot) {
    if (this.current?.slot !== slot || this.disposed) return;
    this.finish();
  }
  private show(format: Format, slot: Slot, done?: () => void) {
    const now = this.clock();
    this.current = { format, slot, done, rewarded: false };
    this.cancelRetries();
    if (slot.timeout) clearTimeout(slot.timeout);
    slot.loaded = false;
    this.history.lastFullScreen = now;
    if (format === "interstitial" || format === "appOpen") {
      if (this.history.day !== utcDay(now)) {
        this.history.appOpens = 0;
        this.history.day = utcDay(now);
        this.history.interstitials = 0;
      }
      if (format === "appOpen") {
        this.history.appOpens = (this.history.appOpens ?? 0) + 1;
        this.appOpenSession++;
      } else {
        this.history.interstitials++;
        this.session++;
        this.completedWorks = 0;
      }
    }
    // Reserve the cap before show; failed presentation is conservatively counted.
    this.save();
    this.notify();
    try {
      void slot.ad.show().catch(() => this.failed(format, slot));
    } catch {
      this.failed(format, slot);
    }
  }
  finishReport(startedAtEngagement: number, done: () => void) {
    if (this.current) return;
    const now = this.clock(),
      slot = this.slots.interstitial;
    const engaged = this.activeMilliseconds();
    if (
      !this.disposed &&
      this.allowed &&
      this.hydrated &&
      this.eligible &&
      this.interactive &&
      slot?.loaded &&
      now - slot.loadedAt < AD_MAX_AGE &&
      interstitialAllowed(
        this.history,
        now,
        this.session,
        this.foregroundMilliseconds(),
        engaged - startedAtEngagement,
      )
    ) {
      this.show("interstitial", slot, done);
    } else {
      done();
      // A missing ad never becomes a delayed surprise after navigation.
      this.prepare("interstitial");
    }
  }
  watchReward() {
    const now = this.clock(),
      slot = this.slots.rewarded;
    if (
      this.disposed ||
      !this.allowed ||
      !this.hydrated ||
      !this.interactive ||
      this.current ||
      this.history.adFreeUntil > now ||
      !slot?.loaded ||
      now - slot.loadedAt >= AD_MAX_AGE
    )
      return false;
    this.show("rewarded", slot);
    return true;
  }
  workCompleted() {
    this.completedWorks++;
    const now = this.clock(),
      slot = this.slots.interstitial;
    // Only the successful completion event can show an ad. A later load cannot.
    if (
      this.completedWorks >= AD_LIMITS.workBatch &&
      this.canPrepare("interstitial") &&
      slot?.loaded &&
      now - slot.loadedAt < AD_MAX_AGE &&
      fullScreenAllowed(
        this.history,
        now,
        this.session,
        this.foregroundMilliseconds(),
      )
    )
      this.show("interstitial", slot);
    else this.prepare("interstitial");
  }
  dispose() {
    this.disposed = true;
    this.cancelStartup();
    this.cancelRetries();
    for (const slot of Object.values(this.slots)) {
      if (slot?.timeout) clearTimeout(slot.timeout);
      slot?.ad.destroy();
    }
    this.slots = {};
    this.current = undefined;
  }
}
