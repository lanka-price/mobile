import { fetchAndActivate, getRemoteConfig, getValue } from '@react-native-firebase/remote-config';

export async function fetchFirebaseEngagementValues(defaults: Record<string, string>) {
  const config = getRemoteConfig();
  config.settings = { ...config.settings, minimumFetchIntervalMillis: __DEV__ ? 60_000 : 3_600_000 };
  config.defaultConfig = defaults;
  await fetchAndActivate(config).catch(() => false);
  return {
    home_banner: getValue(config, 'home_banner').asString(),
    home_popup: getValue(config, 'home_popup').asString(),
  };
}
