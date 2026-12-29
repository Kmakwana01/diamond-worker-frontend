import { strict as assert } from "node:assert";
import { test, TestContext } from "node:test";
import { FullScreenAds, AdEvents, Format } from "../src/ads/fullscreen";
import {
  AD_MAX_AGE,
  AD_LIMITS,
  emptyHistory,
  HOUR,
  INTERSTITIAL_GAP,
  interstitialAllowed,
  readHistory,
  utcDay,
} from "../src/ads/policy";

async function fixture(
  t: TestContext,
  persisted: string | null = null,
  appOpen = false,
) {
  let now = 1800000000000;
  let saved = persisted;
  const requests: {
    kind: Format;
    events: AdEvents;
    shown: number;
    destroyed: boolean;
    reject: boolean;
  }[] = [];
  const manager = new FullScreenAds(
    {
      interstitial: "test-i",
      rewarded: "test-r",
      appOpen: appOpen ? "test-o" : null,
    },
    (kind, _, events) => {
      const request = {
        kind,
        events,
        shown: 0,
        destroyed: false,
        reject: false,
      };
      requests.push(request);
      return {
        load() {},
        async show() {
          request.shown++;
          if (request.reject) throw Error("show failed");
        },
        destroy() {
          request.destroyed = true;
        },
      };
    },
    {
      get: async () => saved,
      put: async (v) => {
        saved = v;
      },
    },
    () => {},
    () => now,
  );
  t.after(() => manager.dispose());
  await manager.start();
  const latest = (kind: Format) =>
    requests.filter((r) => r.kind === kind).at(-1)!;
  return {
    manager,
    requests,
    latest,
    saved: () => saved,
    now: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}
test("full-screen ads are gated on permission and foreground eligibility", async (t) => {
  const f = await fixture(t);
  f.manager.setEligibility(true, true);
  assert.equal(f.requests.length, 0);
  f.manager.setPermission(true);
  assert.equal(f.requests.length, 2);
  f.manager.setEligibility(false, false);
  f.manager.prepare("rewarded");
  assert.equal(f.requests.length, 2);
  assert.equal(f.manager.watchReward(), false);
});
test("missing ad skips immediately and never shows when its delayed load completes", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  f.advance(90000);
  let completed = 0;
  f.manager.finishReport(0, () => completed++);
  assert.equal(completed, 1);
  f.latest("interstitial").events.loaded();
  assert.equal(f.latest("interstitial").shown, 0);
});
test("report completion shows once, then continues exactly once on close", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const ad = f.latest("interstitial");
  ad.events.loaded();
  f.advance(90000);
  let completed = 0;
  f.manager.finishReport(0, () => completed++);
  f.manager.finishReport(0, () => completed++);
  assert.equal(ad.shown, 1);
  assert.equal(completed, 0);
  ad.events.closed();
  ad.events.closed();
  assert.equal(completed, 1);
  assert.equal(ad.destroyed, true);
  await f.manager.flush();
  assert.equal(JSON.parse(f.saved()!).interstitials, 1);
});
test("show rejection preserves navigation and conservatively reserves frequency cap", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const ad = f.latest("interstitial");
  ad.events.loaded();
  ad.reject = true;
  f.advance(90000);
  let completed = 0;
  f.manager.finishReport(0, () => completed++);
  await f.manager.flush();
  assert.equal(completed, 1);
  assert.equal(f.manager.snapshot().showing, false);
  assert.equal(JSON.parse(f.saved()!).interstitials, 1);
});
test("interstitial caps include warmup, report dwell, cooldown, session and persisted day limit", () => {
  const now = 1800000000000,
    h = emptyHistory(now);
  assert.equal(interstitialAllowed(h, now, 0, 90000, 20000), true);
  assert.equal(interstitialAllowed(h, now, 0, 59999, 20000), false);
  assert.equal(interstitialAllowed(h, now, 0, 90000, 19999), false);
  assert.equal(interstitialAllowed(h, now, 3, 90000, 20000), false);
  assert.equal(
    interstitialAllowed({ ...h, interstitials: 8 }, now, 0, 90000, 20000),
    false,
  );
  assert.equal(
    interstitialAllowed(
      { ...h, day: "2020-01-01", interstitials: 8 },
      now,
      0,
      90000,
      20000,
    ),
    true,
  );
  assert.equal(
    interstitialAllowed(
      { ...h, lastFullScreen: now - INTERSTITIAL_GAP + 1 },
      now,
      0,
      90000,
      20000,
    ),
    false,
  );
  assert.equal(
    interstitialAllowed(
      { ...h, adFreeUntil: now + HOUR },
      now,
      0,
      90000,
      20000,
    ),
    false,
  );
});
test("restarting a session retains the persisted daily limit", async (t) => {
  const h = emptyHistory(1800000000000);
  h.interstitials = 8;
  const f = await fixture(t, JSON.stringify(h));
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  f.advance(90000);
  assert.equal(f.requests.filter((r) => r.kind === "interstitial").length, 0);
  let completed = false;
  f.manager.finishReport(0, () => {
    completed = true;
  });
  assert.equal(completed, true);
});
test("background time does not count towards report engagement", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const ad = f.latest("interstitial");
  ad.events.loaded();
  f.advance(10000);
  f.manager.setEligibility(false, false);
  f.advance(HOUR);
  assert.equal(f.manager.activeMilliseconds(), 10000);
  f.manager.setEligibility(true, true);
  let done = false;
  f.manager.finishReport(0, () => {
    done = true;
  });
  assert.equal(done, true);
  assert.equal(ad.shown, 0);
});
test("closing a rewarded ad early grants no ad-free time", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(false, true);
  f.manager.prepare("rewarded");
  const ad = f.latest("rewarded");
  ad.events.loaded();
  assert.equal(f.manager.watchReward(), true);
  ad.events.closed();
  assert.equal(f.manager.snapshot().adFree, false);
});
test("SDK-earned reward is granted once, persists and suppresses both other formats", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const interstitial = f.latest("interstitial");
  interstitial.events.loaded();
  f.manager.prepare("rewarded");
  const reward = f.latest("rewarded");
  reward.events.loaded();
  reward.events.earned();
  assert.equal(f.manager.snapshot().adFree, false);
  assert.equal(f.manager.watchReward(), true);
  assert.equal(f.manager.watchReward(), false);
  reward.events.earned();
  const until = f.manager.snapshot().adFreeUntil;
  f.advance(1000);
  reward.events.earned();
  assert.equal(f.manager.snapshot().adFreeUntil, until);
  reward.events.closed();
  assert.equal(interstitial.destroyed, true);
  assert.equal(until, f.now() - 1000 + HOUR);
  const count = f.requests.length;
  f.manager.prepare("interstitial");
  f.manager.prepare("rewarded");
  assert.equal(f.requests.length, count);
  assert.equal(f.manager.watchReward(), false);
  await f.manager.flush();
  assert.equal(JSON.parse(f.saved()!).adFreeUntil, until);
  const restored = await fixture(t, f.saved());
  assert.equal(restored.manager.snapshot().adFree, true);
});
test("expired rewarded pause permits preparing ads again", async (t) => {
  const h = {
    ...emptyHistory(1800000000000),
    adFreeUntil: 1800000000000 + HOUR,
  };
  const f = await fixture(t, JSON.stringify(h));
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  assert.equal(f.requests.length, 0);
  f.advance(HOUR + 1);
  f.manager.prepare("interstitial");
  assert.equal(f.requests.length, 1);
  assert.equal(f.manager.snapshot().adFree, false);
});
test("consent revocation destroys cached ads and prevents stale callback reuse", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const ad = f.latest("interstitial");
  ad.events.loaded();
  f.manager.setPermission(false);
  ad.events.loaded();
  f.advance(90000);
  let done = false;
  f.manager.finishReport(0, () => {
    done = true;
  });
  assert.equal(done, true);
  assert.equal(ad.shown, 0);
  assert.equal(ad.destroyed, true);
});
test("expired cached ad is never shown and errors do not create retry loops", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const ad = f.latest("interstitial");
  ad.events.loaded();
  f.advance(AD_MAX_AGE + 1);
  f.manager.finishReport(0, () => {});
  assert.equal(ad.shown, 0);
  assert.equal(ad.destroyed, true);
  const fresh = f.latest("interstitial");
  fresh.events.error();
  const count = f.requests.length;
  for (let i = 0; i < 10; i++) f.manager.prepare("interstitial");
  assert.equal(f.requests.length, count);
});
test("malformed persisted cap state disables full-screen serving", async (t) => {
  const f = await fixture(
    t,
    '{"version":1,"day":"2027-01-01","interstitials":-1}',
  );
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  assert.equal(f.manager.snapshot().storageReady, false);
  assert.equal(f.requests.length, 0);
  assert.throws(() => readHistory("null", f.now()));
  assert.equal(readHistory(null, f.now()).day, utcDay(f.now()));
});
test("disposal releases every listener and ignores late events", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  f.manager.prepare("rewarded");
  const ad = f.latest("rewarded");
  ad.events.loaded();
  f.manager.dispose();
  ad.events.earned();
  ad.events.closed();
  assert.equal(
    f.requests.every((r) => r.destroyed),
    true,
  );
  assert.equal(f.manager.snapshot().adFree, false);
});
test("coordinator enforces three interstitials per session even after cooldown", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  f.advance(90000);
  for (let i = 0; i < 3; i++) {
    f.manager.prepare("interstitial");
    const ad = f.latest("interstitial");
    ad.events.loaded();
    f.manager.finishReport(0, () => {});
    assert.equal(ad.shown, 1);
    ad.events.closed();
    f.advance(INTERSTITIAL_GAP);
  }
  const count = f.requests.length;
  f.manager.prepare("interstitial");
  let completed = false;
  f.manager.finishReport(0, () => {
    completed = true;
  });
  assert.equal(completed, true);
  assert.equal(f.requests.length, count);
  await f.manager.flush();
  assert.equal(JSON.parse(f.saved()!).interstitials, 3);
});
test("earned reward is honored in memory if local persistence fails", async (t) => {
  let events!: AdEvents;
  const manager = new FullScreenAds(
    { interstitial: null, rewarded: "test-r" },
    (_, __, callbacks) => {
      events = callbacks;
      return { load() {}, async show() {}, destroy() {} };
    },
    {
      get: async () => null,
      put: async () => {
        throw Error("storage unavailable");
      },
    },
    () => {},
  );
  t.after(() => manager.dispose());
  await manager.start();
  manager.setPermission(true);
  manager.setEligibility(false, true);
  manager.prepare("rewarded");
  events.loaded();
  assert.equal(manager.watchReward(), true);
  events.earned();
  events.closed();
  await manager.flush();
  assert.equal(manager.snapshot().adFree, true);
  assert.equal(manager.snapshot().storageReady, false);
  assert.equal(manager.watchReward(), false);
});
test("rewarded and interstitial preload when consent and hydration are ready, before Profile opens", async (t) => {
  const f = await fixture(t);
  f.manager.setEligibility(true, true);
  f.manager.setPermission(true);
  assert.deepEqual(f.requests.map((r) => r.kind).sort(), [
    "interstitial",
    "rewarded",
  ]);
  for (const request of f.requests) request.events.loaded();
  assert.equal(f.manager.snapshot().rewardReady, true);
  assert.equal(
    f.requests.every((r) => r.shown === 0),
    true,
  );
});
test("Profile can preload reward when eligibility arrives after consent", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  assert.equal(f.requests.length, 0);
  f.manager.setEligibility(false, true);
  assert.equal(f.requests.length, 1);
  assert.equal(f.requests[0].kind, "rewarded");
});
test("reward failures retry without reopening Profile, with a bounded one-minute interval", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(false, true);
  f.latest("rewarded").events.error();
  assert.equal(f.manager.snapshot().rewardRetryAt, f.now() + 60000);
  f.advance(59999);
  t.mock.timers.tick(59999);
  assert.equal(f.requests.length, 1);
  f.advance(1);
  t.mock.timers.tick(1);
  assert.equal(f.requests.length, 2);
  f.latest("rewarded").events.error();
  f.advance(60000);
  t.mock.timers.tick(60000);
  assert.equal(f.requests.length, 3);
  f.latest("rewarded").events.error();
  f.advance(60000);
  t.mock.timers.tick(60000);
  assert.equal(f.requests.length, 3);
  assert.equal(
    f.requests.every((r) => r.shown === 0),
    true,
  );
});
test("background cancels scheduled retries and foreground resumes eligible preloads", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(false, true);
  f.latest("rewarded").events.error();
  f.manager.setEligibility(false, false);
  f.advance(120000);
  t.mock.timers.tick(120000);
  assert.equal(f.requests.length, 1);
  f.manager.setEligibility(false, true);
  assert.equal(f.requests.length, 2);
});
test("the third completed work task can show a ready capped interstitial after warmup", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const ad = f.latest("interstitial");
  ad.events.loaded();
  f.advance(90000);
  for (let i = 0; i < 2; i++) f.manager.workCompleted();
  assert.equal(ad.shown, 0);
  f.manager.workCompleted();
  assert.equal(ad.shown, 1);
  ad.events.closed();
  await f.manager.flush();
  assert.equal(JSON.parse(f.saved()!).interstitials, 1);
});
test("work batch skips a missing ad and never shows it automatically when loading finishes", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  f.advance(90000);
  for (let i = 0; i < 4; i++) f.manager.workCompleted();
  const ad = f.latest("interstitial");
  ad.events.loaded();
  assert.equal(ad.shown, 0);
  f.manager.workCompleted();
  assert.equal(ad.shown, 1);
});
test("save-and-add-another never shows a full-screen ad over the open form", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const ad = f.latest("interstitial");
  ad.events.loaded();
  f.advance(90000);
  f.manager.setEligibility(false, true);
  for (let i = 0; i < 4; i++) f.manager.workCompleted();
  assert.equal(ad.shown, 0);
  f.manager.setEligibility(true, true);
  assert.equal(ad.shown, 0);
  f.manager.workCompleted();
  assert.equal(ad.shown, 1);
});
test("time spent entering work counts for warmup but cannot show an ad inside the form", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const ad = f.latest("interstitial");
  ad.events.loaded();
  f.manager.setEligibility(false, true);
  f.advance(90000);
  for (let i = 0; i < 3; i++) f.manager.workCompleted();
  assert.equal(f.manager.activeMilliseconds(), 0);
  assert.equal(ad.shown, 0);
  f.manager.setEligibility(true, true);
  f.manager.workCompleted();
  assert.equal(ad.shown, 1);
});
test("work and report completion share the same three-per-session interstitial cap", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  f.advance(90000);
  let ad = f.latest("interstitial");
  ad.events.loaded();
  f.manager.finishReport(0, () => {});
  ad.events.closed();
  f.advance(INTERSTITIAL_GAP);
  f.manager.prepare("interstitial");
  ad = f.latest("interstitial");
  ad.events.loaded();
  for (let i = 0; i < 4; i++) f.manager.workCompleted();
  assert.equal(ad.shown, 1);
  ad.events.closed();
  f.advance(INTERSTITIAL_GAP);
  f.manager.prepare("interstitial");
  ad = f.latest("interstitial");
  ad.events.loaded();
  for (let i = 0; i < 3; i++) f.manager.workCompleted();
  assert.equal(ad.shown, 1);
  ad.events.closed();
  f.advance(INTERSTITIAL_GAP);
  const count = f.requests.filter((r) => r.kind === "interstitial").length;
  for (let i = 0; i < 8; i++) f.manager.workCompleted();
  assert.equal(
    f.requests.filter((r) => r.kind === "interstitial").length,
    count,
  );
});
test("refreshing preferences after a failed save never erases the in-memory earned reward", async (t) => {
  let events!: AdEvents;
  const m = new FullScreenAds(
    { interstitial: null, rewarded: "test-r" },
    (_, __, callbacks) => {
      events = callbacks;
      return { load() {}, async show() {}, destroy() {} };
    },
    {
      get: async () => null,
      put: async () => {
        throw Error("unavailable");
      },
    },
    () => {},
  );
  t.after(() => m.dispose());
  await m.start();
  m.setPermission(true);
  m.setEligibility(false, true);
  events.loaded();
  m.watchReward();
  events.earned();
  events.closed();
  await m.flush();
  const until = m.snapshot().adFreeUntil;
  await m.start();
  assert.equal(m.snapshot().adFreeUntil, until);
});

