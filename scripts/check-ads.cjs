const config = require("../src/ads/config.json");
const app = require("../app.json");
const id = "ca-app-pub-3399958321382235~3051662879";
if (
  app["react-native-google-mobile-ads"].android_app_id !== id ||
  !app["react-native-google-mobile-ads"].delay_app_measurement_init ||
  app.expo.android.blockedPermissions.includes(
    "com.google.android.gms.permission.AD_ID",
  )
) {
  throw Error(
    "AdMob App ID, delayed measurement or AD_ID configuration is inconsistent.",
  );
}
const units = [
  config.bannerUnitId,
  config.interstitialUnitId,
  config.rewardedUnitId,
  config.appOpenUnitId,
];
if (
  units.some((id) => !/^ca-app-pub-3399958321382235\/\d{10}$/.test(id || "")) ||
  new Set(units).size !== 4
) {
  throw Error(
    "Banner, interstitial, rewarded and app open require four distinct confirmed Ad Unit IDs from this publisher.",
  );
}
if (
  !config.productionEnabled ||
  !/^ca-app-pub-3399958321382235\/\d{10}$/.test(config.bannerUnitId)
) {
  throw Error(
    "Live ads are disabled or the confirmed banner unit is missing. Configure src/ads/config.json before preparing an ads release.",
  );
}
console.log(
  "AdMob production configuration passes static checks. Console setup and device tests are still required.",
);
