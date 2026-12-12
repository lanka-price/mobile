import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Screen from '../components/Screen';
import NewsCard, { NewsItem } from '../components/NewsCard';
import EmptyState from '../components/EmptyState';
import { FadeIn, PriceListSkeleton } from '../components/Motion';
import { useI18n } from '../i18n/I18nContext';
import { theme } from '../theme/theme';
import { readCache, writeCache } from '../data/cache';
import { fetchArticles, type Article } from '../data/news';
import { safeHttpUrl } from '../utils/links';
import { formatFullDate } from '../utils/format';

function normalizeCategory(raw: string | null): NewsItem['category'] {
  const lower = (raw ?? '').toLowerCase();
  if (lower.includes('weather') || (raw ?? '').includes('කාලගුණ')) return 'weather';
  if (lower.includes('market') || (raw ?? '').includes('වෙළඳපොළ')) return 'market';
  return 'crop';
}

function toCard(row: Article, language: 'en' | 'si' | 'ta'): NewsItem & { url: string | null } {
  const title =
    language === 'si'
      ? row.headline_si || row.headline_en || ''
      : language === 'ta'
        ? row.headline_ta || row.headline_en || ''
        : row.headline_en || row.headline_si || '';
  const summary =
    language === 'si'
      ? row.summary_si || row.summary_en || ''
      : language === 'ta'
        ? row.summary_ta || row.summary_en || ''
        : row.summary_en || row.summary_si || '';
  const dateSource = row.published_at || row.created_at || '';
  return {
    id: String(row.id),
    title,
    summary,
    category: normalizeCategory(row.category),
    date: dateSource ? formatFullDate(dateSource.slice(0, 10), language) : '',
    source: row.source || '',
    url: row.source_url,
  };
}

export default function NewsScreen() {
  const { t, language } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'market' | 'weather' | 'crop'>('all');
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [linkError, setLinkError] = useState(false);

  const load = useCallback(async (mode: 'load' | 'refresh') => {
    if (mode === 'refresh') setRefreshing(true);
    try {
      if (mode === 'load') {
        const cached = await readCache<Article[]>('news');
        if (cached) {
          setArticles(cached);
          setLoading(false);
        }
      }
      const fresh = await fetchArticles();
      setArticles(fresh);
      setError(false);
      await writeCache('news', fresh);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load('load');
  }, [load]);

  const cards = articles
    .map((row) => toCard(row, language))
    .filter((item) => item.title && (selectedCategory === 'all' || item.category === selectedCategory));

  const categories: { key: 'all' | 'market' | 'weather' | 'crop'; labelKey: string }[] = [
    { key: 'all', labelKey: 'categoryAll' },
    { key: 'market', labelKey: 'categoryMarket' },
    { key: 'weather', labelKey: 'categoryWeather' },
    { key: 'crop', labelKey: 'categoryCrop' },
  ];

  return (
    <Screen refreshing={refreshing} onRefresh={() => load('refresh')}>
      <Text style={styles.heading}>{t('newsTitle')}</Text>
      <Text style={styles.subheading}>{t('newsHonest')}</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {categories.map((category) => {
          const active = selectedCategory === category.key;
          return (
            <Pressable
              key={category.key}
              onPress={() => setSelectedCategory(category.key)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{t(category.labelKey)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading && articles.length === 0 ? (
        <PriceListSkeleton />
      ) : error && articles.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t('newsFailed')}
          message={t('pullToRetry')}
          actionLabel={t('tryAgain')}
          onActionPress={() => load('refresh')}
        />
      ) : cards.length === 0 ? (
        <EmptyState icon="newspaper-outline" title={t('newsEmpty')} message={t('newsEmptyBody')} />
      ) : (
        <FadeIn>
          {linkError ? <Text style={styles.linkError}>{t('linkFailed')}</Text> : null}
          {cards.map((item) => {
            const url = safeHttpUrl(item.url);
            return (
              <NewsCard
                key={item.id}
                item={item}
                onPress={
                  url
                    ? () => {
                        Linking.canOpenURL(url)
                          .then((ok) => (ok ? Linking.openURL(url) : Promise.reject(new Error('blocked'))))
                          .catch(() => setLinkError(true));
                      }
                    : undefined
                }
              />
            );
          })}
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: theme.colors.eerieBlack,
    marginTop: theme.spacing.xs,
  },
  subheading: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md,
    lineHeight: 24,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  pill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 44,
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: theme.colors.salmonPink,
    borderColor: theme.colors.salmonPink,
  },
  pillText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  pillTextActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.white,
  },
  linkError: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.negative,
    marginBottom: theme.spacing.sm,
  },
});
