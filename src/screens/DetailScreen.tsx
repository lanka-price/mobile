import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import EmptyState from '../components/EmptyState';
import StatBox from '../components/StatBox';
import PriceAreaChart from '../components/charts/PriceAreaChart';
import { PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import MarketSelector from '../components/MarketSelector';
import { useMarket } from '../data/MarketContext';
import { fetchHistory, fetchSeasonCompare, type SeasonCompare } from '../data/prices';
import { formatFullDate, formatQuotedPrice, isStalePrice, priceStats } from '../utils/format';
import StaleBanner from '../components/StaleBanner';
import type { Price } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';
import { getCropIconComponent } from '../components/icons/CropIcons';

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
  const [unit, setUnit] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const localizedName = t(`crop_${commodityName.replace(/\s+/g, '')}`, commodityName);
  const { component: CropSvgIcon, bg: avatarBg } = getCropIconComponent(commodityName);

  useEffect(() => {
    if (!ready || marketId != null || !marketName) return;
    const match = markets.find((market) => market.name === marketName);
    if (match) select(match.id);
  }, [ready, marketId, marketName, markets, select]);

  const load = useCallback(
    async (mode: 'load' | 'refresh') => {
      if (marketId == null) {
        setLoading(false);
        return;
      }
      if (mode === 'refresh') setRefreshing(true);
      try {
        const rows = await fetchHistory(commodityId, marketId, windowDays);
        setHistory(rows);
        setUnit(rows[rows.length - 1]?.unit ?? null);
        const anchor = rows[rows.length - 1]?.date ?? new Date().toISOString().slice(0, 10);
        const [compared] = await fetchSeasonCompare(marketId, [commodityId], anchor);
        setSeason(compared ?? null);
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [commodityId, marketId, windowDays]
  );

  useEffect(() => {
    if (!ready || marketId == null) return;
    setHistory([]);
    setSeason(null);
    setLoading(true);
    load('load');
  }, [ready, marketId, load]);

  const stats = useMemo(() => priceStats(history), [history]);
  const latest = history[history.length - 1] ?? null;
  const previous = history.length > 1 ? history[history.length - 2] : null;
  const change = latest && previous ? latest.price_avg - previous.price_avg : null;
  const selectedMarket = markets.find((market) => market.id === marketId) ?? null;

  const seasonLine = useMemo(() => {
    if (!season || season.recentAvg == null || season.lastYearAvg == null || season.lastYearCount === 0) {
      return t('noLastYear');
    }
    const diff = Math.round(season.recentAvg - season.lastYearAvg);
    const direction = diff > 0 ? t('upLabel') : diff < 0 ? t('downLabel') : t('sameLabel');
    return `${t('thisPeriod')} ${formatQuotedPrice(season.recentAvg, unit)} · ${t('lastYear')} ${formatQuotedPrice(season.lastYearAvg, unit)} · ${t('difference')} ${formatQuotedPrice(Math.abs(diff), unit)} ${direction}`;
  }, [season, t, unit]);

  return (
    <Screen edges={['bottom', 'left', 'right']} refreshing={refreshing} onRefresh={() => load('refresh')} showTopBar={false}>
      <View style={styles.headerRow}>
        <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
          <CropSvgIcon size={34} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.heading}>{localizedName}</Text>
          {localizedName !== commodityName ? <Text style={styles.original}>{commodityName}</Text> : null}
          <Text style={styles.subheading}>
            {[selectedMarket?.name, latest ? formatFullDate(latest.date, language) : null].filter(Boolean).join(' · ')}
          </Text>
          {latest ? <Text style={styles.latest}>{formatQuotedPrice(latest.price_avg, unit)}</Text> : null}
        </View>
      </View>

      <Text style={styles.honest}>{t('notAForecast')}</Text>

      {latest && isStalePrice(latest.date) ? <StaleBanner date={latest.date} /> : null}

      <MarketSelector markets={markets} marketId={marketId} onSelect={select} />

      <View style={styles.windowRow}>
        {WINDOWS.map((item) => {
          const active = windowDays === item.days;
          return (
            <Pressable
              key={item.days}
              onPress={() => setWindowDays(item.days)}
              style={[styles.pill, active && styles.pillActive]}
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
            <StatBox label={t('lowestPrice')} value={formatQuotedPrice(stats.low, unit)} />
            <StatBox label={t('averagePrice')} value={formatQuotedPrice(stats.avg, unit)} color={theme.colors.leafGreen} />
            <StatBox label={t('highestPrice')} value={formatQuotedPrice(stats.high, unit)} />
          </View>

          {change != null ? (
            <Text style={styles.change}>
              {t('sinceLastMarket')}: {formatQuotedPrice(Math.abs(change), unit)}{' '}
              {change > 0 ? t('upLabel') : change < 0 ? t('downLabel') : t('sameLabel')}
            </Text>
          ) : null}

          <View style={styles.card}>
            <PriceAreaChart items={history.map((row) => ({ value: row.price_avg, date: row.date }))} />
          </View>

          <View style={styles.seasonCard}>
            <Text style={styles.seasonTitle}>{t('seasonTitle')}</Text>
            <Text style={styles.seasonBody}>{seasonLine}</Text>
            <Text style={styles.seasonNote}>{t('seasonSubtitle')}</Text>
          </View>

          <Pressable
            style={styles.askButton}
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
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={theme.colors.white} />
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
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  headerText: { flex: 1 },
  heading: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: theme.colors.eerieBlack,
  },
  original: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
  },
  latest: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    lineHeight: 34,
    color: theme.colors.leafGreen,
    marginBottom: theme.spacing.sm,
  },
  subheading: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    marginTop: 2,
  },
  honest: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    lineHeight: 24,
    marginBottom: theme.spacing.md,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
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
    minHeight: 44,
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: theme.colors.salmonPink,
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
    backgroundColor: theme.colors.white,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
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
    backgroundColor: theme.colors.salmonPink,
    borderRadius: theme.radii.md,
    minHeight: 52,
    marginBottom: theme.spacing.lg,
  },
  askButtonText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.white,
  },
});