async function opening(t: TestContext, overrides = {}) {
  const stored = JSON.stringify({
    ...emptyHistory(1800000000000),
    launches: 2,
    ...overrides,
  });
  const f = await fixture(t, stored, true);
  f.manager.beginLaunch();
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  return f;
}
function returnToApp(
  f: Awaited<ReturnType<typeof fixture>>,
  eligible = true,
  interactive = true,
  away = 30000,
) {
  f.manager.appState("background");
  f.manager.setEligibility(false, false);
  f.advance(away);
  f.manager.appState("active");
  f.manager.setEligibility(eligible, interactive);
}

test("old preferences migrate app-open counters and corrupt counters fail closed", () => {
  const old = {
    version: 1,
    day: utcDay(1800000000000),
    interstitials: 0,
    lastFullScreen: 0,
    adFreeUntil: 0,
  };
  const migrated = readHistory(JSON.stringify(old), 1800000000000);
  assert.equal(migrated.launches, 0);
  assert.equal(migrated.appOpens, 0);
  assert.throws(() =>
    readHistory(JSON.stringify({ ...old, appOpens: -1 }), 1800000000000),
  );
});
test("app open skips the first two launches and launch counting is idempotent", async (t) => {
  const f = await fixture(t, null, true);
  f.manager.beginLaunch();
  f.manager.beginLaunch();
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  assert.equal(
    f.requests.some((r) => r.kind === "appOpen"),
    false,
  );
  await f.manager.flush();
  assert.equal(JSON.parse(f.saved()!).launches, 1);
});
test("startup skips immediately without inventory and a late load never shows", async (t) => {
  const f = await opening(t);
  let done = 0;
  f.manager.startupAd(() => done++);
  assert.equal(done, 1);
  const ad = f.latest("appOpen");
  ad.events.loaded();
  assert.equal(ad.shown, 0);
});
test("ready startup ad closes exactly once and shares the fullscreen lock", async (t) => {
  const f = await opening(t);
  let done = 0;
  const ad = f.latest("appOpen");
  ad.events.loaded();
  f.latest("rewarded").events.loaded();
  f.manager.startupAd(() => done++);
  assert.equal(ad.shown, 1);
  assert.equal(done, 0);
  assert.equal(f.manager.watchReward(), false);
  ad.events.closed();
  ad.events.closed();
  assert.equal(done, 1);
  await f.manager.flush();
  assert.equal(JSON.parse(f.saved()!).appOpens, 1);
});
test("preloaded app open enforces two presentations per session", async (t) => {
  const f = await opening(t);
  let ad = f.latest("appOpen");
  ad.events.loaded();
  returnToApp(f);
  assert.equal(ad.shown, 1);
  ad.events.closed();
  f.advance(3 * 60000);
  f.manager.prepare("appOpen");
  ad = f.latest("appOpen");
  ad.events.loaded();
  returnToApp(f);
  assert.equal(ad.shown, 1);
  ad.events.closed();
  f.advance(3 * 60000);
  const count = f.requests.filter((r) => r.kind === "appOpen").length;
  f.manager.prepare("appOpen");
  returnToApp(f);
  assert.equal(f.requests.filter((r) => r.kind === "appOpen").length, count);
  assert.equal(
    f.requests
      .filter((r) => r.kind === "appOpen")
      .reduce((n, r) => n + r.shown, 0),
    2,
  );
});
test("short app switches and inactive notification interruptions do not show", async (t) => {
  const f = await opening(t);
  const ad = f.latest("appOpen");
  ad.events.loaded();
  returnToApp(f, true, true, 10000);
  assert.equal(ad.shown, 0);
  f.manager.appState("inactive");
  f.advance(30000);
  f.manager.appState("active");
  f.manager.setEligibility(true, true);
  assert.equal(ad.shown, 0);
});
test("returning to a lock or form consumes the opportunity without delayed ads", async (t) => {
  for (const interactive of [false, true]) {
    const f = await opening(t);
    const ad = f.latest("appOpen");
    ad.events.loaded();
    returnToApp(f, false, interactive);
    assert.equal(ad.shown, 0);
    f.manager.setEligibility(true, true);
    assert.equal(ad.shown, 0);
  }
});
test("late inventory after a return waits for a new foreground transition", async (t) => {
  const f = await opening(t);
  const ad = f.latest("appOpen");
  returnToApp(f);
  ad.events.loaded();
  assert.equal(ad.shown, 0);
  returnToApp(f);
  assert.equal(ad.shown, 1);
});
test("app-open daily cap and gap after another fullscreen are enforced", async (t) => {
  const capped = await opening(t, { appOpens: 4 });
  assert.equal(
    capped.requests.some((r) => r.kind === "appOpen"),
    false,
  );
  const f = await opening(t);
  const open = f.latest("appOpen");
  open.events.loaded();
  const reward = f.latest("rewarded");
  reward.events.loaded();
  f.manager.watchReward();
  f.advance(5 * 60000);
  reward.events.closed();
  returnToApp(f);
  assert.equal(open.shown, 0);
  f.advance(4 * 60000);
  returnToApp(f);
  assert.equal(open.shown, 1);
});
test("earning the ad-free hour discards app-open inventory and suppresses returns", async (t) => {
  const f = await opening(t);
  const open = f.latest("appOpen");
  open.events.loaded();
  const reward = f.latest("rewarded");
  reward.events.loaded();
  f.manager.watchReward();
  reward.events.earned();
  reward.events.closed();
  assert.equal(open.destroyed, true);
  returnToApp(f);
  assert.equal(open.shown, 0);
});
test("consent revocation discards app-open inventory and blocks startup", async (t) => {
  const f = await opening(t);
  const ad = f.latest("appOpen");
  ad.events.loaded();
  f.manager.setPermission(false);
  assert.equal(ad.destroyed, true);
  let done = 0;
  f.manager.startupAd(() => done++);
  assert.equal(done, 1);
  assert.equal(ad.shown, 0);
});
test("app-open cache expires before four hours and failed presentation releases startup", async (t) => {
  const f = await opening(t);
  let ad = f.latest("appOpen");
  ad.events.loaded();
  f.advance(3 * HOUR);
  let done = 0;
  f.manager.startupAd(() => done++);
  assert.equal(done, 1);
  assert.equal(ad.shown, 0);
  f.manager.warm();
  ad = f.latest("appOpen");
  ad.events.loaded();
  ad.reject = true;
  f.manager.startupAd(() => done++);
  await Promise.resolve();
  assert.equal(done, 2);
  assert.equal(f.manager.snapshot().showing, false);
});

