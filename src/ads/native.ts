import { AppState } from "react-native";
import {
  AdEventType,
  InterstitialAd,
  AppOpenAd,
  RewardedAd,
  RewardedAdEventType,
} from "react-native-google-mobile-ads";
import { AdFactory } from "./fullscreen";
import { adFailureCode } from "./policy";

export const createFullScreenAd: AdFactory = (format, id, events) => {
  const loaded = () => {
    console.info(`[DailyWorkAds] ${format}: loaded`);
    events.loaded();
  };
  const failed = (error: Error) => {
    console.info(`[DailyWorkAds] ${format}: failed (${adFailureCode(error)})`);
    events.error();
  };
  const ad =
    format === "interstitial"
      ? InterstitialAd.createForAdRequest(id)
      : format === "appOpen"
        ? AppOpenAd.createForAdRequest(id)
        : RewardedAd.createForAdRequest(id);
  const remove: (() => void)[] = [];
  if (ad instanceof RewardedAd) {
    remove.push(ad.addAdEventListener(AdEventType.ERROR, failed));
    remove.push(ad.addAdEventListener(AdEventType.CLOSED, events.closed));
    remove.push(ad.addAdEventListener(RewardedAdEventType.LOADED, loaded));
    remove.push(
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, events.earned),
    );
  } else {
    remove.push(ad.addAdEventListener(AdEventType.ERROR, failed));
    remove.push(ad.addAdEventListener(AdEventType.CLOSED, events.closed));
    remove.push(ad.addAdEventListener(AdEventType.LOADED, loaded));
  }
  if (ad instanceof RewardedAd)
    remove.push(
      ad.addAdEventListener(AdEventType.OPENED, () =>
        console.info(`[DailyWorkAds] ${format}: opened`),
      ),
    );
  else
    remove.push(
      ad.addAdEventListener(AdEventType.OPENED, () =>
        console.info(`[DailyWorkAds] ${format}: opened`),
      ),
    );
  return {
    load: () => ad.load(),
    show: async () => {
      if (AppState.currentState !== "active") throw Error("App not active");
      await ad.show();
    },
    destroy: () => remove.forEach((unsubscribe) => unsubscribe()),
  };
};
