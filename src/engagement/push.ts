import { Alert, Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { flags } from '../config/flags';
import { readCache, writeCache } from '../data/cache';

const API = (process.env.EXPO_PUBLIC_INTELLIGENCE_API_URL ?? '').replace(/\/$/, '');

export const DISTRICTS = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota',
  'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale',
  'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura',
  'Trincomalee', 'Vavuniya',
];

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function savedPushDistrict(): Promise<string | undefined> {
  return (await readCache<string>('push-district')) ?? undefined;
}

export async function savePushDistrict(district: string): Promise<void> {
  await writeCache('push-district', district);
}

async function registerToken(district?: string, language?: string): Promise<void> {
  const platform = Platform.OS;
  if (!API || !Device.isDevice || (platform !== 'android' && platform !== 'ios')) return;
  if (platform === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Lanka Price',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!permission.granted) return;
  const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
  await fetch(`${API}/api/ai/push/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, platform, district, language }),
  });
}

/** Asks once, with a farmer-facing reason, then registers an Expo push token. */
export async function registerForPushNotifications(language: string, rationale: { title: string; body: string; allow: string; skip: string }): Promise<void> {
  if (!flags.push) return;
  const asked = await readCache<boolean>('push-asked');
  if (!asked) {
    const allowed = await new Promise<boolean>((resolve) => {
      Alert.alert(rationale.title, rationale.body, [
        { text: rationale.skip, style: 'cancel', onPress: () => resolve(false) },
        { text: rationale.allow, onPress: () => resolve(true) },
      ]);
    });
    await writeCache('push-asked', true);
    if (!allowed) return;
  }
  await registerToken(await savedPushDistrict(), language);
}

export async function updatePushDistrict(district: string, language: string): Promise<void> {
  await savePushDistrict(district);
  if (flags.push) await registerToken(district, language);
}
