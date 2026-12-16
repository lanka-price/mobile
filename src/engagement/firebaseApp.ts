import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { fetchAndActivate, getRemoteConfig, getValue, type RemoteConfig } from 'firebase/remote-config';

/**
 * Client Firebase app for Remote Config only.
 * Push uses expo-notifications + google-services; media uses Supabase Storage.
 */
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? 'lanka-price',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID ?? '',
};

export function getFirebaseApp(): FirebaseApp | null {
  if (!firebaseConfig.apiKey || !firebaseConfig.appId) return null;
  if (getApps().length) return getApps()[0]!;
  return initializeApp(firebaseConfig);
}

export function getAppRemoteConfig(): RemoteConfig | null {
  const app = getFirebaseApp();
  if (!app) return null;
  const rc = getRemoteConfig(app);
  rc.settings.minimumFetchIntervalMillis = __DEV__ ? 60_000 : 3_600_000;
  return rc;
}

export async function fetchFirebaseEngagementValues(defaults: Record<string, string>) {
  const config = getAppRemoteConfig();
  if (!config) return null;
  config.defaultConfig = defaults;
  await fetchAndActivate(config).catch(() => false);
  return {
    home_banner: getValue(config, 'home_banner').asString(),
    home_popup: getValue(config, 'home_popup').asString(),
  };
}
