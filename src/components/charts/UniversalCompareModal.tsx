import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';
import { useI18n } from '../../i18n/I18nContext';
import CheckboxList from '../CheckboxList';
import DropdownSelect from '../DropdownSelect';
import PriceAreaChart, { SERIES_COLORS, type ChartSeries, type GuideLevels } from './PriceAreaChart';
import ForecastEstimateCards from './ForecastEstimateCards';
import { alignSeriesByDate, forecastGuideLevels } from './alignSeries';
import {
  fetchCommodities,
  fetchHistory,
  fetchMarketsForCommodity,
  type Quote,
} from '../../data/prices';
import { getForecastForSeries } from '../../forecast/ForecastProvider';
import { supabase } from '../../utils/supabase';
import type { Commodity, Market } from '../../types/db';
import { localizeMarketName } from '../../i18n/marketNames';

export type CompareMode = 'crops' | 'markets';

type Props = {
  visible: boolean;
  onClose: () => void;
  mode: CompareMode;
  marketId: number | null;
  marketName?: string | null;
  quotes?: Quote[];
  seedCommodityId?: number;
  seedCommodityName?: string;
  language: 'en' | 'si' | 'ta';
};

const WINDOWS = [
  { days: 30, key: 'window30' },
  { days: 90, key: 'window90' },
  { days: 365, key: 'window365' },
] as const;

