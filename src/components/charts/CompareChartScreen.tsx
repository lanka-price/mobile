import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';
import { useI18n } from '../../i18n/I18nContext';
import CheckboxList from '../CheckboxList';
import DropdownSelect from '../DropdownSelect';
import PriceAreaChart, { SERIES_COLORS, type ChartSeries, type GuideLevels } from './PriceAreaChart';
import ForecastEstimateCards from './ForecastEstimateCards';
import { alignSeriesByDate, forecastGuideLevels, groupChartSeries } from './alignSeries';
import {
  fetchCommodities,
  fetchHistory,
  fetchMarketsForCommodity,
} from '../../data/prices';
import { getForecastForSeries } from '../../forecast/ForecastProvider';
import { supabase } from '../../utils/supabase';
import type { Commodity, Market } from '../../types/db';
import { localizeMarketName } from '../../i18n/marketNames';

export type CompareMode = 'crops' | 'markets';

const WINDOWS = [
  { days: 30, key: 'window30' },
  { days: 90, key: 'window90' },
  { days: 365, key: 'window365' },
] as const;

export default function CompareChartScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'CompareChart'>) {
  const { marketId, marketName, quotes } = route.params;
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const wide = width - insets.left - insets.right >= 610 && landscape;

  const [mode, setMode] = useState<CompareMode>('crops');
  const [windowDays, setWindowDays] = useState<30 | 90 | 365>(30);
  const [selectedCropIds, setSelectedCropIds] = useState(() => quotes.slice(0, 3).map(({ commodity }) => commodity.id));
  const [marketCropId, setMarketCropId] = useState<number | undefined>(quotes[0]?.commodity.id);
  const [selectedMarketIds, setSelectedMarketIds] = useState<number[]>([]);
  const [commodities, setCommodities] = useState<Commodity[]>([]);
  const [cropMarkets, setCropMarkets] = useState<Market[]>([]);
  const [series, setSeries] = useState<ChartSeries[]>([]);
  const [guides, setGuides] = useState<GuideLevels | null>(null);
  const [guidesFromForecast, setGuidesFromForecast] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [marketError, setMarketError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    fetchCommodities()
      .then((rows) => {
        if (current) setCommodities(rows.filter((row) => row.category?.trim() !== 'Fish'));
      })
      .catch(() => {});
    return () => { current = false; };
  }, []);

  useEffect(() => {
    if (marketCropId == null) return;
    let current = true;
    setMarketError(false);
    fetchMarketsForCommodity(marketCropId, windowDays)
      .then((rows) => {
        if (!current) return;
        setCropMarkets(rows);
        setSelectedMarketIds((previous) => {
          const keep = previous.filter((id) => rows.some((market) => market.id === id));
          if (keep.length) return keep;
          const activeMarket = rows.find((market) => market.id === marketId);
          const preferred = activeMarket ? [activeMarket, ...rows.filter((market) => market.id !== marketId)] : rows;
          return preferred.slice(0, 3).map((row) => row.id);
        });
      })
      .catch(() => { if (current) setMarketError(true); });
    return () => { current = false; };
  }, [marketCropId, marketId, retry, windowDays]);

  useEffect(() => {
    let current = true;
    const requests = mode === 'crops' && marketId != null
      ? selectedCropIds.map((id, index) => {
          const name = quotes.find((q) => q.commodity.id === id)?.commodity.name ?? commodities.find((c) => c.id === id)?.name ?? String(id);
          return { commodityId: id, marketId, id: `c-${id}`, label: t(`crop_${name.replace(/\s+/g, '')}`, name), color: SERIES_COLORS[index % SERIES_COLORS.length] };
        })
      : mode === 'markets' && marketCropId != null
        ? selectedMarketIds.map((id, index) => {
            const market = cropMarkets.find((row) => row.id === id);
            return { commodityId: marketCropId, marketId: id, id: `m-${id}`, label: market ? localizeMarketName(market.name, t) : String(id), color: SERIES_COLORS[index % SERIES_COLORS.length] };
          })
        : [];

    setSeries([]);
    setGuides(null);
    setGuidesFromForecast(false);
    setError(false);
    setLoading(requests.length > 0);
    if (!requests.length) return;
    async function load() {
      try {
        const results = await Promise.allSettled(requests.map(async (entry) => {
          const rows = await fetchHistory(entry.commodityId, entry.marketId, windowDays);
          return { ...entry, unit: rows.at(-1)?.unit, items: rows.map((row) => ({ value: row.price_avg, date: row.date })) };
        }));
        if (!current) return;
        const loaded = results.flatMap((result) => result.status === 'fulfilled' && result.value.items.length ? [result.value] : []);
        setSeries(loaded);
        setError(results.some((result) => result.status === 'rejected'));
        setLoading(false);

        if (mode !== 'crops' || requests.length !== 1 || loaded.length !== 1) return;
        const entry = loaded[0];
        const quote = quotes.find((q) => q.commodity.id === entry.commodityId)?.price;
        if (quote?.price_low != null && quote.price_high != null && quote.price_avg != null && quote.price_low < quote.price_high) {
          setGuides({ min: quote.price_low, avg: quote.price_avg, max: quote.price_high });
        }
        const forecast = await getForecastForSeries(supabase as never, {
          commodityId: entry.commodityId, marketId: entry.marketId, product: entry.label, market: marketName ?? '',
        }).catch(() => []);
        if (!current) return;
        const levels = forecastGuideLevels(forecast);
        if (levels) {
          setGuides(levels);
          setGuidesFromForecast(true);
        }
      } finally {
        if (current) setLoading(false);
      }
    }
    void load();
    return () => { current = false; };
  }, [mode, marketId, marketName, marketCropId, selectedCropIds, selectedMarketIds, cropMarkets, windowDays, quotes, commodities, t, retry]);

  const cropOptions = useMemo(() => {
    const boardFirst = quotes.map((quote) => quote.commodity);
    const rest = commodities.filter((row) => !boardFirst.some((item) => item.id === row.id));
    return [...boardFirst, ...rest].map((commodity) => ({
      value: String(commodity.id),
      label: t(`crop_${commodity.name.replace(/\s+/g, '')}`, commodity.name),
      searchText: commodity.name,
    }));
  }, [quotes, commodities, t]);

  const marketOptions = useMemo(
    () =>
      cropMarkets.map((market) => ({
        value: String(market.id),
        label: localizeMarketName(market.name, t),
        searchText: market.name,
      })),
    [cropMarkets, t]
  );

  const showError = error || (mode === 'markets' && marketError);

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top + theme.spacing.sm,
          paddingBottom: insets.bottom + theme.spacing.md,
          paddingLeft: insets.left + theme.spacing.lg,
          paddingRight: insets.right + theme.spacing.lg,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Pressable onPress={() => navigation.goBack()} style={styles.closeButton} accessibilityRole="button" accessibilityLabel={t('close', 'Close')}>
          <Ionicons name="chevron-back" size={22} color={theme.colors.forest} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {t('comparePrices')}
        </Text>
      </View>

      <View style={[styles.workspace, wide && styles.workspaceWide]}>
        <ScrollView style={wide ? styles.sidebar : styles.filters} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
          <View style={styles.modeRow}>
            {(['crops', 'markets'] as const).map((key) => {
              const active = mode === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setMode(key)}
                  style={[styles.modePill, active && styles.modePillActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.modeText, active && styles.modeTextActive]}>
                    {key === 'crops' ? t('compareCrops', 'Compare crops') : t('compareMarkets', 'Compare markets')}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.windowRow}>
            {WINDOWS.map((item) => {
              const active = windowDays === item.days;
              return (
                <Pressable
                  key={item.days}
                  onPress={() => setWindowDays(item.days)}
                  accessibilityRole="button" accessibilityState={{ selected: active }}
                  style={[styles.windowPill, active && styles.windowPillActive]}
                >
                  <Text style={[styles.windowText, active && styles.windowTextActive]}>{t(item.key)}</Text>
                </Pressable>
              );
            })}
          </View>

          {mode === 'crops' ? (
            <CheckboxList
              label={t('selectCrops', 'Select crops')}
              options={cropOptions}
              selected={selectedCropIds.map(String)}
              onChange={(values) => setSelectedCropIds(values.map(Number))}
            />
          ) : (
            <>
              <DropdownSelect
                label={t('cropLabel', 'Crop')}
                value={marketCropId != null ? String(marketCropId) : null}
                options={cropOptions}
                searchable
                landscape={landscape}
                onChange={(value) => {
                  if (Number(value) === marketCropId) return;
                  setCropMarkets([]);
                  setSelectedMarketIds([]);
                  setMarketCropId(Number(value));
                }}
              />
              <CheckboxList
                label={t('selectMarkets', 'Select markets')}
                options={marketOptions}
                selected={selectedMarketIds.map(String)}
                onChange={(values) => setSelectedMarketIds(values.map(Number))}
              />
            </>
          )}

        </ScrollView>

        <ScrollView style={styles.chartPane} contentContainerStyle={styles.chartPaneContent}>
          {mode === 'crops' && marketName ? <Text style={styles.meta}>{localizeMarketName(marketName, t)}</Text> : null}
          {showError ? (
            <Pressable onPress={() => setRetry((value) => value + 1)} accessibilityRole="button">
              <Text style={styles.footnote}>{t('loadFailed')} · {t('tryAgain')}</Text>
            </Pressable>
          ) : null}
          {loading ? (
            <ActivityIndicator color={theme.colors.forest} style={styles.empty} />
          ) : series.length === 0 ? (
            showError ? null : <Text style={styles.empty}>{t('noHistory')}</Text>
          ) : (
            groupChartSeries(series).map(([unit, entries]) => (
              <View key={entries[0].id} style={styles.chartCard}>
                <PriceAreaChart
                  series={mode === 'crops' && series.length === 1 ? undefined : alignSeriesByDate(entries)}
                  items={mode === 'crops' && series.length === 1 ? entries[0].items : undefined}
                  guides={landscape && guidesFromForecast && series.length === 1 ? guides : null}
                  unit={unit}
                  height={landscape ? Math.max(155, height - insets.top - insets.bottom - 145) : 240}
                  compact
                />
              </View>
            ))
          )}
          {landscape && guides && mode === 'crops' && series.length === 1 ? (
            <ForecastEstimateCards guides={guides} fromForecast={guidesFromForecast} unit={series[0].unit} />
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cultured,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: theme.colors.forest,
  },
  workspace: { flex: 1, gap: theme.spacing.sm },
  workspaceWide: { flexDirection: 'row', gap: theme.spacing.md },
  sidebar: { flexGrow: 0, flexBasis: 232 },
  filters: { flexGrow: 0, flexShrink: 1, maxHeight: '45%' },
  chartPane: { flex: 1, minWidth: 0 },
  chartPaneContent: { paddingBottom: theme.spacing.sm, gap: theme.spacing.sm },
  modeRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  modePill: {
    flex: 1,
    minHeight: 44,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cultured,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.sm,
  },
  modePillActive: {
    backgroundColor: theme.colors.forest,
    borderColor: theme.colors.forest,
  },
  modeText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.davysGray,
    textAlign: 'center',
  },
  modeTextActive: {
    color: theme.colors.paper,
  },
  windowRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  windowPill: {
    flex: 1,
    paddingHorizontal: theme.spacing.xs,
    minHeight: 40,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    justifyContent: 'center',
  },
  windowPillActive: {
    backgroundColor: theme.colors.eerieBlack,
  },
  windowText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.davysGray,
    textAlign: 'center',
  },
  windowTextActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.paper,
  },
  chartCard: {
    flexGrow: 1,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.paper,
    padding: theme.spacing.md,
  },
  empty: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
    textAlign: 'center',
    marginTop: 48,
  },
  footnote: {
    marginTop: theme.spacing.md,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    lineHeight: 18,
    color: theme.colors.sonicSilver,
  },
  meta: {
    marginTop: theme.spacing.xs,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.eerieBlack,
  },
});
