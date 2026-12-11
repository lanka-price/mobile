import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen, { ScreenLoader } from '../components/Screen';
import PriceRow from '../components/PriceRow';
import EmptyState from '../components/EmptyState';
import { theme } from '../theme/theme';
import { supabase } from '../utils/supabase';
import { usePriceRealtime } from '../hooks/usePriceRealtime';
import { formatCategory } from '../utils/format';
import type { Commodity, Market, Price } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';

type SortOption = 'default' | 'high-low' | 'low-high';

export default function PricesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();

  const [commodities, setCommodities] = useState<Commodity[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [selectedMarketId, setSelectedMarketId] = useState<number | null>(null);
  const [prices, setPrices] = useState<Price[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('default');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const selectedMarketIdRef = useRef<number | null>(null);

  const load = useCallback(async (marketId?: number) => {
    const [{ data: marketsData }, { data: commoditiesData }] = await Promise.all([
      supabase.from('market').select('*').order('name'),
      supabase.from('commodity').select('*').order('name'),
    ]);
    const marketList = marketsData ?? [];
    setMarkets(marketList);
    setCommodities(commoditiesData ?? []);

    const targetId = marketId ?? selectedMarketIdRef.current ?? marketList[0]?.id ?? null;
    setSelectedMarketId(targetId);
    selectedMarketIdRef.current = targetId;

    if (targetId == null) {
      setPrices([]);
      return;
    }

    const { data: latest } = await supabase
      .from('price')
      .select('date')
      .eq('market_id', targetId)
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle();

    let rows: Price[] = [];
    if (latest?.date) {
      const { data } = await supabase
        .from('price')
        .select('*')
        .eq('market_id', targetId)
        .eq('date', latest.date);
      rows = (data ?? []) as Price[];
    }
    setPrices(rows);
  }, []);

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

  const openDetail = useCallback(
    (c: Commodity, market: Market | null) => {
      navigation.navigate('Detail', {
        commodityId: c.id,
        commodityName: c.name,
        marketName: market?.name,
      });
    },
    [navigation]
  );

  usePriceRealtime((price) => {
    if (price.market_id !== selectedMarketIdRef.current) return;
    setPrices((prev) => {
      const next = prev.filter(
        (p) => !(p.commodity_id === price.commodity_id && p.date === price.date)
      );
      return [...next, price];
    });
  });

  const selectedMarket = useMemo(
    () => markets.find((m) => m.id === selectedMarketId) ?? null,
    [markets, selectedMarketId]
  );

  const priceByCommodity = useMemo(() => {
    const map = new Map<number, Price>();
    for (const p of prices) map.set(p.commodity_id, p);
    return map;
  }, [prices]);

  const filteredCommodities = useMemo(() => {
    let list = commodities;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      list = commodities.filter((c) => {
        const enName = c.name.toLowerCase();
        const locKey = `crop_${c.name.replace(/\s+/g, '')}`;
        const locName = t(locKey).toLowerCase();
        return enName.includes(query) || locName.includes(query);
      });
    }

    if (sortOption === 'high-low') {
      return [...list].sort((a, b) => {
        const pA = priceByCommodity.get(a.id)?.price_avg ?? 0;
        const pB = priceByCommodity.get(b.id)?.price_avg ?? 0;
        return pB - pA;
      });
    } else if (sortOption === 'low-high') {
      return [...list].sort((a, b) => {
        const pA = priceByCommodity.get(a.id)?.price_avg ?? 0;
        const pB = priceByCommodity.get(b.id)?.price_avg ?? 0;
        return pA - pB;
      });
    }

    return list;
  }, [commodities, searchQuery, sortOption, priceByCommodity, t]);

  const grouped = useMemo(() => {
    const map = new Map<string, Commodity[]>();
    for (const c of filteredCommodities) {
      const cat = c.category?.trim() || 'Other';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(c);
    }
    return [...map.entries()];
  }, [filteredCommodities]);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Text style={styles.heading}>{t('marketPricesTitle')}</Text>
      <Text style={styles.subheading}>{t('newsSubtitle')}</Text>

      {/* Search Input & Sort Options Bar */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={20} color={theme.colors.sonicSilver} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor={theme.colors.spanishGray}
          style={styles.searchInput}
        />
        {searchQuery ? (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={20} color={theme.colors.sonicSilver} />
          </Pressable>
        ) : null}
      </View>

      {/* Sorting Control Pills */}
      <View style={styles.sortContainer}>
        <Text style={styles.sortLabel}>Sort:</Text>
        <Pressable
          hitSlop={4}
          onPress={() => setSortOption('default')}
          style={({ pressed }) => [styles.sortPill, sortOption === 'default' && styles.sortPillActive, pressed && styles.pillPressed]}
        >
          <Text style={[styles.sortText, sortOption === 'default' && styles.sortTextActive]}>
            Category
          </Text>
        </Pressable>
        <Pressable
          hitSlop={4}
          onPress={() => setSortOption('high-low')}
          style={({ pressed }) => [styles.sortPill, sortOption === 'high-low' && styles.sortPillActive, pressed && styles.pillPressed]}
        >
          <Text style={[styles.sortText, sortOption === 'high-low' && styles.sortTextActive]}>
            Highest Price
          </Text>
        </Pressable>
        <Pressable
          hitSlop={4}
          onPress={() => setSortOption('low-high')}
          style={({ pressed }) => [styles.sortPill, sortOption === 'low-high' && styles.sortPillActive, pressed && styles.pillPressed]}
        >
          <Text style={[styles.sortText, sortOption === 'low-high' && styles.sortTextActive]}>
            Lowest Price
          </Text>
        </Pressable>
      </View>

      {/* Markets Horizontal Bar */}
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
      ) : filteredCommodities.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title={t('noPricesFound')}
          message="Try searching for a different crop name or reset filters."
        />
      ) : (
        grouped.map(([category, items]) => (
          <View key={category} style={styles.section}>
            <Text style={styles.categoryTitle}>{formatCategory(category)}</Text>
            <View style={styles.listContainer}>
              {items.map((c) => {
                const price = priceByCommodity.get(c.id);
                return (
                  <PriceRow
                    key={c.id}
                    name={c.name}
                    priceAvg={price?.price_avg}
                    priceLow={price?.price_low}
                    priceHigh={price?.price_high}
                    unit={c.unit}
                    marketName={selectedMarket?.name}
                    onPress={() => openDetail(c, selectedMarket)}
                  />
                );
              })}
            </View>
          </View>
        ))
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    padding: 0,
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  sortLabel: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.davysGray,
    marginRight: 2,
  },
  sortPill: {
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.cultured,
  },
  sortPillActive: {
    backgroundColor: theme.colors.salmonPink,
  },
  pillPressed: {
    opacity: 0.85,
  },
  sortText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.davysGray,
  },
  sortTextActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.white,
  },
  chipsWrap: {
    marginBottom: theme.spacing.md,
  },
  chips: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: {
    backgroundColor: theme.colors.salmonPink,
    borderColor: theme.colors.salmonPink,
  },
  chipLabel: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  chipLabelActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.white,
  },
  section: {
    marginTop: theme.spacing.md,
  },
  categoryTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.sm,
  },
  listContainer: {
    marginBottom: theme.spacing.xs,
  },
});
