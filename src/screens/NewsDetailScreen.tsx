import React from 'react';
import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { safeHttpUrl } from '../utils/links';
import { youtubeId } from '../ask/youtube';
import { VideoCard } from '../ask/VideoCard';
import { formatFullDate } from '../utils/format';
import type { RootStackParamList } from '../navigation/types';

export default function NewsDetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'NewsDetail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, language } = useI18n();
  const item = route.params.item;
  const url = safeHttpUrl(item.url);
  const video = youtubeId(item.url);

  return (
    <Screen>
      <Text style={styles.kicker}>{t(`newsType_${item.type}`)}</Text>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.date}>{formatFullDate(item.issued_at.slice(0, 10), language)}</Text>
      <Text style={styles.body}>{item.summary}</Text>
      {item.type === 'price' ? (
        <Pressable style={styles.button} onPress={() => navigation.navigate('MainTabs', { screen: 'Prices' })} accessibilityRole="button">
          <Text style={styles.buttonText}>{t('viewAllPrices')}</Text>
        </Pressable>
      ) : null}
      {video && item.url ? <VideoCard video={{ url: item.url, title: item.title }} t={t} /> : null}
      {url && !video ? (
        <Pressable onPress={() => Linking.openURL(url).catch(() => {})} accessibilityRole="link" style={styles.button}>
          <Text style={styles.buttonText}>{t('openSource')}</Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, color: theme.colors.sonicSilver },
  title: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.lg, color: theme.colors.eerieBlack, marginTop: theme.spacing.xs },
  date: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, color: theme.colors.sonicSilver, marginVertical: theme.spacing.sm },
  body: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack },
  button: { minHeight: 44, justifyContent: 'center', marginTop: theme.spacing.lg },
  buttonText: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.sm, color: theme.colors.forest },
});
