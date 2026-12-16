/**
 * expo-notifications and @react-native-firebase/messaging both declare FCM
 * default_notification_color and default_notification_channel_id. Force the
 * app values to win so :app:processReleaseMainManifest succeeds on EAS.
 *
 * This plugin must be listed BEFORE expo-notifications in app.json plugins
 * so its withAndroidManifest mod runs after notifications writes those tags
 * (Expo applies plugin mods in reverse registration order).
 */
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withFinalizedMod } = require('expo/config-plugins');

const COLOR_META = 'com.google.firebase.messaging.default_notification_color';
const CHANNEL_META = 'com.google.firebase.messaging.default_notification_channel_id';

function ensureToolsNamespace(manifest) {
  if (!manifest.$) manifest.$ = {};
  manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
}

function patchMetaDataInMemory(manifest) {
  ensureToolsNamespace(manifest);
  const application = manifest.application?.[0];
  if (!application) return;

  const metaData = application['meta-data'] ?? [];
  for (const item of metaData) {
    const name = item.$?.['android:name'];
    if (name === COLOR_META) {
      item.$['tools:replace'] = 'android:resource';
    }
    if (name === CHANNEL_META) {
      item.$['tools:replace'] = 'android:value';
    }
  }
  application['meta-data'] = metaData;
}

function patchMetaDataInXml(xml) {
  if (!xml.includes('xmlns:tools=')) {
    xml = xml.replace(
      /<manifest\b([^>]*)>/,
      '<manifest xmlns:tools="http://schemas.android.com/tools"$1>'
    );
  }

  const patchTag = (name, replaceAttr) => {
    const re = new RegExp(
      `<meta-data\\b([^>]*?android:name="${name}"[^>]*?)\\s*/>`,
      'g'
    );
    xml = xml.replace(re, (full, attrs) => {
      if (/\btools:replace=/.test(attrs)) return full;
      return `<meta-data${attrs} tools:replace="${replaceAttr}" />`;
    });
  };

  patchTag(COLOR_META, 'android:resource');
  patchTag(CHANNEL_META, 'android:value');
  return xml;
}

function withFirebaseMessagingColorFix(config) {
  config = withAndroidManifest(config, (config) => {
    patchMetaDataInMemory(config.modResults.manifest);
    return config;
  });

  // Belt-and-suspenders: rewrite the on-disk manifest after all android mods.
  config = withFinalizedMod(config, [
    'android',
    async (config) => {
      const manifestPath = path.join(
        config.modRequest.platformProjectRoot,
        'app/src/main/AndroidManifest.xml'
      );
      if (!fs.existsSync(manifestPath)) return config;
      const before = fs.readFileSync(manifestPath, 'utf8');
      const after = patchMetaDataInXml(before);
      if (after !== before) fs.writeFileSync(manifestPath, after);
      return config;
    },
  ]);

  return config;
}

module.exports = withFirebaseMessagingColorFix;
