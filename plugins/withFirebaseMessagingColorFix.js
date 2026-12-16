/**
 * expo-notifications and @react-native-firebase/messaging both declare
 * meta-data#com.google.firebase.messaging.default_notification_color.
 * Force the app value to win so :app:processReleaseMainManifest succeeds.
 */
const { withAndroidManifest } = require('expo/config-plugins');

const META_NAME = 'com.google.firebase.messaging.default_notification_color';

function withFirebaseMessagingColorFix(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    if (!manifest.$) manifest.$ = {};
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';

    const application = manifest.application?.[0];
    if (!application) return config;

    const metaData = application['meta-data'] ?? [];
    for (const item of metaData) {
      if (item.$?.['android:name'] === META_NAME) {
        item.$['tools:replace'] = 'android:resource';
      }
    }
    application['meta-data'] = metaData;
    return config;
  });
}

module.exports = withFirebaseMessagingColorFix;
