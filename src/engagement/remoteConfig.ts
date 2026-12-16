import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchFirebaseEngagementValues } from './firebaseApp';
import { EMPTY_BANNER, EMPTY_POPUP, type HomeBannerConfig, type HomePopupConfig } from './types';

const DISMISS_BANNER_KEY = '@lp_banner_dismissed_v1';
const DISMISS_POPUP_KEY = '@lp_popup_dismissed_v1';

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return { ...fallback, ...JSON.parse(raw) } as T;
  } catch {
    return fallback;
  }
}

export async function fetchEngagementConfig(): Promise<{
  banner: HomeBannerConfig;
  popup: HomePopupConfig;
}> {
  const values = await fetchFirebaseEngagementValues({
    home_banner: JSON.stringify(EMPTY_BANNER),
    home_popup: JSON.stringify(EMPTY_POPUP),
  }).catch(() => null);
  return {
    banner: values ? parseJson(values.home_banner, EMPTY_BANNER) : EMPTY_BANNER,
    popup: values ? parseJson(values.home_popup, EMPTY_POPUP) : EMPTY_POPUP,
  };
}

export async function shouldShowPopup(popup: HomePopupConfig): Promise<boolean> {
  if (!popup.enabled || !popup.id) return false;
  const freq = popup.frequency ?? 'once_per_id';
  if (freq === 'always') return true;
  const raw = await AsyncStorage.getItem(DISMISS_POPUP_KEY);
  const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
  const prev = map[popup.id];
  if (!prev) return true;
  if (freq === 'once_per_id') return false;
  if (freq === 'once_per_day') {
    const day = new Date().toISOString().slice(0, 10);
    return prev.slice(0, 10) !== day;
  }
  return true;
}

export async function markPopupSeen(popupId: string): Promise<void> {
  const raw = await AsyncStorage.getItem(DISMISS_POPUP_KEY);
  const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
  map[popupId] = new Date().toISOString();
  await AsyncStorage.setItem(DISMISS_POPUP_KEY, JSON.stringify(map));
}

export async function isBannerDismissed(signature: string): Promise<boolean> {
  const prev = await AsyncStorage.getItem(DISMISS_BANNER_KEY);
  return prev === signature;
}

export async function dismissBanner(signature: string): Promise<void> {
  await AsyncStorage.setItem(DISMISS_BANNER_KEY, signature);
}

export function bannerSignature(banner: HomeBannerConfig): string {
  return [banner.title, banner.body, banner.imageUrl, banner.ctaUrl].join('|');
}
