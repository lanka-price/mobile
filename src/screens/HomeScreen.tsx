import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, type CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import SectionHeader from '../components/SectionHeader';
import PriceRow from '../components/PriceRow';
import EmptyState from '../components/EmptyState';
import PriceAreaChart from '../components/charts/PriceAreaChart';
import { FadeIn, PriceListSkeleton } from '../components/Motion';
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
import type { Price } from '../types/db';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';

type Board = { date: string | null; quotes: Quote[] };

type HomeNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function HomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const { t, language } = useI18n();
  const { markets, marketId, ready, failed, select, reload } = useMarket();

  const [board, setBoard] = useState<Board | null>(null);
  const [history, setHistory] = useState<Price[]>([]);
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
    setHistory([]);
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

  useEffect(() => {
    if (marketId == null || !featured) {
      setHistory([]);
      return;
    }
    let cancelled = false;
    const commodityId = featured.commodity.id;
    const cacheKey = `wholesale-history:${marketId}:${commodityId}:30`;
    setHistory([]);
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
  }, [marketId, featured]);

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
    });
  };

  const openAsk = (quote: Quote | null) => {
    navigation.navigate('AskAboutPrice', {
      commodityId: quote?.commodity.id,
      commodityName: quote?.commodity.name,
      marketId: marketId ?? undefined,
      marketName: selectedMarket?.name,
      price: quote?.price.price_avg,
      unit: quote?.price.unit ?? quote?.commodity.unit ?? undefined,
      observedDate: quote?.price.date,
    });
  };

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Text style={styles.heading}>{t('todaysHighlights')}</Text>
      <Text style={styles.subheading}>
        {recordedDate
          ? t('recordedOn').replace('{date}', formatFullDate(recordedDate, language))
          : t('officialNote')}
      </Text>

      {stale && recordedDate ? <StaleBanner date={recordedDate} /> : null}

      <MarketSelector markets={markets} marketId={marketId} onSelect={select} />

      <EngagementBannerSlot enablePush />

      {loading && !board ? (
        <PriceListSkeleton />
      ) : error && !board ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t('loadFailed')}
          message={t('pullToRetry')}
          actionLabel={t('tryAgain')}
          onActionPress={() => loadBoard('refresh')}
        />
      ) : failed || quotes.length === 0 ? (
        <EmptyState icon="pricetag-outline" title={t('noMarketPrices')} message={t('officialNote')} />
      ) : (
        <FadeIn>
          {error ? <Text style={styles.inlineError}>{t('loadFailed')}</Text> : null}
          <Text style={styles.note}>{t('sinceLastMarket')}</Text>
          {quotes.map((quote) => (
            <PriceRow
              key={quote.commodity.id}
              name={quote.commodity.name}
              priceAvg={quote.price.price_avg}
              unit={quote.commodity.unit}
              marketName={selectedMarket?.name}
              showMarket
              trend={quoteChange(quote)}
              onPress={() => openDetail(quote)}
            />
          ))}

          <SectionHeader
            title={t('priceHistory')}
            actionLabel={t('viewAllPrices')}
            onActionPress={() => navigation.navigate('Prices')}
          />

          {featured ? (
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>
                {t(`crop_${featured.commodity.name.replace(/\s+/g, '')}`, featured.commodity.name)}
              </Text>
              <Text style={styles.chartSubtitle}>{t('window30')}</Text>
              {history.length > 0 ? (
                <PriceAreaChart items={history.map((row) => ({ value: row.price_avg, date: row.date }))} unit={history[history.length - 1]?.unit} />
              ) : (
                <Text style={styles.chartEmpty}>{t('noHistory')}</Text>
              )}
              <View style={styles.pills}>
                {quotes.map((quote) => {
                  const active = quote.commodity.id === featured.commodity.id;
                  return (
                    <Pressable
                      key={quote.commodity.id}
                      onPress={() => setFeaturedId(quote.commodity.id)}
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

          <Pressable style={styles.askCard} onPress={() => openAsk(featured)} accessibilityRole="button">
            <Text style={styles.askTitle}>{t('homeAskTitle')}</Text>
            <Text style={styles.askBody}>{t('homeAskBody')}</Text>
            <View style={styles.askButton}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color={theme.colors.white} />
              <Text style={styles.askButtonText}>
                {featured
                  ? t('askAboutCrop').replace(
                      '{crop}',
                      t(`crop_${featured.commodity.name.replace(/\s+/g, '')}`, featured.commodity.name)
                    )
                  : t('askTitleGeneral')}
              </Text>
            </View>
          </Pressable>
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
  staleBanner: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'flex-start',
        backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  staleText: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.eerieBlack,
    lineHeight: 24,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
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
    backgroundColor: theme.colors.eerieBlack,
    borderColor: theme.colors.eerieBlack,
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
    backgroundColor: theme.colors.white,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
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
    backgroundColor: theme.colors.salmonPink,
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
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  askTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.eerieBlack,
  },
  askBody: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    lineHeight: 24,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  askButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.salmonPink,
    borderRadius: theme.radii.md,
    minHeight: 52,
    paddingHorizontal: theme.spacing.md,
  },
  askButtonText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.white,
  },
});