/** Full-screen compare chart — checkbox multi-select, any number of series. */
export default function UniversalCompareModal({
  visible,
  onClose,
  mode: initialMode,
  marketId,
  marketName,
  quotes = [],
  seedCommodityId,
  seedCommodityName,
  language,
}: Props) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;

  const [mode, setMode] = useState<CompareMode>(initialMode);
  const [windowDays, setWindowDays] = useState<30 | 90 | 365>(30);
  const [selectedCropIds, setSelectedCropIds] = useState<number[]>([]);
  const [selectedMarketIds, setSelectedMarketIds] = useState<number[]>([]);
  const [commodities, setCommodities] = useState<Commodity[]>([]);
  const [cropMarkets, setCropMarkets] = useState<Market[]>([]);
  const [series, setSeries] = useState<ChartSeries[]>([]);
  const [guides, setGuides] = useState<GuideLevels | null>(null);
  const [guidesFromForecast, setGuidesFromForecast] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setMode(initialMode);
  }, [visible, initialMode]);

  useEffect(() => {
    if (!visible) return;
    if (mode === 'crops') {
      const fromBoard = quotes.slice(0, 3).map((quote) => quote.commodity.id);
      const seed =
        seedCommodityId && !fromBoard.includes(seedCommodityId)
          ? [seedCommodityId, ...fromBoard]
          : fromBoard;
      setSelectedCropIds(seed);
      if (marketId != null) setSelectedMarketIds([marketId]);
    } else if (seedCommodityId != null) {
      setSelectedCropIds([seedCommodityId]);
    }
  }, [visible, mode, quotes, seedCommodityId, marketId]);

  useEffect(() => {
    if (!visible) return;
    fetchCommodities()
      .then((rows) => setCommodities(rows.filter((row) => (row.category?.trim() || '') !== 'Fish')))
      .catch(() => setCommodities([]));
  }, [visible]);

  useEffect(() => {
    if (!visible || mode !== 'markets' || selectedCropIds[0] == null) return;
    fetchMarketsForCommodity(selectedCropIds[0])
      .then((rows) => {
        setCropMarkets(rows);
        setSelectedMarketIds((current) => {
          const keep = current.filter((id) => rows.some((market) => market.id === id));
          if (keep.length >= 1) return keep;
          return rows.slice(0, Math.min(3, rows.length)).map((market) => market.id);
        });
      })
      .catch(() => setCropMarkets([]));
  }, [visible, mode, selectedCropIds]);

  const loadSeries = useCallback(async () => {
    if (!visible) return;
    setLoading(true);
    try {
      if (mode === 'crops' && marketId != null) {
        const ids = selectedCropIds;
        const loaded = await Promise.all(
          ids.map(async (commodityId, index) => {
            const commodity =
              quotes.find((quote) => quote.commodity.id === commodityId)?.commodity ??
              commodities.find((row) => row.id === commodityId);
            const name = commodity?.name ?? seedCommodityName ?? String(commodityId);
            const history = await fetchHistory(commodityId, marketId, windowDays);
            return {
              id: `c-${commodityId}`,
              label: t(`crop_${name.replace(/\s+/g, '')}`, name),
              color: SERIES_COLORS[index % SERIES_COLORS.length],
              items: history
                .filter((row) => row.price_avg != null)
                .map((row) => ({ value: row.price_avg as number, date: row.date })),
            } satisfies ChartSeries;
          })
        );
        setSeries(alignSeriesByDate(loaded.filter((entry) => entry.items.length > 0)));
        if (ids.length === 1) {
          const commodity =
            quotes.find((quote) => quote.commodity.id === ids[0])?.commodity ??
            commodities.find((row) => row.id === ids[0]);
          const forecast = await getForecastForSeries(supabase as never, {
            commodityId: ids[0],
            marketId,
            product: commodity?.name ?? seedCommodityName ?? '',
            market: marketName ?? '',
          });
          const fromModel = forecastGuideLevels(
            forecast.map((row) => ({ predictedPrice: row.predictedPrice }))
          );
          if (fromModel) {
            setGuides(fromModel);
            setGuidesFromForecast(true);
          } else {
            const last = loaded[0]?.items.filter((p) => p.value != null).slice(-1)[0];
            const quote = quotes.find((q) => q.commodity.id === ids[0]);
            const low = quote?.price.price_low;
            const high = quote?.price.price_high;
            const avg = quote?.price.price_avg ?? last?.value;
            if (low != null && high != null && avg != null && low < high) {
              setGuides({ min: low, avg, max: high });
              setGuidesFromForecast(false);
            } else {
              setGuides(null);
              setGuidesFromForecast(false);
            }
          }
        } else {
          setGuides(null);
          setGuidesFromForecast(false);
        }
      } else if (mode === 'markets' && selectedCropIds[0] != null) {
        const commodityId = selectedCropIds[0];
        const markets = selectedMarketIds;
        const loaded = await Promise.all(
          markets.map(async (id, index) => {
            const market = cropMarkets.find((row) => row.id === id);
            const history = await fetchHistory(commodityId, id, windowDays);
            return {
              id: `m-${id}`,
              label: market ? localizeMarketName(market.name, t) : String(id),
              color: SERIES_COLORS[index % SERIES_COLORS.length],
              items: history
                .filter((row) => row.price_avg != null)
                .map((row) => ({ value: row.price_avg as number, date: row.date })),
            } satisfies ChartSeries;
          })
        );
        setSeries(alignSeriesByDate(loaded.filter((entry) => entry.items.length > 0)));
        setGuides(null);
        setGuidesFromForecast(false);
      } else {
        setSeries([]);
        setGuides(null);
        setGuidesFromForecast(false);
      }
    } catch {
      setSeries([]);
      setGuides(null);
      setGuidesFromForecast(false);
    } finally {
      setLoading(false);
    }
  }, [
    visible,
    mode,
    marketId,
    marketName,
    selectedCropIds,
    selectedMarketIds,
    windowDays,
    quotes,
    commodities,
    cropMarkets,
    seedCommodityName,
    t,
  ]);

  useEffect(() => {
    loadSeries();
  }, [loadSeries]);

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

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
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
          <Pressable onPress={onClose} style={styles.closeButton} accessibilityRole="button" accessibilityLabel={t('close', 'Close')}>
            <Ionicons name="chevron-back" size={22} color={theme.colors.forest} />
          </Pressable>
          <Text style={styles.title} numberOfLines={1}>
            {t('comparePrices')}
          </Text>
        </View>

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
              value={selectedCropIds[0] != null ? String(selectedCropIds[0]) : null}
              options={cropOptions}
              searchable
              onChange={(value) => setSelectedCropIds([Number(value)])}
            />
            <CheckboxList
              label={t('selectMarkets', 'Select markets')}
              options={marketOptions}
              selected={selectedMarketIds.map(String)}
              onChange={(values) => setSelectedMarketIds(values.map(Number))}
            />
          </>
        )}

        <View style={[styles.chartCard, { minHeight: landscape ? height * 0.4 : 260 }]}>
          {loading ? (
            <ActivityIndicator color={theme.colors.forest} style={{ marginTop: 40 }} />
          ) : series.length === 0 ? (
            <Text style={styles.empty}>{t('noHistory')}</Text>
          ) : (
            <PriceAreaChart
              series={selectedCropIds.length === 1 && mode === 'crops' ? undefined : series}
              items={
                selectedCropIds.length === 1 && mode === 'crops' ? series[0]?.items : undefined
              }
              guides={landscape && mode === 'crops' && selectedCropIds.length === 1 ? guides : null}
              height={landscape ? Math.max(200, height * 0.38) : 240}
              compact
            />
          )}
        </View>

        {landscape && guides && mode === 'crops' && selectedCropIds.length === 1 ? (
          <ForecastEstimateCards guides={guides} fromForecast={guidesFromForecast} />
        ) : null}

        <Text style={styles.footnote}>
          {landscape && guides ? t('forecastGuidesNote') : t('notAForecast')}
          {!landscape ? ` · ${t('rotateForLarger', 'Rotate for a larger chart')}` : ''}
        </Text>
        <Text style={styles.meta}>
          {mode === 'crops'
            ? `${marketName ? localizeMarketName(marketName, t) : ''} · ${t('wholesaleShort', 'Wholesale')}`
            : `${seedCommodityName ?? ''} · ${language.toUpperCase()}`}
        </Text>
      </View>
    </Modal>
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
    paddingHorizontal: theme.spacing.md,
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
