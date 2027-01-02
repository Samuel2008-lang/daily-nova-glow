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

// Share one initialization promise so the hook's mount effect and an ad action
// cannot race by initializing the native SDK twice.
let admobInitialization: Promise<typeof import("@capacitor-community/admob").AdMob> | null = null;

const initializeAdMob = async () => {
  if (!admobInitialization) {
    admobInitialization = (async () => {
      const { AdMob } = await import("@capacitor-community/admob");
      await AdMob.initialize({ initializeForTesting: false });
      return AdMob;
    })().catch((error) => {
      admobInitialization = null;
      throw error;
    });
  }
  return admobInitialization;
};

export const useAdMob = () => {
  useEffect(() => {
    if (!isNative()) return;

    void initializeAdMob().catch((error) => {
      console.error("Failed to initialize AdMob:", error);
    });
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
      const { AdMob } = await initializeAdMob();
      const { RewardAdPluginEvents } = await import("@capacitor-community/admob");

      return await new Promise((resolve) => {
        let resolved = false;
        const listeners: AdListener[] = [];
        let timeout: number | null = null;
        const settle = (result: "rewarded" | "dismissed" | "failed") => {
          if (resolved) return;
          resolved = true;
          if (timeout !== null) window.clearTimeout(timeout);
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
            timeout = window.setTimeout(() => settle("failed"), 60_000);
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
      const { AdMob } = await initializeAdMob();

      // App Open is a separate ad format. Never load an App Open unit through
      // the interstitial API; use the dedicated plugin methods instead.
      await AdMob.loadAppOpen({ adId: AD_CONFIG.appOpen });
      const { value: isLoaded } = await AdMob.isAppOpenLoaded({ adId: AD_CONFIG.appOpen });
      if (isLoaded) {
        await AdMob.showAppOpen({ adId: AD_CONFIG.appOpen });
      }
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
