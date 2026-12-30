import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import EmptyState from '../components/EmptyState';
import StatBox from '../components/StatBox';
import { ForecastStatus } from '../components/charts/ForecastStatus';
import PriceAreaChart from '../components/charts/PriceAreaChart';
import { useSeriesForecast } from '../forecast/useSeriesForecast';
import { PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import MarketSelector from '../components/MarketSelector';
import { useMarket } from '../data/MarketContext';
import { fetchHistory, fetchSeasonCompare, type SeasonCompare } from '../data/prices';
import { formatFullDate, formatPrice, formatQuotedPrice, isStalePrice, priceStats } from '../utils/format';
import StaleBanner from '../components/StaleBanner';
import type { Price } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';
import CropBadge from '../components/icons/CropBadge';
import { localizeMarketName } from '../i18n/marketNames';

const WINDOWS = [
  { days: 30, label: 'window30' },
  { days: 90, label: 'window90' },
  { days: 365, label: 'window365' },
] as const;

export default function DetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'Detail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { commodityId, commodityName, marketName } = route.params;
  const { t, language } = useI18n();
  const { markets, marketId, ready, select } = useMarket();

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
      try {
        const rows = await fetchHistory(commodityId, marketId, windowDays);
        if (version !== requestVersion.current) return;
        setHistory(rows);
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

  useEffect(() => {
    if (!ready) return;
    setHistory([]);
    setSeason(null);
    setSeasonError(false);
    setLoading(true);
    load('load');
    return () => { requestVersion.current += 1; };
  }, [ready, marketId, load]);

  const chartItems = useMemo(() => history.map((row) => ({ value: row.price_avg, date: row.date })), [history]);
  const forecast = useSeriesForecast(commodityId, marketId ?? undefined, unit, chartItems);
  const stats = useMemo(() => priceStats(history), [history]);
  const latest = history[history.length - 1] ?? null;
  const previous = history.length > 1 ? history[history.length - 2] : null;
  const change = latest && previous ? latest.price_avg - previous.price_avg : null;
  const selectedMarket = markets.find((market) => market.id === marketId) ?? null;

  const periods = season ? [
    { label: t('thisPeriod'), ...season.windows.recent, avg: season.recentAvg, count: season.recentCount },
    { label: t('lastYear'), ...season.windows.lastYear, avg: season.lastYearAvg, count: season.lastYearCount },
    ...(season.previousCount > 0 ? [
      { label: t('previous30'), ...season.windows.previous, avg: season.previousAvg, count: season.previousCount },
    ] : []),
  ] : [];

  return (
    <Screen edges={['bottom', 'left', 'right']} refreshing={refreshing} onRefresh={() => load('refresh')} showTopBar={false}>
      <View style={styles.headerRow}>
        <CropBadge name={commodityName} size={56} />
        <View style={styles.headerText}>
          <Text style={styles.heading}>{localizedName}</Text>
          {localizedName !== commodityName ? <Text style={styles.original}>{commodityName}</Text> : null}
          <Text style={styles.subheading}>
            {[
              selectedMarket ? localizeMarketName(selectedMarket.name, t) : null,
              t('wholesaleShort', 'Wholesale'),
            ]
              .filter(Boolean)
              .join(', ')}
          </Text>
        </View>
      </View>

      {latest ? (
        <View style={styles.priceBlock}>
          <Text style={styles.latest}>{formatQuotedPrice(latest.price_avg, unit)}</Text>
          <Text style={styles.lastPriceMeta}>
            {t('lastPriceLabel', 'Last price')}: {formatFullDate(latest.date, language)}
          </Text>
        </View>
      ) : null}

      {latest && isStalePrice(latest.date) ? <StaleBanner date={latest.date} compact /> : null}

      <MarketSelector markets={markets} marketId={marketId} onSelect={select} />

      <View style={styles.windowRow}>
        {WINDOWS.map((item) => {
          const active = windowDays === item.days;
          return (
            <Pressable
              key={item.days}
              onPress={() => setWindowDays(item.days)}
              style={[styles.pill, active && styles.pillActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{t(item.label)}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading && history.length === 0 ? (
        <PriceListSkeleton />
      ) : error && history.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t('loadFailed')}
          message={t('pullToRetry')}
          actionLabel={t('tryAgain')}
          onActionPress={() => load('refresh')}
        />
      ) : history.length === 0 ? (
        <EmptyState icon="bar-chart-outline" title={t('noHistory')} message={t('officialNote')} />
      ) : (
        <>
          <View style={styles.statsRow}>
            <StatBox label={t('lowestPrice')} value={formatPrice(stats.low)} />
            <StatBox label={t('averagePrice')} value={formatPrice(stats.avg)} color={theme.colors.leafGreen} />
            <StatBox label={t('highestPrice')} value={formatPrice(stats.high)} />
          </View>

          {change != null ? (
            <Text style={styles.change}>
              {t('sinceLastMarket')}: {formatQuotedPrice(Math.abs(change), unit)}{' '}
              {change > 0 ? t('upLabel') : change < 0 ? t('downLabel') : t('sameLabel')}
            </Text>
          ) : null}

          <View style={styles.card}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>{t('priceMovement', 'How the price changed')}</Text>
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
            {forecast.rows.length ? <ForecastStatus status={forecast.status} rows={forecast.rows} /> : null}
          </View>

          <View style={styles.seasonCard}>
            <Text style={styles.seasonTitle}>{t('seasonTitle')}</Text>
            {periods.map((period) => (
              <View key={period.start}>
                <Text style={styles.seasonBody}>{period.label} · {period.count ? formatQuotedPrice(period.avg, unit, 2) : t('noLastYear')}</Text>
                <Text style={styles.seasonNote}>
                  {period.start} – {period.end}{period.count ? ` · ${period.count} ${t('priceReports')}` : ''}
                </Text>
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
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={theme.colors.paper} />
            <Text style={styles.askButtonText}>{t('askAboutPriceButton')}</Text>
          </Pressable>
        </>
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
  heading: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    lineHeight: 32,
    color: theme.colors.forest,
  },
  original: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
  },
  priceBlock: {
    marginBottom: theme.spacing.sm,
  },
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
  honest: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },
  windowRow: {
    flexDirection: 'row',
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
    backgroundColor: theme.colors.cultured,
    borderColor: theme.colors.forest,
  },
  pillText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  pillTextActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.forest,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  change: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.md,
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
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  seasonTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.xs,
  },
  seasonBody: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    lineHeight: 28,
  },
  seasonNote: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    lineHeight: 24,
    marginTop: theme.spacing.sm,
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