test("cold-start inventory can show inside the bounded loading screen only", async (t) => {
  const f = await opening(t);
  let done = 0;
  f.manager.startupAd(() => done++, 1500);
  const ad = f.latest("appOpen");
  assert.equal(done, 0);
  ad.events.loaded();
  assert.equal(ad.shown, 1);
  assert.equal(done, 0);
  ad.events.closed();
  assert.equal(done, 1);
});
test("cold-start deadline skips slow inventory and cannot show over main content", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const f = await opening(t);
  let done = 0;
  f.manager.startupAd(() => done++, 1500);
  f.advance(1500);
  t.mock.timers.tick(1500);
  assert.equal(done, 1);
  const ad = f.latest("appOpen");
  ad.events.loaded();
  assert.equal(ad.shown, 0);
});
test("backgrounding or opening a form cancels a pending startup window", async (t) => {
  const f = await opening(t);
  let done = 0;
  f.manager.startupAd(() => done++, 1500);
  f.manager.setEligibility(false, true);
  assert.equal(done, 1);
  const ad = f.latest("appOpen");
  ad.events.loaded();
  assert.equal(ad.shown, 0);
  f.manager.setEligibility(true, true);
  assert.equal(ad.shown, 0);
});

test("higher-frequency policy retains explicit engagement and cooldown boundaries", () => {
  const now = 1800000000000,
    h = emptyHistory(now);
  assert.equal(AD_LIMITS.workBatch, 3);
  assert.equal(interstitialAllowed(h, now, 2, 60000, 20000), true);
  assert.equal(interstitialAllowed(h, now, 0, 59999, 20000), false);
  assert.equal(interstitialAllowed(h, now, 0, 60000, 19999), false);
  assert.equal(
    interstitialAllowed({ ...h, interstitials: 7 }, now, 0, 60000, 20000),
    true,
  );
  assert.equal(
    interstitialAllowed({ ...h, interstitials: 8 }, now, 0, 60000, 20000),
    false,
  );
  assert.equal(
    interstitialAllowed(
      { ...h, lastFullScreen: now - 119999 },
      now,
      0,
      60000,
      20000,
    ),
    false,
  );
  assert.equal(
    interstitialAllowed(
      { ...h, lastFullScreen: now - 120000 },
      now,
      0,
      60000,
      20000,
    ),
    true,
  );
});
test("app-open return gap is enforced at the three-minute boundary", async (t) => {
  const f = await opening(t, { lastFullScreen: 1800000000000 });
  const ad = f.latest("appOpen");
  ad.events.loaded();
  f.advance(119999);
  returnToApp(f);
  assert.equal(ad.shown, 0);
  f.advance(1);
  returnToApp(f);
  assert.equal(ad.shown, 1);
});

test("new work cannot trigger an interstitial before sixty active seconds", async (t) => {
  const f = await fixture(t);
  f.manager.setPermission(true);
  f.manager.setEligibility(true, true);
  const ad = f.latest("interstitial");
  ad.events.loaded();
  f.advance(59999);
  for (let i = 0; i < 3; i++) f.manager.workCompleted();
  assert.equal(ad.shown, 0);
  f.advance(1);
  assert.equal(ad.shown, 0);
  f.manager.workCompleted();
  assert.equal(ad.shown, 1);
});
