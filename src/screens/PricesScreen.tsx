import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import PriceRow from '../components/PriceRow';
import EmptyState from '../components/EmptyState';
import { FadeIn, PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import { useMarket } from '../data/MarketContext';
import { readCache, writeCache } from '../data/cache';
import { fetchBoard, quoteChange, type Quote } from '../data/prices';
import { formatCategory, formatFullDate } from '../utils/format';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';

type SortOption = 'default' | 'high-low' | 'low-high';

export default function PricesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, language } = useI18n();
  const { markets, marketId, ready, select } = useMarket();

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [recordedDate, setRecordedDate] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('default');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(
    async (mode: 'load' | 'refresh') => {
      if (marketId == null) {
        setLoading(false);
        return;
      }
      if (mode === 'refresh') setRefreshing(true);
      const cacheKey = `board:${marketId}`;
      try {
        if (mode === 'load') {
          const cached = await readCache<{ date: string | null; quotes: Quote[] }>(cacheKey);
          if (cached) {
            setQuotes(cached.quotes);
            setRecordedDate(cached.date);
            setLoading(false);
          }
        }
        const fresh = await fetchBoard(marketId);
        setQuotes(fresh.quotes);
        setRecordedDate(fresh.date);
        setError(false);
        await writeCache(cacheKey, fresh);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [marketId]
  );

  useEffect(() => {
    if (!ready) return;
    setQuotes([]);
    setRecordedDate(null);
    setLoading(true);
    load('load');
  }, [ready, load]);

  const selectedMarket = markets.find((market) => market.id === marketId) ?? null;

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let list = quotes;
    if (query) {
      list = quotes.filter((quote) => {
        const english = quote.commodity.name.toLowerCase();
        const local = t(`crop_${quote.commodity.name.replace(/\s+/g, '')}`, quote.commodity.name).toLowerCase();
        return english.includes(query) || local.includes(query);
      });
    }
    if (sortOption === 'high-low') {
      return [...list].sort((a, b) => b.price.price_avg - a.price.price_avg);
    }
    if (sortOption === 'low-high') {
      return [...list].sort((a, b) => a.price.price_avg - b.price.price_avg);
    }
    return list;
  }, [quotes, searchQuery, sortOption, t]);

  const grouped = useMemo(() => {
    const map = new Map<string, Quote[]>();
    for (const quote of visible) {
      const category = quote.commodity.category?.trim() || 'Other';
      const bucket = map.get(category) ?? [];
      bucket.push(quote);
      map.set(category, bucket);
    }
    return [...map.entries()];
  }, [visible]);

  return (
    <Screen refreshing={refreshing} onRefresh={() => load('refresh')}>
      <Text style={styles.heading}>{t('marketPricesTitle')}</Text>
      <Text style={styles.subheading}>
        {recordedDate
          ? `${selectedMarket?.name ?? ''} · ${formatFullDate(recordedDate, language)}`
          : t('officialNote')}
      </Text>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={22} color={theme.colors.sonicSilver} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor={theme.colors.spanishGray}
          style={styles.searchInput}
        />
        {searchQuery ? (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={22} color={theme.colors.sonicSilver} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.sortRow}>
        {(
          [
            ['default', 'sortCategory'],
            ['high-low', 'sortHigh'],
            ['low-high', 'sortLow'],
          ] as const
        ).map(([key, label]) => {
          const active = sortOption === key;
          return (
            <Pressable
              key={key}
              onPress={() => setSortOption(key)}
              style={[styles.sortPill, active && styles.sortPillActive]}
            >
              <Text style={[styles.sortText, active && styles.sortTextActive]}>{t(label)}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {markets.map((market) => {
          const active = market.id === marketId;
          return (
            <Pressable
              key={market.id}
              onPress={() => select(market.id)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{market.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading && quotes.length === 0 ? (
        <PriceListSkeleton />
      ) : error && quotes.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t('loadFailed')}
          message={t('pullToRetry')}
          actionLabel={t('tryAgain')}
          onActionPress={() => load('refresh')}
        />
      ) : visible.length === 0 ? (
        <EmptyState icon="search-outline" title={t('noPricesFound')} message={t('searchAgain')} />
      ) : (
        <FadeIn>
          {grouped.map(([category, items]) => (
            <View key={category} style={styles.section}>
              <Text style={styles.categoryTitle}>{formatCategory(category)}</Text>
              {items.map((quote) => (
                <PriceRow
                  key={quote.commodity.id}
                  name={quote.commodity.name}
                  priceAvg={quote.price.price_avg}
                  priceLow={quote.price.price_low}
                  priceHigh={quote.price.price_high}
                  unit={quote.commodity.unit}
                  marketName={selectedMarket?.name}
                  trend={quoteChange(quote)}
                  onPress={() =>
                    navigation.navigate('Detail', {
                      commodityId: quote.commodity.id,
                      commodityName: quote.commodity.name,
                      marketName: selectedMarket?.name,
                    })
                  }
                />
              ))}
            </View>
          ))}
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    minHeight: 56,
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    padding: 0,
  },
  sortRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  sortPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    minHeight: 40,
    justifyContent: 'center',
  },
  sortPillActive: {
    backgroundColor: theme.colors.salmonPink,
  },
  sortText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  sortTextActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.white,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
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
  section: {
    marginTop: theme.spacing.md,
  },
  categoryTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.sm,
  },
});
