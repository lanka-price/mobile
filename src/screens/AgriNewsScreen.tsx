import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import ScreenIntro from '../components/ScreenIntro';
import EmptyState from '../components/EmptyState';
import { PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { fetchAgriNews, readCachedAgriNews, type AgriNewsItem } from '../data/agriNews';
import { formatFullDate } from '../utils/format';
import type { RootStackParamList } from '../navigation/types';

const MARK: Record<AgriNewsItem['type'], string> = { warning: '🔴', price: '💚', content: '📖' };

export default function AgriNewsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, language } = useI18n();
  const [items, setItems] = useState<AgriNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async (mode: 'load' | 'refresh') => {
    if (mode === 'refresh') setRefreshing(true);
    try {
      if (mode === 'load') {
        const cached = await readCachedAgriNews(language);
        if (cached) {
          setItems(cached);
          setLoading(false);
        }
      }
      setItems(await fetchAgriNews(language));
      setError(false);
    } catch {
      const cached = await readCachedAgriNews(language);
      if (cached) setItems(cached);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [language]);

  useEffect(() => {
    load('load');
  }, [load]);

  return (
    <Screen refreshing={refreshing} onRefresh={() => load('refresh')}>
      <ScreenIntro icon="newspaper-outline" title={t('agriNewsTitle')} description={t('agriNewsIntro')} />
      {loading && items.length === 0 ? (
        <PriceListSkeleton />
      ) : error && items.length === 0 ? (
        <EmptyState icon="cloud-offline-outline" title={t('newsFailed')} message={t('pullToRetry')} actionLabel={t('tryAgain')} onActionPress={() => load('refresh')} />
      ) : items.length === 0 ? (
        <EmptyState icon="newspaper-outline" title={t('newsEmpty')} message={t('newsEmptyBody')} />
      ) : (
        items.map((item, index) => (
          <Pressable
            key={`${item.type}-${item.issued_at}-${index}`}
            style={[styles.card, item.type === 'warning' && styles.warning, item.type === 'price' && styles.price]}
            onPress={() => navigation.navigate('NewsDetail', { item })}
            accessibilityRole="button"
          >
            <Text style={styles.kicker}>{MARK[item.type]} {t(`newsType_${item.type}`)}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.summary} numberOfLines={3}>{item.summary}</Text>
            <Text style={styles.date}>{formatFullDate(item.issued_at.slice(0, 10), language)}</Text>
          </Pressable>
        ))
      )}
      {error && items.length > 0 ? <Text style={styles.offline}>{t('learnOffline')}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  warning: { borderColor: theme.colors.bittersweet },
  price: { borderColor: theme.colors.leafGreen },
  kicker: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, color: theme.colors.sonicSilver, marginBottom: theme.spacing.xs },
  title: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, color: theme.colors.eerieBlack },
  summary: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.sm, color: theme.colors.onyx, marginTop: theme.spacing.xs },
  date: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, color: theme.colors.sonicSilver, marginTop: theme.spacing.sm },
  offline: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, color: theme.colors.warning },
});
