import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import SectionHeader from '../components/SectionHeader';
import PriceRow from '../components/PriceRow';
import EmptyState from '../components/EmptyState';
import PriceAreaChart from '../components/charts/PriceAreaChart';
import { theme } from '../theme/theme';
import { supabase } from '../utils/supabase';
import { usePriceRealtime } from '../hooks/usePriceRealtime';
import { KEY_COMMODITIES, formatFullDate } from '../utils/format';
import type { Commodity, Market, Price, PriceWithRelations } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, language } = useI18n();

  const [commodities, setCommodities] = useState<Commodity[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [selectedMarketId, setSelectedMarketId] = useState<number | null>(null);
  const [latestDate, setLatestDate] = useState<string | null>(null);
  const [latestPrices, setLatestPrices] = useState<PriceWithRelations[]>([]);
  const [featuredId, setFeaturedId] = useState<number | null>(null);
  const [history, setHistory] = useState<Price[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const featuredRef = useRef<number | null>(null);

  const keyCommodities = useMemo(() => {
    const byName = new Map(commodities.map((c) => [c.name, c]));
    return KEY_COMMODITIES.map((name) => byName.get(name)).filter(
      (c): c is Commodity => Boolean(c)
    );
  }, [commodities]);

  const featured = useMemo(() => {
    return (
      keyCommodities.find((c) => c.id === featuredId) ??
      keyCommodities.find((c) => c.name === 'Tomato') ??
      keyCommodities[0] ??
      null
    );
  }, [keyCommodities, featuredId]);

  const fetchHistory = useCallback(async (commodityId: number, marketId?: number) => {
    let query = supabase
      .from('price')
      .select('*')
      .eq('commodity_id', commodityId)
      .order('date', { ascending: false })
      .limit(30);

    if (marketId) {
      query = query.eq('market_id', marketId);
    }

    const { data } = await query;
    setHistory((data ?? []).slice().reverse());
  }, []);

  const load = useCallback(async () => {
    try {
      const [{ data: marketsData }, { data: commoditiesData }] = await Promise.all([
        supabase.from('market').select('*').order('name'),
        supabase.from('commodity').select('*').order('name'),
      ]);
      const marketList = marketsData ?? [];
      const commodityList = commoditiesData ?? [];
      setMarkets(marketList);
      setCommodities(commodityList);

      const featuredCommodity = featuredRef.current
        ? commodityList.find((c) => c.id === featuredRef.current) ?? commodityList[0] ?? null
        : KEY_COMMODITIES.map((name) => commodityList.find((c) => c.name === name)).find(
            (c): c is Commodity => Boolean(c)
          ) ?? commodityList[0] ?? null;

      const { data: latest } = await supabase
        .from('price')
        .select('date')
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      const date = latest?.date ?? null;
      setLatestDate(date);

      let rows: PriceWithRelations[] = [];
      if (date) {
        let priceQuery = supabase
          .from('price')
          .select('*, commodity(name), market(name)')
          .eq('date', date);

        if (selectedMarketId) {
          priceQuery = priceQuery.eq('market_id', selectedMarketId);
        }

        const { data: prices } = await priceQuery;
        rows = (prices ?? []) as PriceWithRelations[];
      }
      setLatestPrices(rows);

      if (featuredCommodity) {
        await fetchHistory(featuredCommodity.id, selectedMarketId ?? marketList[0]?.id);
      } else {
        setHistory([]);
      }
    } finally {
      setLoading(false);
    }
  }, [fetchHistory, selectedMarketId]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const selectMarket = useCallback((marketId: number | null) => {
    setSelectedMarketId(marketId);
  }, []);

  const selectFeatured = useCallback(
    (c: Commodity) => {
      featuredRef.current = c.id;
      setFeaturedId(c.id);
      fetchHistory(c.id, selectedMarketId ?? markets[0]?.id);
    },
    [markets, selectedMarketId, fetchHistory]
  );

  const openDetail = useCallback(
    (c: Commodity) => {
      const selectedMarket = markets.find((m) => m.id === selectedMarketId);
      navigation.navigate('Detail', {
        commodityId: c.id,
        commodityName: c.name,
        marketName: selectedMarket?.name ?? markets[0]?.name,
      });
    },
    [navigation, markets, selectedMarketId]
  );

  const openFeaturedDetail = useCallback(() => {
    if (featured) openDetail(featured);
  }, [featured, openDetail]);

  usePriceRealtime((price) => {
    setLatestPrices((prev) => {
      if (price.date !== latestDate) return prev;
      const next = prev.filter(
        (p) => !(p.commodity_id === price.commodity_id && p.market_id === price.market_id)
      );
      return [...next, { ...price, commodity: null, market: null }];
    });
  });

  const keyRows = useMemo(() => {
    const byCommodity = new Map<number, PriceWithRelations>();
    for (const p of latestPrices) byCommodity.set(p.commodity_id, p);
    return keyCommodities
      .map((c) => {
        const price = byCommodity.get(c.id);
        return price ? { commodity: c, price } : null;
      })
      .filter(
        (x): x is { commodity: Commodity; price: PriceWithRelations } => x !== null
      );
  }, [keyCommodities, latestPrices]);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Text style={styles.heading}>{t('todaysHighlights')}</Text>
      <Text style={styles.subheading}>
        {latestDate
          ? `${t('marketIntelligence')} · ${formatFullDate(latestDate)}`
          : t('marketIntelligence')}
      </Text>

      {/* Market selector pill chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.marketPillsContainer}
      >
        <Pressable
          hitSlop={4}
          onPress={() => selectMarket(null)}
          style={({ pressed }) => [
            styles.marketPill,
            selectedMarketId === null && styles.marketPillActive,
            pressed && styles.pillPressed,
          ]}
        >
          <Text
            style={[
              styles.marketPillText,
              selectedMarketId === null && styles.marketPillTextActive,
            ]}
          >
            {t('allMarkets')}
          </Text>
        </Pressable>
        {markets.map((m) => {
          const isActive = selectedMarketId === m.id;
          return (
            <Pressable
              key={m.id}
              hitSlop={4}
              onPress={() => selectMarket(m.id)}
              style={({ pressed }) => [styles.marketPill, isActive && styles.marketPillActive, pressed && styles.pillPressed]}
            >
              <Text style={[styles.marketPillText, isActive && styles.marketPillTextActive]}>
                {m.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={theme.colors.salmonPink} size="large" />
        </View>
      ) : latestPrices.length === 0 ? (
        <EmptyState
          icon="analytics-outline"
          title="No prices found"
          message="Daily market prices will appear here once available. Try selecting another market or pull to refresh."
        />
      ) : (
        <>
          <SectionHeader
            title={t('todaysHighlights')}
            actionLabel={t('viewAllPrices')}
            onActionPress={() => navigation.navigate('MainTabs', { screen: 'Prices' })}
          />

          {/* Single-Column Full Width Large Rows for Farmers */}
          <View style={styles.listContainer}>
            {keyRows.map(({ commodity, price }) => (
              <PriceRow
                key={commodity.id}
                name={commodity.name}
                priceAvg={price.price_avg}
                priceLow={price.price_low}
                priceHigh={price.price_high}
                unit={commodity.unit}
                marketName={price.market?.name ?? markets[0]?.name}
                onPress={() => openDetail(commodity)}
              />
            ))}
          </View>

          {/* Quick Forecast Banner */}
          <View style={styles.forecastBanner}>
            <View style={styles.forecastBannerText}>
              <Text style={styles.forecastBannerTitle}>{t('quickForecast')}</Text>
              <Text style={styles.forecastBannerSubtitle}>
                {t('forecastSubtitle')}
              </Text>
            </View>
            <Pressable
              hitSlop={4}
              onPress={() => navigation.navigate('MainTabs', { screen: 'Forecast' })}
              style={({ pressed }) => [styles.forecastBannerButton, pressed && styles.pillPressed]}
            >
              <Text style={styles.forecastBannerButtonText}>{t('viewAllForecasts')}</Text>
              <Ionicons name="arrow-forward" size={16} color={theme.colors.white} />
            </Pressable>
          </View>

          {/* Price History Chart */}
          <SectionHeader title={t('priceHistory')} onActionPress={openFeaturedDetail} />
          <View style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <View style={styles.chartHeaderText}>
                <Text style={styles.chartTitle}>{t(`crop_${featured?.name.replace(/\s+/g, '')}`, featured?.name)}</Text>
                <Text style={styles.chartSubtitle}>
                  {`${markets.find((m) => m.id === selectedMarketId)?.name ?? t('allMarkets')} · ${t('days30')}`}
                </Text>
              </View>
              {featured ? (
                <Pressable
                  hitSlop={8}
                  onPress={openFeaturedDetail}
                  style={({ pressed }) => (pressed ? styles.pressed : undefined)}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={theme.fontSize.lg}
                    color={theme.colors.salmonPink}
                  />
                </Pressable>
              ) : null}
            </View>
            {history.length > 0 ? (
              <PriceAreaChart
                items={history.map((h) => ({ value: h.price_avg, date: h.date }))}
              />
            ) : (
              <Text style={styles.chartEmpty}>No history data available.</Text>
            )}
            {keyCommodities.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chips}
              >
                {keyCommodities.map((c) => {
                  const active = c.id === featured?.id;
                  const localizedCrop = t(`crop_${c.name.replace(/\s+/g, '')}`, c.name);
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => selectFeatured(c)}
                      hitSlop={8}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
                        {localizedCrop}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
          </View>
        </>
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
    marginBottom: theme.spacing.md,
  },
  marketPillsContainer: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  marketPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  marketPillActive: {
    backgroundColor: theme.colors.eerieBlack,
    borderColor: theme.colors.eerieBlack,
  },
  pillPressed: {
    opacity: 0.85,
  },
  marketPillText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.davysGray,
  },
  marketPillTextActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.white,
  },
  loadingBox: {
    paddingVertical: theme.spacing.xxl * 2,
    alignItems: 'center',
  },
  listContainer: {
    marginBottom: theme.spacing.sm,
  },
  forecastBanner: {
    backgroundColor: theme.colors.eerieBlack,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  forecastBannerText: {
    marginBottom: theme.spacing.sm,
  },
  forecastBannerTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.white,
  },
  forecastBannerSubtitle: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: theme.colors.spanishGray,
    marginTop: 2,
    lineHeight: 16,
  },
  forecastBannerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.salmonPink,
    paddingVertical: theme.spacing.xs + 2,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.sm,
    gap: theme.spacing.xs,
    alignSelf: 'flex-start',
  },
  forecastBannerButtonText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.white,
  },
  chartCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    ...theme.shadows.card,
    marginBottom: theme.spacing.lg,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  chartHeaderText: {
    flex: 1,
  },
  chartTitle: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
  },
  chartSubtitle: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginTop: theme.spacing.xs,
    textTransform: 'uppercase',
  },
  chartEmpty: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.spanishGray,
    textAlign: 'center',
    paddingVertical: theme.spacing.xl,
  },
  chips: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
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
  pressed: {
    opacity: 0.85,
  },
});
