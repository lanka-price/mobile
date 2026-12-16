import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { supabase } from '../utils/supabase';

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

export async function registerForPushNotifications(): Promise<void> {
  const platform = Platform.OS;
  if (!Device.isDevice || (platform !== 'android' && platform !== 'ios')) return;

  if (platform === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Lanka Price',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!permission.granted) return;

  const { getMessaging, getToken, registerDeviceForRemoteMessages } = await import('@react-native-firebase/messaging');
  const messaging = getMessaging();
  if (platform === 'ios' && !messaging.isDeviceRegisteredForRemoteMessages) {
    await registerDeviceForRemoteMessages(messaging);
  }
  const token = await getToken(messaging);
  const { error } = await supabase.rpc('register_push_token', { device_token: token, device_platform: platform });
  if (error) throw error;
}
