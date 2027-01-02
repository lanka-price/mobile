import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import ScreenIntro from '../components/ScreenIntro';
import Segments from '../components/Segments';
import PriceRow from '../components/PriceRow';
import EmptyState from '../components/EmptyState';
import { PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import MarketSelector from '../components/MarketSelector';
import { useMarket } from '../data/MarketContext';
import { readCache, writeCache } from '../data/cache';
import { boardCacheKey, fetchBoard, quoteChange, type Quote } from '../data/prices';
import { formatCategory, formatFullDate, isStalePrice } from '../utils/format';
import StaleBanner from '../components/StaleBanner';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';

type SortOption = 'default' | 'high-low' | 'low-high';
/** What vegetable farmers and traders look for first. Everything else keeps its own order after these. */
const FIRST_CATEGORIES = ['Vegetables', 'Pulses & Condiments', 'Fruits', 'Rice', 'Coconuts & Eggs', 'Fish'];
const categoryRank = (category: string) => {
  const rank = FIRST_CATEGORIES.indexOf(category);
  return rank < 0 ? FIRST_CATEGORIES.length : rank;
};

type PricesNav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Prices'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function PricesScreen() {
  const navigation = useNavigation<PricesNav>();
  const insets = useSafeAreaInsets();
  const { t, language } = useI18n();
  const { markets, marketId, ready, failed, select, reload } = useMarket();

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [recordedDate, setRecordedDate] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('default');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const requestVersion = useRef(0);

  const load = useCallback(
    async (mode: 'load' | 'refresh') => {
      const version = ++requestVersion.current;
      if (marketId == null) {
        setLoading(false);
        return;
      }
      if (mode === 'refresh') setRefreshing(true);
      const cacheKey = boardCacheKey(marketId);
      try {
        if (mode === 'load') {
          const cached = await readCache<{ date: string | null; quotes: Quote[] }>(cacheKey);
          if (version !== requestVersion.current) return;
          if (cached) {
            setQuotes(cached.quotes);
            setRecordedDate(cached.date);
            setLoading(false);
          }
        }
        const fresh = await fetchBoard(marketId);
        if (version !== requestVersion.current) return;
        setQuotes(fresh.quotes);
        setRecordedDate(fresh.date);
        setError(false);
        await writeCache(cacheKey, fresh);
      } catch {
        if (version === requestVersion.current) setError(true);
      } finally {
        if (version === requestVersion.current) {
          setLoading(false);
          setRefreshing(false);
        }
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
    return () => { requestVersion.current += 1; };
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
    return [...map.entries()].sort(([a], [b]) => categoryRank(a) - categoryRank(b));
  }, [visible]);

  const rows = useMemo(() => {
    const list: Array<{ key: string; kind: 'category'; title: string; count: number } | { key: string; kind: 'quote'; quote: Quote }> = [];
    for (const [category, items] of grouped) {
      list.push({ key: `cat-${category}`, kind: 'category', title: t(`category_${category}`, formatCategory(category)), count: items.length });
      for (const quote of items) list.push({ key: String(quote.commodity.id), kind: 'quote', quote });
    }
    return list;
  }, [grouped, t]);

  return (
    <Screen scroll={false} contentContainerStyle={styles.fill}>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.key}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => (failed ? reload() : load('refresh'))} tintColor={theme.colors.leafGreen} colors={[theme.colors.leafGreen]} />
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 72 }}
        ListHeaderComponent={
          <View style={styles.head}>
            <ScreenIntro title={t('marketPricesTitle')} />
            <MarketSelector markets={markets} marketId={marketId} onSelect={select} />
            <Text style={styles.subheading}>
              {recordedDate
                ? `${formatFullDate(recordedDate, language)} · ${t('wholesaleShort', 'Wholesale')}`
                : t('officialNote')}
            </Text>
            {recordedDate && isStalePrice(recordedDate) ? <StaleBanner date={recordedDate} compact /> : null}
            {error && quotes.length > 0 ? <Text style={styles.inlineError}>{t('loadFailed')}</Text> : null}
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={22} color={theme.colors.sonicSilver} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('priceSearchCrop')}
                placeholderTextColor={theme.colors.spanishGray}
                style={styles.searchInput}
                accessibilityLabel={t('priceSearchCrop')}
              />
              {searchQuery ? (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('searchAgain')}>
                  <Ionicons name="close-circle" size={22} color={theme.colors.sonicSilver} />
                </Pressable>
              ) : null}
            </View>
            <Segments
              value={sortOption}
              onChange={setSortOption}
              options={[
                { value: 'default', label: t('sortCategory') },
                { value: 'high-low', label: t('sortHigh') },
                { value: 'low-high', label: t('sortLow') },
              ]}
            />
              <Pressable
                style={styles.compareButton}
                onPress={() => navigation.navigate('CompareChart', { marketId, marketName: selectedMarket?.name, quotes })}
                accessibilityRole="button"
                accessibilityLabel={t('comparePrices')}
              >
                <MaterialCommunityIcons name="chart-multiple" size={24} color={theme.colors.forest} />
                <Text style={styles.compareButtonText}>{t('comparePrices')}</Text>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.forest} />
              </Pressable>
          </View>
        }
        ListEmptyComponent={
          loading && quotes.length === 0 ? (
            <PriceListSkeleton />
          ) : (error || failed) && quotes.length === 0 ? (
            <EmptyState
              icon="cloud-offline-outline"
              title={t('loadFailed')}
              message={t('pullToRetry')}
              actionLabel={t('tryAgain')}
              onActionPress={() => (failed ? reload() : load('refresh'))}
            />
          ) : (
            <EmptyState
              icon="search-outline"
              title={searchQuery ? t('noPricesFound') : t('noMarketPrices')}
              message={searchQuery ? t('searchAgain') : t('officialNote')}
            />
          )
        }
        renderItem={({ item }) =>
          item.kind === 'category' ? (
            <View style={styles.categoryRow}>
              <Text style={styles.categoryTitle}>{item.title}</Text>
              <Text style={styles.categoryCountText}>{item.count}</Text>
            </View>
          ) : (
            <PriceRow
              name={item.quote.commodity.name}
              priceAvg={item.quote.price.price_avg}
              unit={item.quote.price.unit ?? item.quote.commodity.unit}
              marketName={selectedMarket?.name}
              trend={quoteChange(item.quote)}
              date={item.quote.price.date === recordedDate ? null : item.quote.price.date}
              onPress={() =>
                navigation.navigate('Detail', {
                  commodityId: item.quote.commodity.id,
                  commodityName: item.quote.commodity.name,
                  marketName: selectedMarket?.name,
                })
              }
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Price rows run edge to edge; the controls above them keep the page margin.
  fill: {
    flex: 1,
    padding: 0,
    paddingBottom: 0,
  },
  head: {
    padding: theme.spacing.lg,
    paddingBottom: 0,
  },
  inlineError: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.negative,
    marginBottom: theme.spacing.sm,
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
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    minHeight: 56,
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  compareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 48,
  },
  compareButtonText: {
    flex: 1,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    lineHeight: 26,
    color: theme.colors.forest,
  },
  searchInput: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    padding: 0,
    paddingBottom: 0,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  categoryTitle: {
    flex: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    lineHeight: 28,
    color: theme.colors.forest,
    textTransform: 'capitalize',
  },
  categoryCountText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    lineHeight: 26,
    color: theme.colors.sonicSilver,
  },
});
