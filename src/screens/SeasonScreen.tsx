import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import EmptyState from '../components/EmptyState';
import { FadeIn, PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import MarketSelector from '../components/MarketSelector';
import { useMarket } from '../data/MarketContext';
import { fetchBoard, fetchCommodities, fetchSeasonCompare, type SeasonCompare } from '../data/prices';
import { FARMER_CROPS, formatQuotedPrice } from '../utils/format';
import type { Commodity } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';
import CropBadge from '../components/icons/CropBadge';

type Card = SeasonCompare & { name: string; unit: string | null };

export default function SeasonScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();
  const { markets, marketId, ready, select } = useMarket();

  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(
    async (mode: 'load' | 'refresh') => {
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
        const byId = new Map(compared.map((item) => [item.commodityId, item]));
        setCards(
          chosen
            .map((item) => {
              const row = byId.get(item.id);
              return row ? { ...row, name: item.name, unit: item.unit } : null;
            })
            .filter((item): item is Card => item != null && item.recentCount > 0)
        );
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [marketId]
  );

  useEffect(() => {
    if (!ready) return;
    setLoading(true);
    load('load');
  }, [ready, load]);

  const selectedMarket = markets.find((market) => market.id === marketId) ?? null;

  return (
    <Screen refreshing={refreshing} onRefresh={() => load('refresh')}>
      <Text style={styles.heading}>{t('seasonTitle')}</Text>
      <Text style={styles.subheading}>{t('seasonSubtitle')}</Text>

      <MarketSelector markets={markets} marketId={marketId} onSelect={select} />

      {loading && cards.length === 0 ? (
        <PriceListSkeleton />
      ) : error && cards.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t('loadFailed')}
          message={t('pullToRetry')}
          actionLabel={t('tryAgain')}
          onActionPress={() => load('refresh')}
        />
      ) : cards.length === 0 ? (
        <EmptyState icon="leaf-outline" title={t('noComparison')} message={t('seasonSubtitle')} />
      ) : (
        <FadeIn>
          {cards.map((card) => {
            const localName = t(`crop_${card.name.replace(/\s+/g, '')}`, card.name);
            const diff =
              card.recentAvg != null && card.lastYearAvg != null ? Math.round(card.recentAvg - card.lastYearAvg) : null;
            return (
              <Pressable
                key={card.commodityId}
                style={styles.card}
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
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {localName}
                  </Text>
                </View>
                <Text style={styles.cardLine}>
                  {t('thisPeriod')}: {formatQuotedPrice(card.recentAvg, card.unit)}
                </Text>
                <Text style={styles.cardLine}>
                  {t('lastYear')}: {card.lastYearCount > 0 ? formatQuotedPrice(card.lastYearAvg, card.unit) : t('noLastYear')}
                </Text>
                {diff != null ? (
                  <Text style={[styles.diff, diff < 0 && styles.diffDown]}>
                    {t('difference')}: {formatQuotedPrice(Math.abs(diff), card.unit)}{' '}
                    {diff > 0 ? t('upLabel') : diff < 0 ? t('downLabel') : t('sameLabel')}
                  </Text>
                ) : null}
                <Text style={styles.meta}>
                  {t('recordedDays')}: {card.recentCount}
                  {selectedMarket ? ` · ${selectedMarket.name}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  subheading: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    lineHeight: 24,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
    backgroundColor: theme.colors.salmonPink,
    borderColor: theme.colors.salmonPink,
  },
  pillText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  pillTextActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.paper,
  },
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  cardTitle: {
    flex: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.forest,
  },
  heading: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: theme.colors.forest,
    marginTop: theme.spacing.xs,
  },
  cardLine: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    lineHeight: 28,
  },
  diff: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.salmonPink,
    marginTop: theme.spacing.xs,
  },
  diffDown: {
    color: theme.colors.bittersweet,
  },
  meta: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
    marginTop: theme.spacing.sm,
  },
});
