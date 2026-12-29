import { strict as assert } from "node:assert";
import { test } from "node:test";
import { bannerUnit, ConsentPort, gatherAdsConsent } from "../src/ads/policy";

test("release never falls back to test or unconfirmed publisher units", () => {
  const id = "ca-app-pub-3399958321382235/1234567890";
  assert.equal(
    bannerUnit(true, { productionEnabled: false, bannerUnitId: "" }, "test"),
    "test",
  );
  assert.equal(
    bannerUnit(false, { productionEnabled: false, bannerUnitId: id }, "test"),
    null,
  );
  assert.equal(
    bannerUnit(false, { productionEnabled: true, bannerUnitId: "" }, "test"),
    null,
  );
  assert.equal(
    bannerUnit(
      false,
      {
        productionEnabled: true,
        bannerUnitId: "ca-app-pub-6812441129105873/2016733406",
      },
      "test",
    ),
    null,
  );
  assert.equal(
    bannerUnit(false, { productionEnabled: true, bannerUnitId: id }, "test"),
    id,
  );
});
function port(canRequestAds: boolean, broken = false) {
  const calls: string[] = [];
  const sdk: ConsentPort = {
    requestInfoUpdate: async () => {
      calls.push("update");
      if (broken) throw Error("offline");
    },
    loadAndShowConsentFormIfRequired: async () => {
      calls.push("form");
    },
    getConsentInfo: async () => {
      calls.push("info");
      return { canRequestAds, privacyOptionsRequirementStatus: "REQUIRED" };
    },
  };
  return { sdk, calls };
}
test("consent refresh and form finish before checking ad permission", async () => {
  const { sdk, calls } = port(true);
  assert.equal((await gatherAdsConsent(sdk, () => true))?.canRequestAds, true);
  assert.deepEqual(calls, ["update", "form", "info"]);
});
test("denial or unknown cached state does not grant ad permission", async () => {
  const { sdk } = port(false, true);
  assert.equal((await gatherAdsConsent(sdk, () => true))?.canRequestAds, false);
  sdk.getConsentInfo = async () => {
    throw Error("unavailable");
  };
  assert.equal(await gatherAdsConsent(sdk, () => true), null);
});
test("offline consent refresh can use a previously valid SDK decision", async () => {
  const { sdk, calls } = port(true, true);
  assert.equal((await gatherAdsConsent(sdk, () => true))?.canRequestAds, true);
  assert.deepEqual(calls, ["update", "info"]);
});
test("opening a sheet, locking or backgrounding cancels pending form presentation", async () => {
  const { sdk, calls } = port(true);
  assert.equal(await gatherAdsConsent(sdk, () => false), null);
  assert.deepEqual(calls, ["update"]);
});
