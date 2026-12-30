import React, { useEffect, useState } from 'react';
import DynamicBanner from './DynamicBanner';
import PromoDrawer from './PromoDrawer';
import { useI18n } from '../i18n/I18nContext';
import { registerForPushNotifications } from './push';
import {
  bannerSignature,
  dismissBanner,
  fetchEngagementConfig,
  isBannerDismissed,
  markPopupSeen,
  shouldShowPopup,
} from './remoteConfig';
import { EMPTY_BANNER, EMPTY_POPUP, type HomeBannerConfig, type HomePopupConfig } from './types';

type Props = {
  /** When true, register for push (call once after boot). */
  enablePush?: boolean;
};

/**
 * Loads Remote Config engagement surfaces and optionally registers FCM.
 * Place near the top of Home (banner) — popup overlays the app.
 */
export function useEngagement(enablePush = true) {
  const [banner, setBanner] = useState<HomeBannerConfig>(EMPTY_BANNER);
  const [popup, setPopup] = useState<HomePopupConfig>(EMPTY_POPUP);
  const [showBanner, setShowBanner] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const { t, language } = useI18n();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (enablePush) {
        registerForPushNotifications(language, {
          title: t('pushAskTitle'),
          body: t('pushAskBody'),
          allow: t('pushAskAllow'),
          skip: t('pushAskSkip'),
        }).catch(() => null);
      }
      const { banner: b, popup: p } = await fetchEngagementConfig();
      if (cancelled) return;
      setBanner(b);
      setPopup(p);
      if (b.enabled) {
        const dismissed = await isBannerDismissed(bannerSignature(b));
        if (!cancelled) setShowBanner(!dismissed);
      }
      if (await shouldShowPopup(p)) {
        if (!cancelled) setShowPopup(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enablePush, language, t]);

  const onDismissBanner = () => {
    setShowBanner(false);
    dismissBanner(bannerSignature(banner)).catch(() => {});
  };

  const onClosePopup = () => {
    setShowPopup(false);
    if (popup.id) markPopupSeen(popup.id).catch(() => {});
  };

  return {
    banner: showBanner ? banner : EMPTY_BANNER,
    onDismissBanner,
    popup,
    showPopup,
    onClosePopup,
  };
}

export function EngagementBannerSlot({ enablePush = false }: Props) {
  const { banner, onDismissBanner, popup, showPopup, onClosePopup } = useEngagement(enablePush);
  return (
    <>
      <DynamicBanner banner={banner} onDismiss={banner.dismissible === false ? undefined : onDismissBanner} />
      <PromoDrawer popup={popup} visible={showPopup} onClose={onClosePopup} />
    </>
  );
}
