import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import EmptyState from '../components/EmptyState';
import { FadeIn, PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import { useMarket } from '../data/MarketContext';
import { fetchCommodities, fetchSeasonCompare, type SeasonCompare } from '../data/prices';
import { FARMER_CROPS, formatPrice } from '../utils/format';
import type { Commodity } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';

type Card = SeasonCompare & { name: string };

export default function ForecastScreen() {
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
        const commodities = await fetchCommodities();
        const chosen = FARMER_CROPS.map((name) => commodities.find((item) => item.name === name)).filter(
          (item): item is Commodity => Boolean(item)
        );
        const anchor = new Date().toISOString().slice(0, 10);
        const compared = await fetchSeasonCompare(
          marketId,
          chosen.map((item) => item.id),
          anchor
        );
        const byId = new Map(compared.map((item) => [item.commodityId, item]));
        setCards(
          chosen
            .map((item) => {
              const row = byId.get(item.id);
              return row ? { ...row, name: item.name } : null;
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

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {markets.map((market) => {
          const active = market.id === marketId;
          return (
            <Pressable key={market.id} onPress={() => select(market.id)} style={[styles.pill, active && styles.pillActive]}>
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{market.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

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
        <EmptyState icon="leaf-outline" title={t('noHistory')} message={t('officialNote')} />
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
                <Text style={styles.cardTitle}>{localName}</Text>
                <Text style={styles.cardLine}>
                  {t('thisPeriod')}: {formatPrice(card.recentAvg)}
                </Text>
                <Text style={styles.cardLine}>
                  {t('lastYear')}: {card.lastYearCount > 0 ? formatPrice(card.lastYearAvg) : t('noLastYear')}
                </Text>
                {diff != null ? (
                  <Text style={[styles.diff, diff < 0 && styles.diffDown]}>
                    {t('difference')}: {formatPrice(Math.abs(diff))}{' '}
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
  heading: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: theme.colors.eerieBlack,
    marginTop: theme.spacing.xs,
  },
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
    color: theme.colors.white,
  },
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  cardTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.xs,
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
