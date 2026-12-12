import { useEffect, useCallback } from "react";
import { Capacitor } from "@capacitor/core";

// AdMob configuration
const AD_CONFIG = {
  appId: "ca-app-pub-1017007756363897~9648031243",
  banner: "ca-app-pub-1017007756363897/5113899609",
  interstitial: "ca-app-pub-1017007756363897/5156382503",
  rewarded: "ca-app-pub-1017007756363897/4821324675",
  rewardedInterstitial: "ca-app-pub-1017007756363897/4718109242",
  appOpen: "ca-app-pub-1017007756363897/5956198244",
  nativeAdvanced: "ca-app-pub-1017007756363897/3651729143",
};

const isNative = () => Capacitor.isNativePlatform();
type AdListener = { remove: () => void };

export const useAdMob = () => {
  useEffect(() => {
    const initAdMob = async () => {
      if (!isNative()) return;

      try {
        const { AdMob } = await import("@capacitor-community/admob");
        await AdMob.initialize({ initializeForTesting: false });
      } catch (error) {
        console.error("Failed to initialize AdMob:", error);
      }
    };

    void initAdMob();
  }, []);

  const showBanner = useCallback(async (
    position: "top" | "bottom" = "bottom",
    onVisible?: () => void,
    onFailed?: () => void,
  ): Promise<boolean> => {
    if (!isNative()) return false;

    try {
      const { AdMob, BannerAdPosition, BannerAdSize, BannerAdPluginEvents } = await import("@capacitor-community/admob");
      let settled = false;
      const listeners: AdListener[] = [];
      const cleanupBannerListeners = () => {
        listeners.splice(0).forEach((listener) => listener.remove());
      };

      listeners.push(await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
        settled = true;
        onVisible?.();
        cleanupBannerListeners();
      }));
      listeners.push(await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
        settled = true;
        onFailed?.();
        cleanupBannerListeners();
      }));
      listeners.push(await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (info: { height?: number }) => {
        if (Number(info.height || 0) > 0) {
          settled = true;
          onVisible?.();
          cleanupBannerListeners();
        }
      }));

      await AdMob.showBanner({
        adId: AD_CONFIG.banner,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: position === "top" ? BannerAdPosition.TOP_CENTER : BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
      });
      window.setTimeout(() => {
        if (!settled) cleanupBannerListeners();
      }, 5000);
      return true;
    } catch (error) {
      console.error("Failed to show banner ad:", error);
      onFailed?.();
      return false;
    }
  }, []);

  const hideBanner = useCallback(async () => {
    if (!isNative()) return;

    try {
      const { AdMob } = await import("@capacitor-community/admob");
      await AdMob.hideBanner();
    } catch (error) {
      console.error("Failed to hide banner ad:", error);
    }
  }, []);

  const showInterstitial = useCallback(async () => {
    if (!isNative()) return;

    try {
      const { AdMob } = await import("@capacitor-community/admob");
      await AdMob.prepareInterstitial({ adId: AD_CONFIG.interstitial });
      await AdMob.showInterstitial();
    } catch (error) {
      console.error("Failed to show interstitial ad:", error);
    }
  }, []);

  const showRewarded = useCallback(async (): Promise<"rewarded" | "dismissed" | "failed"> => {
    if (!isNative()) return "failed";

    try {
      const { AdMob, RewardAdPluginEvents } = await import("@capacitor-community/admob");

      return await new Promise((resolve) => {
        let resolved = false;
        const listeners: AdListener[] = [];
        const settle = (result: "rewarded" | "dismissed" | "failed") => {
          if (resolved) return;
          resolved = true;
          listeners.splice(0).forEach((listener) => listener.remove());
          resolve(result);
        };

        void (async () => {
          try {
            listeners.push(await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => settle("rewarded")));
            listeners.push(await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => settle("dismissed")));
            listeners.push(await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, () => settle("failed")));
            listeners.push(await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => settle("failed")));

            await AdMob.prepareRewardVideoAd({ adId: AD_CONFIG.rewarded });
            const directReward = await AdMob.showRewardVideoAd();
            if (directReward) settle("rewarded");
          } catch (error) {
            console.error("Failed to show rewarded ad:", error);
            settle("failed");
          }
        })();
      });
    } catch (error) {
      console.error("Failed to load AdMob plugin:", error);
      return "failed";
    }
  }, []);

  const showAppOpenAd = useCallback(async () => {
    if (!isNative()) return;

    try {
      const { AdMob } = await import("@capacitor-community/admob");
      await AdMob.prepareInterstitial({ adId: AD_CONFIG.appOpen });
      await AdMob.showInterstitial();
    } catch (error) {
      console.error("Failed to show app-open ad:", error);
    }
  }, []);

  return {
    showBanner,
    hideBanner,
    showInterstitial,
    showRewarded,
    showAppOpenAd,
    isNative: isNative(),
  };
};
