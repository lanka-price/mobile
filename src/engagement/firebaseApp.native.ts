import { fetchAndActivate, getRemoteConfig, getValue, setConfigSettings, setDefaults } from '@react-native-firebase/remote-config';

export async function fetchFirebaseEngagementValues(defaults: Record<string, string>) {
  const config = getRemoteConfig();
  await setConfigSettings(config, { minimumFetchIntervalMillis: __DEV__ ? 60_000 : 3_600_000 });
  await setDefaults(config, defaults);
  await fetchAndActivate(config).catch(() => false);
  return {
    home_banner: getValue(config, 'home_banner').asString(),
    home_popup: getValue(config, 'home_popup').asString(),
  };
}
