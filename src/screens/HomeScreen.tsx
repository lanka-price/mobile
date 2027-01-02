import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, type CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import ScreenIntro from '../components/ScreenIntro';
import SectionHeader from '../components/SectionHeader';
import PriceRow from '../components/PriceRow';
import EmptyState from '../components/EmptyState';
import PriceAreaChart from '../components/charts/PriceAreaChart';
import { FadeIn, PriceListSkeleton, SkeletonBlock } from '../components/Motion';
import { theme } from '../theme/theme';
import { useMarket } from '../data/MarketContext';
import { readCache, writeCache } from '../data/cache';
import {
  boardCacheKey,
  fetchBoard,
  fetchHistory,
  orderFarmerQuotes,
  quoteChange,
  type Quote,
} from '../data/prices';
import { formatFullDate, isStalePrice } from '../utils/format';
import MarketSelector from '../components/MarketSelector';
import StaleBanner from '../components/StaleBanner';
import { EngagementBannerSlot } from '../engagement/EngagementHost';
import { flags } from '../config/flags';
import { DISTRICTS, savedPushDistrict, updatePushDistrict } from '../engagement/push';
import type { Price } from '../types/db';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';

type Board = { date: string | null; quotes: Quote[] };

function PushDistrictRow() {
  const { t, language } = useI18n();
  const [district, setDistrict] = useState<string>();
  useEffect(() => { savedPushDistrict().then(setDistrict).catch(() => undefined); }, []);
  return (
    <View>
      <Text style={styles.chartSubtitle}>{t('pushDistrict')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {DISTRICTS.map((name) => (
          <Pressable
            key={name}
            onPress={() => { setDistrict(name); updatePushDistrict(name, language).catch(() => undefined); }}
            accessibilityRole="button"
            accessibilityState={{ selected: district === name }}
            style={[styles.chip, district === name && styles.chipActive]}
          >
            <Text style={[styles.chipText, district === name && styles.chipTextActive]}>{name}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

type HomeNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function HomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const { t, language } = useI18n();
  const { markets, marketId, ready, failed, select, reload } = useMarket();

  const [board, setBoard] = useState<Board | null>(null);
  const [history, setHistory] = useState<Price[] | null>(null);
  const [featuredId, setFeaturedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const requestVersion = useRef(0);

  const loadBoard = useCallback(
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
          const cached = await readCache<Board>(cacheKey);
          if (version !== requestVersion.current) return;
          if (cached) {
            setBoard(cached);
            setLoading(false);
          }
        }
        const fresh = await fetchBoard(marketId);
        if (version !== requestVersion.current) return;
        setBoard(fresh);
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
    setBoard(null);
    setLoading(true);
    loadBoard('load');
    return () => { requestVersion.current += 1; };
  }, [ready, loadBoard]);

  const quotes = useMemo(() => orderFarmerQuotes(board?.quotes ?? []), [board]);

  const featured = useMemo(() => {
    return (
      quotes.find((quote) => quote.commodity.id === featuredId) ??
      quotes.find((quote) => quote.commodity.name === 'Tomato') ??
      quotes[0] ??
      null
    );
  }, [quotes, featuredId]);

  const commodityId = featured?.commodity.id;

  // Another crop or market clears the chart; a refresh keeps it until the new prices arrive.
  useEffect(() => { setHistory(null); }, [marketId, commodityId]);

  useEffect(() => {
    if (marketId == null || commodityId == null) return;
    let cancelled = false;
    const cacheKey = `wholesale-history:${marketId}:${commodityId}:30`;
    (async () => {
      const cached = await readCache<Price[]>(cacheKey);
      if (!cancelled && cached) setHistory(cached);
      try {
        const rows = await fetchHistory(commodityId, marketId, 30);
        if (cancelled) return;
        setHistory(rows);
        await writeCache(cacheKey, rows);
      } catch {
        if (!cancelled && !cached) setHistory([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [marketId, commodityId, board]);

  const onRefresh = useCallback(async () => {
    await reload();
    await loadBoard('refresh');
  }, [reload, loadBoard]);

  const selectedMarket = markets.find((market) => market.id === marketId) ?? null;
  const recordedDate = board?.date ?? null;
  const stale = isStalePrice(recordedDate);

  const openDetail = (quote: Quote) => {
    navigation.navigate('Detail', {
      commodityId: quote.commodity.id,
      commodityName: quote.commodity.name,
      marketName: selectedMarket?.name,
      quote,
    });
  };

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ScreenIntro
        title={t('homeWholesale')}
        description={recordedDate ? t('recordedOn').replace('{date}', formatFullDate(recordedDate, language)) : t('officialNote')}
      />
      <MarketSelector markets={markets} marketId={marketId} onSelect={select} />
      {stale && recordedDate ? <StaleBanner date={recordedDate} compact /> : null}

      <Pressable
        style={({ pressed }) => [styles.askCard, pressed && styles.pressed]}
        onPress={() => navigation.navigate('AskAboutPrice', { mode: 'crop' })}
        accessibilityRole="button"
        accessibilityLabel={t('homeCropHelp')}
        accessibilityHint={t('homeCropHelpDetail')}
      >
        <MaterialCommunityIcons name="sprout" size={36} color={theme.colors.forest} />
        <View style={styles.askCopy}>
          <Text style={styles.askTitle}>{t('homeCropHelp')}</Text>
          <Text style={styles.askBody}>{t('homeCropHelpDetail')}</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={theme.colors.forest} />
      </Pressable>

      <EngagementBannerSlot enablePush={flags.push} />
      {flags.push ? <PushDistrictRow /> : null}

      {loading && !board ? (
        <PriceListSkeleton />
      ) : (error || failed) && !board ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t('loadFailed')}
          message={t('pullToRetry')}
          actionLabel={t('tryAgain')}
          onActionPress={() => (failed ? reload() : loadBoard('refresh'))}
        />
      ) : quotes.length === 0 ? (
        <EmptyState icon="pricetag-outline" title={t('noMarketPrices')} message={t('officialNote')} />
      ) : (
        <FadeIn>
          {error ? <Text style={styles.inlineError}>{t('loadFailed')}</Text> : null}
          <SectionHeader title={t('todaysHighlights')} actionLabel={t('viewAllPrices')} onActionPress={() => navigation.navigate('Prices')} />
          <Text style={styles.note}>{t('sinceLastMarket')}</Text>
          <View style={styles.list}>
          {quotes.slice(0, 5).map((quote) => (
            <PriceRow
              key={quote.commodity.id}
              name={quote.commodity.name}
              priceAvg={quote.price.price_avg}
              unit={quote.price.unit ?? quote.commodity.unit}
              trend={quoteChange(quote)}
              date={quote.price.date === recordedDate ? null : quote.price.date}
              onPress={() => openDetail(quote)}
            />
          ))}
          </View>

          <SectionHeader title={t('priceHistory')} />

          {featured ? (
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>
                {t(`crop_${featured.commodity.name.replace(/\s+/g, '')}`, featured.commodity.name)}
              </Text>
              <Text style={styles.chartSubtitle}>{t('window30')}</Text>
              {!history ? <SkeletonBlock height={260} /> : history.length > 0 ? (
                <PriceAreaChart items={history.map((row) => ({ value: row.price_avg, date: row.date }))} unit={history[history.length - 1]?.unit} />
              ) : (
                <Text style={styles.chartEmpty}>{t('noHistory')}</Text>
              )}
              <View style={styles.pills}>
                {quotes.slice(0, 5).map((quote) => {
                  const active = quote.commodity.id === featured.commodity.id;
                  return (
                    <Pressable
                      key={quote.commodity.id}
                      onPress={() => setFeaturedId(quote.commodity.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {t(`crop_${quote.commodity.name.replace(/\s+/g, '')}`, quote.commodity.name)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    marginHorizontal: -theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.md,
  },
  note: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    marginBottom: theme.spacing.sm,
  },
  inlineError: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.bittersweet,
    marginBottom: theme.spacing.sm,
  },
  chartCard: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  chartTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.eerieBlack,
  },
  chartSubtitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
    marginBottom: theme.spacing.sm,
  },
  chartEmpty: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    paddingVertical: theme.spacing.lg,
  },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: theme.colors.forest,
  },
  chipText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  chipTextActive: {
    color: theme.colors.white,
    fontFamily: theme.fontFamily.bold,
  },
  askCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.turmeric,
    borderRadius: theme.radii.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    minHeight: 72,
    marginBottom: theme.spacing.sm,
  },
  pressed: { opacity: 0.76 },
  askCopy: { flex: 1 },
  askTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    lineHeight: 28,
    color: theme.colors.forest,
  },
  askBody: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    lineHeight: 23,
    color: theme.colors.onyx,
  },
});
