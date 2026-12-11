import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen, { ScreenLoader } from '../components/Screen';
import EmptyState from '../components/EmptyState';
import PredictionLineChart from '../components/charts/PredictionLineChart';
import StatBox from '../components/StatBox';
import { theme } from '../theme/theme';
import { supabase } from '../utils/supabase';
import {
  MODELED_COMMODITIES,
  addDays,
  formatFullDate,
  formatPrice,
  predictionStats,
} from '../utils/format';
import { FORECAST_SOURCE, fetchAllActiveOptionEForecastOverview, computeMobileFreshness, freshnessMessage } from '../utils/forecastSource';
import type { Commodity, Market, PredictionWithRelations } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';

export default function ForecastScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();

  const [commodities, setCommodities] = useState<Commodity[]>([]);
  const [groups, setGroups] = useState<PredictionWithRelations[][]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<'NETWORK_ERROR' | 'DATABASE_ERROR' | null>(null);

  const loadLegacyGru = useCallback(async () => {
    const { data: predictions } = await supabase
      .from('prediction')
      .select('*, commodity(name), market(name)')
      .order('model_date', { ascending: false })
      .limit(2000);

    const rows = (predictions ?? []) as PredictionWithRelations[];
    // Rows are sorted by model_date desc; for each commodity keep the first
    // (latest) model_date's rows only.
    const latestByCommodity = new Map<number, PredictionWithRelations[]>();
    for (const p of rows) {
      const existing = latestByCommodity.get(p.commodity_id);
      if (!existing) {
        latestByCommodity.set(p.commodity_id, [p]);
        continue;
      }
      if (p.model_date === existing[0].model_date) existing.push(p);
    }

    const list: PredictionWithRelations[][] = [];
    for (const group of latestByCommodity.values()) {
      group.sort((a, b) => a.horizon_day - b.horizon_day);
      if (group.length > 0) list.push(group);
    }
    return list;
  }, []);

  // Phase 41: Option E path. Server-side filtered to ACTIVE rows only
  // (excludes 441 SUPERSEDED rows -- never shown), explicit column
  // selection (never `select('*')`), grouped client-side only because
  // Supabase's REST filter builder has no "latest per group" primitive --
  // the filtering itself is server-side, this is just reshaping an
  // already-small, already-filtered result.
  const loadOptionE = useCallback(async (commodityList: Commodity[]) => {
    const [{ data: marketsData }, rows] = await Promise.all([
      supabase.from('market').select('*'),
      fetchAllActiveOptionEForecastOverview(supabase as any),
    ]);
    const marketsById = new Map<number, Market>((marketsData ?? []).map((m: Market) => [m.id, m]));
    const commoditiesById = new Map<number, Commodity>(commodityList.map((c) => [c.id, c]));

    const byCommodity = new Map<number, PredictionWithRelations[]>();
    for (const r of rows) {
      if (byCommodity.has(r.commodity_id)) continue; // first-encountered market per commodity, matching legacy behavior
      byCommodity.set(r.commodity_id, []);
    }
    for (const r of rows) {
      const bucket = byCommodity.get(r.commodity_id);
      if (!bucket) continue;
      if (bucket.length > 0 && bucket[0].market_id !== r.market_id) continue; // keep one market per commodity
      bucket.push({
        id: 0,
        commodity_id: r.commodity_id,
        market_id: r.market_id,
        model_date: r.forecast_date,
        horizon_day: r.horizon_day,
        price_low: null,
        price_high: null,
        price_avg: r.predicted_price_avg,
        created_at: r.created_at,
        commodity: commoditiesById.get(r.commodity_id) ?? null,
        market: marketsById.get(r.market_id) ?? null,
      });
    }

    const list: PredictionWithRelations[][] = [];
    for (const group of byCommodity.values()) {
      group.sort((a, b) => a.horizon_day - b.horizon_day);
      if (group.length > 0) list.push(group);
    }
    return list;
  }, []);

  const load = useCallback(async () => {
    const { data: commoditiesData } = await supabase.from('commodity').select('*').order('name');
    const commodityList = commoditiesData ?? [];
    setCommodities(commodityList);

    setLoadError(null);
    let list: PredictionWithRelations[][];
    try {
      list = FORECAST_SOURCE === 'option_e_supabase' ? await loadOptionE(commodityList) : await loadLegacyGru();
    } catch (e) {
      // Phase 41: previously unhandled -- a failed query left `groups`
      // stale/empty with no user-visible explanation.
      const message = String((e as Error)?.message ?? e);
      setLoadError(/network|fetch/i.test(message) ? 'NETWORK_ERROR' : 'DATABASE_ERROR');
      setGroups([]);
      return;
    }

    // Modeled commodities first, then alphabetical -- unchanged ordering
    // preference regardless of source.
    const modeledOrder = MODELED_COMMODITIES.map((name, index) => [name, index] as const);
    list.sort((a, b) => {
      const an = a[0].commodity?.name ?? '';
      const bn = b[0].commodity?.name ?? '';
      const ai = modeledOrder.find(([n]) => n === an)?.[1] ?? 99;
      const bi = modeledOrder.find(([n]) => n === bn)?.[1] ?? 99;
      return ai - bi || an.localeCompare(bn);
    });

    setGroups(list);
  }, [loadOptionE, loadLegacyGru]);

  useEffect(() => {
    (async () => {
      await load();
      setLoading(false);
    })();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const lastModelDate = useMemo(() => {
    if (groups.length === 0) return null;
    let latest: string | null = null;
    for (const group of groups) {
      const date = group[0]?.model_date ?? null;
      if (date && (!latest || date > latest)) latest = date;
    }
    return latest;
  }, [groups]);

  const openDetail = (commodityId: number, rawName: string, marketName?: string) => {
    navigation.navigate('Detail', {
      commodityId,
      commodityName: rawName,
      marketName,
    });
  };

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Text style={styles.heading}>{t('forecastTitle')}</Text>
      <Text style={styles.subheading}>
        {/* Phase 41: never label an Option E forecast "GRU" -- the
            legacy-path wording is only shown while FORECAST_SOURCE is
            still 'legacy_supabase' (the default). */}
        {lastModelDate
          ? `${FORECAST_SOURCE === 'option_e_supabase' ? t('forecastSubtitleOptionE', '7-day Option E forecast') : t('forecastSubtitle')} · ${formatFullDate(lastModelDate)}`
          : FORECAST_SOURCE === 'option_e_supabase' ? t('forecastSubtitleOptionE', '7-day Option E forecast') : t('forecastSubtitle')}
      </Text>

      {loading ? (
        <ScreenLoader />
      ) : loadError ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={loadError === 'NETWORK_ERROR' ? 'Network unavailable' : 'Forecasts unavailable'}
          message={
            loadError === 'NETWORK_ERROR'
              ? 'Unable to reach the network. Pull to refresh once connected.'
              : 'Forecasts could not be loaded right now. Pull to refresh to try again.'
          }
        />
      ) : groups.length === 0 ? (
        <EmptyState
          icon="analytics-outline"
          title={t('noForecasts')}
          message="7-day predictions will appear here once the forecast pipeline has run. Pull to refresh."
        />
      ) : (
        groups.map((group) => {
          const pred = group[0];
          const rawName = pred.commodity?.name ?? 'Commodity';
          const localizedName = t(`crop_${rawName.replace(/\s+/g, '')}`, rawName);
          const marketName = pred.market?.name ?? '';
          const stats = predictionStats(group);
          // A missing predicted price is dropped, never plotted as a fake 0.
          const items = group
            .filter((p) => p.price_avg != null)
            .map((p) => ({
              value: p.price_avg as number,
              date: addDays(p.model_date, p.horizon_day),
            }));
          // Phase 41: freshness is computed the same way regardless of
          // source (model_date age vs. today) -- never hardcoded, always
          // derived from the real row this card is displaying.
          const freshness = FORECAST_SOURCE === 'option_e_supabase' ? computeMobileFreshness(pred.model_date, 'HARTI') : null;

          return (
            <Pressable
              key={pred.commodity_id}
              onPress={() => openDetail(pred.commodity_id, rawName, marketName)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderText}>
                  <Text style={styles.cardTitle}>{localizedName}</Text>
                  {localizedName !== rawName && (
                    <Text style={styles.originalName}>{rawName}</Text>
                  )}
                  <Text style={styles.cardSubtitle}>
                    {`${marketName || 'Market'} · model ${formatFullDate(pred.model_date)}`}
                  </Text>
                  {freshness && freshness !== 'FRESH' && (
                    <Text style={styles.freshnessWarning}>{freshnessMessage(freshness)}</Text>
                  )}
                </View>
                <Ionicons
                  name="trending-up"
                  size={theme.fontSize.xl}
                  color={theme.colors.salmonPink}
                />
              </View>

              <PredictionLineChart items={items} />

              <View style={styles.statsRow}>
                <StatBox
                  label={t('low7d')}
                  value={formatPrice(stats.low)}
                  color={theme.colors.oceanGreen}
                />
                <StatBox
                  label={t('avg7d')}
                  value={formatPrice(stats.avg)}
                  color={theme.colors.salmonPink}
                />
                <StatBox
                  label={t('high7d')}
                  value={formatPrice(stats.high)}
                  color={theme.colors.bittersweet}
                />
              </View>
            </Pressable>
          );
        })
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
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
    lineHeight: 18,
  },
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    ...theme.shadows.card,
    marginBottom: theme.spacing.lg,
  },
  pressed: {
    opacity: 0.9,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  cardHeaderText: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  cardTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
  },
  originalName: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  cardSubtitle: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginTop: theme.spacing.xs,
    textTransform: 'uppercase',
  },
  freshnessWarning: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: theme.colors.bittersweet,
    marginTop: theme.spacing.xs,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
});
