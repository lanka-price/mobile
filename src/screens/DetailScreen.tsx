import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen, { ScreenLoader } from '../components/Screen';
import EmptyState from '../components/EmptyState';
import StatBox from '../components/StatBox';
import HistoryPredictionChart from '../components/charts/HistoryPredictionChart';
import { theme } from '../theme/theme';
import { supabase } from '../utils/supabase';
import { usePriceRealtime } from '../hooks/usePriceRealtime';
import { addDays, formatFullDate, formatPrice, priceStats } from '../utils/format';
import { FORECAST_SOURCE, fetchOptionEForecastFromSupabase, computeMobileFreshness, freshnessMessage, type MobileFreshness } from '../utils/forecastSource';
import type { Market, Prediction, Price } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';
import { getCropIconComponent } from '../components/icons/CropIcons';

export default function DetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'Detail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { commodityId, commodityName, marketName } = route.params;
  const { t, language } = useI18n();

  const [markets, setMarkets] = useState<Market[]>([]);
  const [selectedMarketId, setSelectedMarketId] = useState<number | null>(null);
  const [unit, setUnit] = useState<string | null>(null);
  const [history, setHistory] = useState<Price[]>([]);
  const [prediction, setPrediction] = useState<Prediction[]>([]);
  const [forecastFreshness, setForecastFreshness] = useState<MobileFreshness | null>(null);
  const [forecastExplanation, setForecastExplanation] = useState<{
    strategy: string;
    routingReason: string | null;
    reliabilityClass: string | null;
    validationStatus: string | null;
  } | null>(null);
  const [forecastError, setForecastError] = useState<'NETWORK_ERROR' | 'DATABASE_ERROR' | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const selectedMarketIdRef = useRef<number | null>(null);

  const localizedCropName = t(`crop_${commodityName.replace(/\s+/g, '')}`, commodityName);
  const { component: CropSvgIcon, bg: avatarBg } = getCropIconComponent(commodityName);

  const loadHistory = useCallback(
    async (marketId: number) => {
      const { data } = await supabase
        .from('price')
        .select('*')
        .eq('commodity_id', commodityId)
        .eq('market_id', marketId)
        .order('date', { ascending: false })
        .limit(30);
      setHistory((data ?? []).slice().reverse());
    },
    [commodityId]
  );

  // Phase 38: behind the existing FORECAST_SOURCE flag (mobile/src/utils/forecastSource.ts).
  // Default is 'legacy_supabase' -- this branch is OPTION_E_ENABLED = false
  // until a human explicitly validates the Option E path end-to-end and
  // flips EXPO_PUBLIC_FORECAST_SOURCE. Both branches populate the exact
  // same `Prediction[]` shape the rest of this component already renders
  // (chart, stats, advisory text) -- the data-transformation layer, not a
  // UI rewrite. If Option E has no ACTIVE forecast yet for this pair, the
  // result is an empty array (the existing empty-state handling below
  // already covers `prediction.length === 0`) -- never a silent fallback
  // to GRU's `prediction` table.
  const loadPredictionLegacyGru = useCallback(
    async (marketId: number) => {
      const { data } = await supabase
        .from('prediction')
        .select('*')
        .eq('commodity_id', commodityId)
        .eq('market_id', marketId)
        .order('model_date', { ascending: false })
        .limit(7);
      const rows = (data ?? []) as Prediction[];
      const latest = rows[0]?.model_date ?? null;
      return latest
        ? rows.filter((r) => r.model_date === latest).sort((a, b) => a.horizon_day - b.horizon_day)
        : [];
    },
    [commodityId]
  );

  const loadPredictionOptionE = useCallback(
    async (marketId: number): Promise<Prediction[]> => {
      // Cast at the boundary: `supabase` is a fully-generic SupabaseClient<Database>
      // whose chained builder types TypeScript cannot cheaply structurally
      // match against forecastSource.ts's minimal SupabaseLike interface
      // (causes "Type instantiation is excessively deep"). The runtime
      // shape (.from().select().eq().eq().eq()) is identical either way.
      const rows = await fetchOptionEForecastFromSupabase(supabase as unknown as Parameters<typeof fetchOptionEForecastFromSupabase>[0], {
        commodityId,
        marketId,
      });

      if (rows.length === 0) {
        setForecastFreshness(null);
        setForecastExplanation(null);
        return [];
      }

      // Phase 40: never display a STALE forecast as current. forecast_date
      // is shared across every horizon row for one generation, so freshness
      // is computed once from the first row.
      const freshness = computeMobileFreshness(rows[0].forecast_date, rows[0].source_id);
      setForecastFreshness(freshness);

      // Phase 41: explainability -- strategy/routing_reason/reliability_class/
      // validation_status are real columns already present on the row
      // (src/forecasting/router.py's own certified output, persisted by
      // forecast_writer.py). No new predictive claim is made here -- this
      // is a passthrough of what the certified router already decided.
      setForecastExplanation({
        strategy: rows[0].strategy,
        routingReason: rows[0].routing_reason,
        reliabilityClass: rows[0].reliability_class,
        validationStatus: rows[0].validation_status,
      });

      if (freshness === 'STALE') {
        return [];
      }

      // Map forecast_predictions' shape into the existing Prediction shape
      // (model_date/horizon_day/price_avg) so the chart/stats/advisory
      // logic below needs no changes to consume either source.
      return rows.map((r) => ({
        id: 0,
        commodity_id: r.commodity_id,
        market_id: r.market_id,
        model_date: r.forecast_date,
        horizon_day: r.horizon_day,
        price_low: null,
        price_high: null,
        price_avg: r.predicted_price_avg,
        created_at: r.created_at,
      }));
    },
    [commodityId]
  );

  const loadPrediction = useCallback(
    async (marketId: number) => {
      if (FORECAST_SOURCE !== 'option_e_supabase') {
        setForecastFreshness(null);
        const rows = await loadPredictionLegacyGru(marketId);
        setPrediction(rows);
        return;
      }
      // Phase 41: previously any thrown error here (network failure, RLS
      // denial, malformed response) was unhandled -- the screen would
      // stay in `loading` state forever with no user-visible feedback,
      // never a crash but also never a real error state. Real gap, real
      // fix, scoped to the new Option E path only (the legacy path is
      // left exactly as it has run in production, unchanged).
      setForecastError(null);
      try {
        const rows = await loadPredictionOptionE(marketId);
        setPrediction(rows);
      } catch (e) {
        const message = String((e as Error)?.message ?? e);
        setForecastError(/network|fetch/i.test(message) ? 'NETWORK_ERROR' : 'DATABASE_ERROR');
        setPrediction([]);
        setForecastFreshness(null);
        setForecastExplanation(null);
      }
    },
    [loadPredictionOptionE, loadPredictionLegacyGru]
  );

  const load = useCallback(
    async (marketId?: number) => {
      const { data: marketsData } = await supabase.from('market').select('*').order('name');
      const marketList = marketsData ?? [];
      setMarkets(marketList);

      const targetId =
        marketId ??
        selectedMarketIdRef.current ??
        (marketName ? marketList.find((m) => m.name === marketName)?.id : undefined) ??
        marketList[0]?.id ??
        null;
      setSelectedMarketId(targetId);
      selectedMarketIdRef.current = targetId;

      const { data: commodityData } = await supabase
        .from('commodity')
        .select('unit')
        .eq('id', commodityId)
        .maybeSingle();
      setUnit(commodityData?.unit ?? null);

      if (targetId != null) {
        await Promise.all([loadHistory(targetId), loadPrediction(targetId)]);
      } else {
        setHistory([]);
        setPrediction([]);
      }
    },
    [commodityId, marketName, loadHistory, loadPrediction]
  );

  useEffect(() => {
    (async () => {
      await load();
      setLoading(false);
    })();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load(selectedMarketIdRef.current ?? undefined);
    setRefreshing(false);
  }, [load]);

  const selectMarket = useCallback(
    (m: Market) => {
      setSelectedMarketId(m.id);
      selectedMarketIdRef.current = m.id;
      load(m.id);
    },
    [load]
  );

  usePriceRealtime((price) => {
    if (price.commodity_id !== commodityId) return;
    if (price.market_id !== selectedMarketIdRef.current) return;
    setHistory((prev) => {
      if (prev.some((p) => p.date === price.date)) return prev;
      const next = [...prev, price].sort((a, b) => a.date.localeCompare(b.date));
      return next.slice(-30);
    });
  });

  const selectedMarket = useMemo(
    () => markets.find((m) => m.id === selectedMarketId) ?? null,
    [markets, selectedMarketId]
  );

  const stats = useMemo(() => priceStats(history), [history]);

  const chartItems = useMemo(
    () => ({
      history: history.map((p) => ({ date: p.date, value: p.price_avg })),
      // A missing predicted price must never be plotted as 0 -- that would
      // draw a fake drop-to-zero point on the chart. Points with no real
      // value are dropped from the series instead of faked.
      prediction: prediction
        .filter((p) => p.price_avg != null)
        .map((p) => ({
          date: addDays(p.model_date, p.horizon_day),
          value: p.price_avg as number,
        })),
    }),
    [history, prediction]
  );

  const advisoryText = useMemo(() => {
    if (prediction.length === 0) return null;
    const lastPred = prediction[prediction.length - 1]?.price_avg ?? 0;
    const firstHist = history[history.length - 1]?.price_avg ?? lastPred;
    const diff = lastPred - firstHist;

    if (language === 'si') {
      return diff > 0
        ? `💡 ගොවි උපදෙස: ඉදිරි දින 7 තුළ ${localizedCropName} මිල රු. ${Math.round(lastPred)} දක්වා ඉහළ යා හැක. අස්වැන්න වෙළඳපොළට යැවීම සඳහා සුදුසු කාලයයි.`
        : `💡 ගොවි උපදෙස: ඉදිරි දින 7 තුළ මිල රු. ${Math.round(lastPred)} මට්ටමේ පවතිනු ඇතැයි ගණන් බලා ඇත.`;
    } else if (language === 'ta') {
      return diff > 0
        ? `💡 விவசாயி ஆலோசனை: அடுத்த 7 நாட்களில் ${localizedCropName} விலை ரூ. ${Math.round(lastPred)} வரை உயர வாய்ப்புள்ளது.`
        : `💡 விவசாயி ஆலோசனை: அடுத்த 7 நாட்களில் விலை ரூ. ${Math.round(lastPred)} மட்டத்தில் இருக்கும் எனக் கணிக்கப்பட்டுள்ளது.`;
    }

    // Phase 38 / Part 6: never label a forecast "GRU Model" when it wasn't
    // produced by GRU. This text is legacy-path-only wording; while
    // FORECAST_SOURCE stays 'legacy_supabase' (the default), it is
    // unchanged from before this phase.
    const modelLabel = FORECAST_SOURCE === 'option_e_supabase' ? 'Option E forecast' : 'GRU Model';
    return diff > 0
      ? `💡 Farmer Advisory: ${modelLabel} projects ${localizedCropName} price rising towards Rs. ${Math.round(lastPred)}/kg in the next 7 days. Favorable time for market delivery.`
      : `💡 Farmer Advisory: Prices are projected to stabilize around Rs. ${Math.round(lastPred)}/kg over the coming 7 days.`;
  }, [prediction, history, language, localizedCropName]);

  return (
    <Screen edges={['bottom', 'left', 'right']} refreshing={refreshing} onRefresh={onRefresh} showTopBar={false}>
      {/* Visual Crop Avatar Header Bar */}
      <View style={styles.cropHeaderRow}>
        <View style={[styles.avatarBox, { backgroundColor: avatarBg }]}>
          <CropSvgIcon size={34} />
        </View>
        <View style={styles.cropTitleBox}>
          <Text style={styles.heading}>{localizedCropName}</Text>
          {localizedCropName !== commodityName && (
            <Text style={styles.originalName}>{commodityName}</Text>
          )}
          <Text style={styles.subheading}>
            {[unit ?? t('unitKg'), selectedMarket?.name].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>

      {/* Advisory Banner */}
      {advisoryText && (
        <View style={styles.advisoryCard}>
          <Text style={styles.advisoryText}>{advisoryText}</Text>
        </View>
      )}

      <Pressable
        style={styles.askButton}
        onPress={() =>
          navigation.navigate('AskAboutPrice', {
            commodityId,
            commodityName,
            marketId: selectedMarket?.id,
            marketName: selectedMarket?.name,
            price: history[history.length - 1]?.price_avg ?? undefined,
            unit: unit ?? undefined,
            observedDate: history[history.length - 1]?.date,
          })
        }
      >
        <Ionicons name="sparkles-outline" size={theme.fontSize.md} color={theme.colors.salmonPink} />
        <Text style={styles.askButtonText}>{t('askAboutPriceButton', 'Ask about this price')}</Text>
      </Pressable>
      {/* Phase 41: explicit error state -- never leaves the screen silently
          stuck in a loading spinner when the Option E query genuinely fails. */}
      {FORECAST_SOURCE === 'option_e_supabase' && forecastError && (
        <View style={styles.alertCard}>
          <Text style={styles.alertText}>
            {forecastError === 'NETWORK_ERROR'
              ? t('forecastNetworkError', 'Unable to reach the network. Forecast could not be loaded.')
              : t('forecastDatabaseError', 'Forecast could not be loaded right now. Please try again.')}
          </Text>
        </View>
      )}

      {/* Phase 40: explicit unavailable state -- never silently show nothing
          when a forecast exists but is too stale to display, and never show
          it as if it were current. */}
      {FORECAST_SOURCE === 'option_e_supabase' && !forecastError && forecastFreshness === 'STALE' && (
        <View style={styles.alertCard}>
          <Text style={styles.alertText}>
            {t('forecastUnavailableStale', 'Forecast unavailable — source data for this product has not updated recently.')}
          </Text>
        </View>
      )}

      {/* Phase 41: explainability -- evidence-backed passthrough only, no
          new predictive claims, never shown for a STALE (unavailable)
          forecast. */}
      {FORECAST_SOURCE === 'option_e_supabase' && forecastFreshness !== 'STALE' && forecastExplanation && (
        <View style={styles.infoCard}>
          <Text style={styles.explanationLine}>
            {t('forecastStrategyLabel', 'Strategy')}: {forecastExplanation.strategy}
          </Text>
          {forecastExplanation.reliabilityClass && (
            <Text style={styles.explanationLine}>
              {t('forecastReliabilityLabel', 'Reliability')}: {forecastExplanation.reliabilityClass}
            </Text>
          )}
          {forecastExplanation.validationStatus && (
            <Text style={styles.explanationLine}>
              {t('forecastValidationLabel', 'Validation status')}: {forecastExplanation.validationStatus}
            </Text>
          )}
          {forecastExplanation.routingReason && (
            <Text style={styles.explanationLine}>{forecastExplanation.routingReason}</Text>
          )}
          {forecastFreshness && forecastFreshness !== 'FRESH' && (
            <Text style={styles.explanationLine}>{freshnessMessage(forecastFreshness)}</Text>
          )}
        </View>
      )}

      {markets.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={styles.chipsWrap}
        >
          {markets.map((m) => {
            const active = m.id === selectedMarketId;
            return (
              <Pressable
                key={m.id}
                onPress={() => selectMarket(m)}
                hitSlop={8}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{m.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {loading ? (
        <ScreenLoader />
      ) : history.length === 0 && prediction.length === 0 ? (
        <EmptyState
          icon="bar-chart-outline"
          title="No price history yet"
          message="Price history and forecasts for this commodity will appear here once data is available."
        />
      ) : (
        <>
          <View style={styles.statsRow}>
            <StatBox label={t('lowestPrice')} value={formatPrice(stats.low)} color={theme.colors.oceanGreen} />
            <StatBox
              label={t('averagePrice')}
              value={formatPrice(stats.avg)}
              color={theme.colors.salmonPink}
            />
            <StatBox
              label={t('highestPrice')}
              value={formatPrice(stats.high)}
              color={theme.colors.bittersweet}
            />
          </View>

          <View style={styles.card}>
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendLine, { backgroundColor: theme.colors.salmonPink }]} />
                <Text style={styles.legendText}>{t('days30')}</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendLine, styles.legendDashed]} />
                <Text style={styles.legendText}>{t('forecastTab')}</Text>
              </View>
            </View>
            <HistoryPredictionChart
              history={chartItems.history}
              prediction={chartItems.prediction}
            />
          </View>

          {prediction.length > 0 ? (
            <View style={styles.note}>
              <Ionicons
                name="information-circle-outline"
                size={theme.fontSize.md}
                color={theme.colors.sonicSilver}
              />
              <Text style={styles.noteText}>
                {FORECAST_SOURCE === 'option_e_supabase'
                  ? "Dashed line shows the forecast horizon from "
                  : "Dashed line shows the GRU model's 7-day forecast from "}
                {formatFullDate(prediction[0].model_date)}.
              </Text>
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cropHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.xs,
  },
  avatarBox: {
    width: 60,
    height: 60,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  cropTitleBox: {
    flex: 1,
  },
  heading: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: theme.colors.eerieBlack,
    lineHeight: 24,
  },
  originalName: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  subheading: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.davysGray,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  advisoryCard: {
    backgroundColor: 'rgba(255, 154, 173, 0.12)',
    borderColor: theme.colors.salmonPink,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  advisoryText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs + 1,
    color: theme.colors.eerieBlack,
    lineHeight: 18,
  },
  askButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.salmonPink,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm + 2,
    marginBottom: theme.spacing.md,
  },
  askButtonText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.salmonPink,
  },
  alertCard: {
    backgroundColor: 'rgba(255, 102, 102, 0.10)',
    borderColor: theme.colors.bittersweet,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  alertText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs + 1,
    color: theme.colors.bittersweet,
    lineHeight: 18,
  },
  infoCard: {
    backgroundColor: theme.colors.cultured,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  explanationLine: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    lineHeight: 16,
  },
  chipsWrap: {
    marginBottom: theme.spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.cultured,
  },
  chipActive: {
    backgroundColor: theme.colors.salmonPink,
  },
  chipLabel: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  chipLabelActive: {
    color: theme.colors.white,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    ...theme.shadows.card,
  },
  legend: {
    flexDirection: 'row',
    gap: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendLine: {
    width: 22,
    height: 4,
    borderRadius: 2,
    marginRight: theme.spacing.xs,
  },
  legendDashed: {
    borderWidth: 1,
    borderColor: theme.colors.bittersweet,
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  legendText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  noteText: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
    lineHeight: 20,
  },
});
