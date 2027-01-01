import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import ScreenIntro from '../components/ScreenIntro';
import EmptyState from '../components/EmptyState';
import { FadeIn, PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import MarketSelector from '../components/MarketSelector';
import { useMarket } from '../data/MarketContext';
import { fetchBoard, fetchCommodities, fetchSeasonCompare, type SeasonCompare } from '../data/prices';
import { FARMER_CROPS, formatDateRange, formatQuotedPrice } from '../utils/format';
import type { Commodity } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';
import PriceChange from '../components/PriceChange';
import CropBadge from '../components/icons/CropBadge';
import { localizeMarketName } from '../i18n/marketNames';

type Card = SeasonCompare & { name: string; unit: string | null };

export default function SeasonScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, language } = useI18n();
  const { markets, marketId, ready, failed, select, reload } = useMarket();

  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const version = useRef(0);

  const load = useCallback(
    async (mode: 'load' | 'refresh') => {
      const request = ++version.current;
      if (marketId == null) {
        setLoading(false);
        return;
      }
      if (mode === 'refresh') setRefreshing(true);
      try {
        const [commodities, board] = await Promise.all([fetchCommodities(), fetchBoard(marketId)]);
        const chosen = FARMER_CROPS.map((name) => commodities.find((item) => item.name === name)).filter(
          (item): item is Commodity => Boolean(item)
        );
        const compared = board.date ? await fetchSeasonCompare(
          marketId,
          chosen.map((item) => item.id),
          board.date
        ) : [];
        if (request !== version.current) return;
        const byId = new Map(compared.map((item) => [item.commodityId, item]));
        const observedUnits = new Map(board.quotes.map((item) => [item.commodity.id, item.price.unit]));
        setCards(
          chosen
            .map((item) => {
              const row = byId.get(item.id);
              return row ? { ...row, name: item.name, unit: observedUnits.get(item.id) ?? item.unit } : null;
            })
            .filter((item): item is Card => item != null && item.recentCount > 0)
        );
        setError(false);
      } catch {
        if (request === version.current) setError(true);
      } finally {
        if (request === version.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [marketId]
  );

  useEffect(() => {
    if (!ready) return;
    setCards([]);
    setLoading(true);
    load('load');
    return () => { version.current += 1; };
  }, [ready, load]);

  const selectedMarket = markets.find((market) => market.id === marketId) ?? null;

  return (
    <Screen refreshing={refreshing} onRefresh={() => (failed ? reload() : load('refresh'))}>
      <ScreenIntro title={t('seasonTitle')} description={t('seasonSubtitle')} />

      <MarketSelector markets={markets} marketId={marketId} onSelect={select} />

      {loading && cards.length === 0 ? (
        <PriceListSkeleton />
      ) : (error || failed) && cards.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t('loadFailed')}
          message={t('pullToRetry')}
          actionLabel={t('tryAgain')}
          onActionPress={() => (failed ? reload() : load('refresh'))}
        />
      ) : cards.length === 0 ? (
        <EmptyState icon="leaf-outline" title={t('noComparison')} message={t('seasonSubtitle')} />
      ) : (
        <FadeIn>
          {cards.map((card) => {
            const localName = t(`crop_${card.name.replace(/\s+/g, '')}`, card.name);
            const baseline = card.lastYearAvg ?? card.previousAvg;
            const diff = card.recentAvg != null && baseline != null ? Math.round(card.recentAvg - baseline) : null;
            return (
              <Pressable
                key={card.commodityId}
                style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                accessibilityRole="button"
                onPress={() =>
                  navigation.navigate('Detail', {
                    commodityId: card.commodityId,
                    commodityName: card.name,
                    marketName: selectedMarket?.name,
                  })
                }
              >
                <View style={styles.cardHeader}>
                  <CropBadge name={card.name} size={48} />
                  <Text style={styles.cardTitle}>{localName}</Text>
                  {diff != null ? <PriceChange value={diff} large /> : null}
                </View>
                {[
                  { label: t('thisPeriod'), window: card.windows.recent, avg: card.recentAvg, count: card.recentCount },
                  { label: t('lastYear'), window: card.windows.lastYear, avg: card.lastYearAvg, count: card.lastYearCount },
                  ...(card.previousCount > 0 ? [{ label: t('previous30'), window: card.windows.previous, avg: card.previousAvg, count: card.previousCount }] : []),
                ].map((period) => (
                  <View key={period.label} style={styles.period}>
                    <View style={styles.when}>
                      <Text style={styles.label}>{period.label}</Text>
                      <Text style={styles.meta}>{formatDateRange(period.window.start, period.window.end, language)}</Text>
                    </View>
                    <Text style={period.count ? styles.price : styles.none}>{period.count ? formatQuotedPrice(period.avg, card.unit) : t('noLastYear')}</Text>
                  </View>
                ))}
              </Pressable>
            );
          })}
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  pressed: { backgroundColor: theme.colors.cultured },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  cardTitle: {
    flex: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    lineHeight: 34,
    color: theme.colors.eerieBlack,
  },
  period: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingVertical: theme.spacing.sm,
  },
  when: { flex: 1 },
  label: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack },
  price: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, lineHeight: 28, color: theme.colors.eerieBlack },
  none: { maxWidth: '45%', fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.sonicSilver, textAlign: 'right' },
  meta: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.sonicSilver },
});
