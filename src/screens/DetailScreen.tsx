import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import EmptyState from '../components/EmptyState';
import StatBox from '../components/StatBox';
import { ForecastStatus } from '../components/charts/ForecastStatus';
import PriceAreaChart from '../components/charts/PriceAreaChart';
import { useSeriesForecast } from '../forecast/useSeriesForecast';
import PriceChange from '../components/PriceChange';
import Segments from '../components/Segments';
import { FadeIn, SkeletonBlock } from '../components/Motion';
import { theme } from '../theme/theme';
import MarketSelector from '../components/MarketSelector';
import { useMarket } from '../data/MarketContext';
import { readCache, writeCache } from '../data/cache';
import { fetchHistory, fetchSeasonCompare, quoteChange, type SeasonCompare } from '../data/prices';
import { formatDateRange, formatFullDate, formatPrice, formatQuotedPrice, isStalePrice, priceStats } from '../utils/format';
import StaleBanner from '../components/StaleBanner';
import type { Price } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';
import CropBadge from '../components/icons/CropBadge';
import { localizeMarketName } from '../i18n/marketNames';

const WINDOWS = [
  { days: 30, label: 'window30' },
  { days: 90, label: 'window90' },
  { days: 365, label: 'year1' },
] as const;

export default function DetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'Detail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { commodityId, commodityName, marketName, quote } = route.params;
  const { t, language } = useI18n();
  const { markets, marketId, ready, failed, select, reload } = useMarket();

  const [windowDays, setWindowDays] = useState<30 | 90 | 365>(30);
  const [history, setHistory] = useState<Price[]>([]);
  const [season, setSeason] = useState<SeasonCompare | null>(null);
  const [seasonError, setSeasonError] = useState(false);
  const [unit, setUnit] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const localizedName = t(`crop_${commodityName.replace(/\s+/g, '')}`, commodityName);

  useEffect(() => {
    if (!ready || marketId != null || !marketName) return;
    const match = markets.find((market) => market.name === marketName);
    if (match) select(match.id);
  }, [ready, marketId, marketName, markets, select]);

  const requestVersion = useRef(0);

  const load = useCallback(
    async (mode: 'load' | 'refresh') => {
      const version = ++requestVersion.current;
      if (marketId == null) {
        setLoading(false);
        return;
      }
      if (mode === 'refresh') setRefreshing(true);
      const cacheKey = `wholesale-history:${marketId}:${commodityId}:${windowDays}`;
      try {
        if (mode === 'load') {
          const cached = await readCache<Price[]>(cacheKey);
          if (version !== requestVersion.current) return;
          if (cached?.length) {
            setHistory(cached);
            setUnit(cached[cached.length - 1].unit ?? null);
          }
        }
        const rows = await fetchHistory(commodityId, marketId, windowDays);
        if (version !== requestVersion.current) return;
        setHistory(rows);
        writeCache(cacheKey, rows);
        const last = rows[rows.length - 1] ?? null;
        setUnit(last?.unit ?? null);
        const compared = last ? await fetchSeasonCompare(marketId, [commodityId], last.date, last).catch(() => null) : [];
        if (version !== requestVersion.current) return;
        setSeason(compared?.[0] ?? null);
        setSeasonError(compared === null);

        setError(false);
      } catch {
        if (version === requestVersion.current) setError(true);
      } finally {
        if (version === requestVersion.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [commodityId, marketId, windowDays]
  );

  const shownMarket = useRef(marketId);

  useEffect(() => {
    if (!ready) return;
    // A new period keeps the old chart on screen until its prices arrive. Another market's prices must not stay.
    if (shownMarket.current !== marketId) {
      shownMarket.current = marketId;
      setHistory([]);
      setSeason(null);
      setSeasonError(false);
    }
    setLoading(true);
    load('load');
    return () => { requestVersion.current += 1; };
  }, [ready, marketId, load]);

  const chartItems = useMemo(() => history.map((row) => ({ value: row.price_avg, date: row.date })), [history]);
  const forecast = useSeriesForecast(commodityId, marketId ?? undefined, unit, chartItems);
  const stats = useMemo(() => priceStats(history), [history]);
  // Until the history arrives, the header repeats the price from the row that was tapped.
  const tapped = quote?.price.market_id === marketId ? quote : undefined;
  const latest = history[history.length - 1] ?? tapped?.price ?? null;
  const previous = history.length > 1 ? history[history.length - 2] : null;
  const change = latest && previous ? latest.price_avg - previous.price_avg : tapped && !history.length ? quoteChange(tapped) : null;
  const selectedMarket = markets.find((market) => market.id === marketId) ?? null;

  const periods = season ? [
    { label: t('thisPeriod'), ...season.windows.recent, avg: season.recentAvg, count: season.recentCount },
    { label: t('lastYear'), ...season.windows.lastYear, avg: season.lastYearAvg, count: season.lastYearCount },
    ...(season.previousCount > 0 ? [
      { label: t('previous30'), ...season.windows.previous, avg: season.previousAvg, count: season.previousCount },
    ] : []),
  ] : [];

  return (
    <Screen edges={['bottom', 'left', 'right']} refreshing={refreshing} onRefresh={() => (failed ? reload() : load('refresh'))} showTopBar={false}>
      <View style={styles.headerRow}>
        <CropBadge name={commodityName} size={72} />
        <View style={styles.headerText}>
          <Text style={styles.subheading}>
            {[
              selectedMarket ? localizeMarketName(selectedMarket.name, t) : null,
              t('wholesaleShort', 'Wholesale'),
            ]
              .filter(Boolean)
              .join(', ')}
          </Text>
          {latest ? (
            <>
              <Text style={styles.latest}>{formatQuotedPrice(latest.price_avg, unit ?? latest.unit)}</Text>
              <Text style={styles.lastPriceMeta}>{formatFullDate(latest.date, language)}</Text>
            </>
          ) : <Text style={styles.latest}>{localizedName}</Text>}
        </View>
      </View>

      {change != null ? (
        <View style={styles.changeRow}>
          <Text style={styles.changeLabel}>{t('sinceLastMarket')}</Text>
          <PriceChange value={change} large />
        </View>
      ) : null}

      {latest && isStalePrice(latest.date) ? <StaleBanner date={latest.date} compact /> : null}

      <MarketSelector markets={markets} marketId={marketId} onSelect={select} />

      <Segments
        value={windowDays}
        onChange={setWindowDays}
        options={WINDOWS.map((item) => ({ value: item.days, label: t(item.label) }))}
      />

      {loading && history.length === 0 ? (
        <>
          <SkeletonBlock height={96} />
          <SkeletonBlock height={380} />
        </>
      ) : (error || failed) && history.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t('loadFailed')}
          message={t('pullToRetry')}
          actionLabel={t('tryAgain')}
          onActionPress={() => (failed ? reload() : load('refresh'))}
        />
      ) : history.length === 0 ? (
        <EmptyState icon="bar-chart-outline" title={t('noHistory')} message={t('officialNote')} />
      ) : (
        <FadeIn>
          {error ? <Text style={styles.loadError}>{t('loadFailed')}</Text> : null}
          <View style={styles.statsRow}>
            <StatBox label={t('lowestPrice')} value={formatPrice(stats.low)} />
            <StatBox label={t('averagePrice')} value={formatPrice(stats.avg)} color={theme.colors.leafGreen} />
            <StatBox label={t('highestPrice')} value={formatPrice(stats.high)} />
          </View>

          <View style={styles.card}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>{t('priceMovement', 'How the price changed')}</Text>
              {loading ? <ActivityIndicator color={theme.colors.forest} /> : null}
              <Pressable
                style={styles.viewLarger}
                hitSlop={8}
                onPress={() => {
                  if (marketId == null) return;
                  navigation.navigate('LandscapeChart', {
                    commodityId,
                    commodityName,
                    marketId,
                    marketName: selectedMarket?.name,
                    unit,
                    windowDays,
                    items: chartItems,
                  });
                }}
                accessibilityRole="button"
                accessibilityLabel={t('viewLarger')}
              >
                <Ionicons name="expand-outline" size={17} color={theme.colors.forest} />
              </Pressable>
            </View>
            <PriceAreaChart
              items={chartItems}
              forecasts={forecast.rows}
              unit={unit}
              height={230}
              showCoverage
              yearView={windowDays === 365}
            />
            <ForecastStatus status={forecast.status} rows={forecast.rows} onRetry={forecast.retry} />
          </View>

          <View style={styles.seasonCard}>
            <Text style={styles.seasonTitle}>{t('seasonTitle')}</Text>
            {periods.map((period) => (
              <View key={period.start} style={styles.seasonRow}>
                <View style={styles.seasonWhen}>
                  <Text style={styles.seasonLabel}>{period.label}</Text>
                  <Text style={styles.seasonNote}>{formatDateRange(period.start, period.end, language)}</Text>
                </View>
                <Text style={period.count ? styles.seasonPrice : styles.seasonNone}>{period.count ? formatQuotedPrice(period.avg, unit) : t('noLastYear')}</Text>
              </View>
            ))}
            {!season ? <Text style={styles.seasonNote}>{t(seasonError ? 'loadFailed' : 'loadingComparison')}</Text> : null}
          </View>

          <Pressable
            style={styles.askButton}
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate('AskAboutPrice', {
                commodityId,
                commodityName,
                marketId: selectedMarket?.id,
                marketName: selectedMarket?.name,
                price: latest?.price_avg,
                unit: unit ?? undefined,
                observedDate: latest?.date,
              })
            }
          >
            <MaterialCommunityIcons name="chat-question" size={26} color={theme.colors.paper} />
            <Text style={styles.askButtonText}>{t('askAboutPriceButton')}</Text>
          </Pressable>
        </FadeIn>
      )}

    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.xs,
  },
  headerText: { flex: 1 },
  latest: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xxl,
    lineHeight: 40,
    color: theme.colors.forest,
  },
  lastPriceMeta: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.sonicSilver,
    marginTop: 2,
  },
  subheading: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    marginTop: 2,
  },
  // The 1 px gaps let the border colour show through as dividers.
  statsRow: {
    flexDirection: 'row',
    gap: 1,
    backgroundColor: theme.colors.border,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
  },
  loadError: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.negative,
    marginBottom: theme.spacing.sm,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  changeLabel: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.onyx,
  },
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  chartTitle: {
    flex: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.forest,
  },
  viewLarger: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.cultured,
  },
  seasonCard: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  seasonTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    lineHeight: 30,
    color: theme.colors.eerieBlack,
  },
  seasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingVertical: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  seasonWhen: { flex: 1 },
  seasonLabel: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 26,
    color: theme.colors.eerieBlack,
  },
  seasonPrice: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    lineHeight: 28,
    color: theme.colors.eerieBlack,
  },
  seasonNone: {
    flexShrink: 1,
    maxWidth: '45%',
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    lineHeight: 22,
    color: theme.colors.sonicSilver,
    textAlign: 'right',
  },
  seasonNote: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    lineHeight: 22,
    color: theme.colors.sonicSilver,
  },
  askButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.forest,
    borderRadius: theme.radii.lg,
    minHeight: 54,
    marginBottom: theme.spacing.lg,
  },
  askButtonText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.paper,
  },
});
