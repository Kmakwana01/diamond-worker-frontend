import { strict as assert } from "node:assert";
import { test } from "node:test";
import { rewardState } from "../src/ads/reward";
import { adFailureCode } from "../src/ads/policy";

const base = {
  configured: true,
  adFree: false,
  storageReady: true,
  storageError: false,
  preparing: false,
  changing: false,
  ready: false,
  rewardReady: false,
  rewardLoading: false,
  retryAt: 0,
  now: 1000,
};
test("reward card remains visible while SDK/consent readiness is pending", () => {
  assert.equal(rewardState(base), "enable");
  assert.equal(rewardState({ ...base, preparing: true }), "preparing");
  assert.equal(rewardState({ ...base, storageReady: false }), "checking");
});
test("saved earned reward remains visible even before the ad SDK is ready", () => {
  assert.equal(rewardState({ ...base, adFree: true }), "active");
  assert.equal(
    rewardState({
      ...base,
      adFree: true,
      storageReady: false,
      storageError: true,
    }),
    "active",
  );
});
test("retry countdown expires into an actionable state instead of hiding the card", () => {
  assert.equal(rewardState({ ...base, ready: true, retryAt: 2000 }), "waiting");
  assert.equal(
    rewardState({ ...base, ready: true, retryAt: 2000, now: 2000 }),
    "retry",
  );
  assert.equal(
    rewardState({ ...base, ready: true, rewardLoading: true }),
    "loading",
  );
  assert.equal(
    rewardState({ ...base, ready: true, rewardReady: true }),
    "ready",
  );
});
test("diagnostic codes never print SDK error messages or request URLs", () => {
  assert.equal(
    adFailureCode({ code: "googleMobileAds/no-fill" }),
    "googleMobileAds/no-fill",
  );
  assert.equal(
    adFailureCode(new Error("https://example.com/?secret=value")),
    "unknown",
  );
  assert.equal(
    adFailureCode({ code: "https://example.com/?secret=value" }),
    "unknown",
  );
});
