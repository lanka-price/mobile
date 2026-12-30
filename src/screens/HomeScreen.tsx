import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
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
import { flags } from '../config/flags';
import { DISTRICTS, savedPushDistrict, updatePushDistrict } from '../engagement/push';
import type { Price } from '../types/db';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';

type Board = { date: string | null; quotes: Quote[] };

function PushDistrictRow() {
  const { t, language } = useI18n();
  const [district, setDistrict] = useState<string>();
  useEffect(() => { savedPushDistrict().then(setDistrict).catch(() => undefined); }, []);
  return (
    <View>
      <Text style={styles.chartSubtitle}>{t('pushDistrict')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {DISTRICTS.map((name) => (
          <Pressable
            key={name}
            onPress={() => { setDistrict(name); updatePushDistrict(name, language).catch(() => undefined); }}
            accessibilityRole="button"
            accessibilityState={{ selected: district === name }}
            style={[styles.chip, district === name && styles.chipActive]}
          >
            <Text style={[styles.chipText, district === name && styles.chipTextActive]}>{name}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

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


  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.hero}>
        <Image source={require('../../assets/market-highlands.webp')} style={styles.heroImage} contentFit="cover" contentPosition="right" accessible={false} />
        <LinearGradient colors={[theme.colors.forest, theme.colors.forestShade, theme.colors.forestFade]} locations={[0, 0.65, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        <Text accessibilityRole="header" style={styles.heading}>{t('homeWholesale')}</Text>
        <Text style={styles.subheading}>
          {recordedDate
            ? t('recordedOn').replace('{date}', formatFullDate(recordedDate, language))
            : t('officialNote')}
        </Text>
      </View>
      <MarketSelector markets={markets} marketId={marketId} onSelect={select} />
      {stale && recordedDate ? <StaleBanner date={recordedDate} compact /> : null}

      <Pressable
        style={({ pressed }) => [styles.askCard, pressed && styles.pressed]}
        onPress={() => navigation.navigate('AskAboutPrice', { mode: 'crop' })}
        accessibilityRole="button"
        accessibilityLabel={t('homeCropHelp')}
        accessibilityHint={t('homeCropHelpDetail')}
      >
        <View style={styles.askIcon}>
          <Ionicons name="leaf-outline" size={23} color={theme.colors.forest} />
        </View>
        <View style={styles.askCopy}>
          <Text style={styles.askTitle}>{t('homeCropHelp')}</Text>
          <Text style={styles.askBody}>{t('homeCropHelpDetail')}</Text>
        </View>
        <Ionicons name="chevron-forward" size={19} color={theme.colors.forest} />
      </Pressable>

      <EngagementBannerSlot enablePush={flags.push} />
      {flags.push ? <PushDistrictRow /> : null}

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
          <SectionHeader title={t('todaysHighlights')} actionLabel={t('viewAllPrices')} onActionPress={() => navigation.navigate('Prices')} />
          <Text style={styles.note}>{t('sinceLastMarket')}</Text>
          {quotes.slice(0, 5).map((quote) => (
            <PriceRow
              key={quote.commodity.id}
              name={quote.commodity.name}
              priceAvg={quote.price.price_avg}
              unit={quote.price.unit ?? quote.commodity.unit}
              trend={quoteChange(quote)}
              onPress={() => openDetail(quote)}
            />
          ))}

          <SectionHeader title={t('priceHistory')} />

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
                {quotes.slice(0, 5).map((quote) => {
                  const active = quote.commodity.id === featured.commodity.id;
                  return (
                    <Pressable
                      key={quote.commodity.id}
                      onPress={() => setFeaturedId(quote.commodity.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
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

        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: theme.colors.forest,
    borderRadius: theme.radii.lg,
    overflow: 'hidden',
    minHeight: 133,
    justifyContent: 'center',
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  heroImage: StyleSheet.absoluteFill,
  heading: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    lineHeight: 37,
    color: theme.colors.paper,
    maxWidth: '86%',
  },
  subheading: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    lineHeight: 23,
    color: theme.colors.white,
    marginTop: theme.spacing.xs,
    maxWidth: '84%',
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.md,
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
    ...theme.shadows.card,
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
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    minHeight: 72,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.card,
  },
  pressed: { opacity: 0.76 },
  askIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
  },
  askCopy: { flex: 1 },
  askTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    lineHeight: 25,
    color: theme.colors.forest,
  },
  askBody: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    lineHeight: 23,
    color: theme.colors.onyx,
    marginTop: theme.spacing.xs,
  },
});
