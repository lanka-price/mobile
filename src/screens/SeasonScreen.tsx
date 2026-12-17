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
import { FARMER_CROPS, formatQuotedPrice } from '../utils/format';
import type { Commodity } from '../types/db';
import type { RootStackParamList } from '../navigation/types';
import { useI18n } from '../i18n/I18nContext';
import CropBadge from '../components/icons/CropBadge';
import { localizeMarketName } from '../i18n/marketNames';

type Card = SeasonCompare & { name: string; unit: string | null };

export default function SeasonScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();
  const { markets, marketId, ready, select } = useMarket();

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
    <Screen refreshing={refreshing} onRefresh={() => load('refresh')}>
      <ScreenIntro icon="calendar-outline" title={t('seasonTitle')} description={t('seasonSubtitle')} />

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
            const baseline = card.lastYearAvg ?? card.previousAvg;
            const diff = card.recentAvg != null && baseline != null ? Math.round(card.recentAvg - baseline) : null;
            return (
              <Pressable
                key={card.commodityId}
                style={styles.card}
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
                  <Text style={styles.cardTitle}>
                    {localName}
                  </Text>
                </View>
                <View style={styles.periods}>
                  <View style={styles.period}>
                    <Text style={styles.meta}>{t('thisPeriod')}</Text>
                    <Text style={styles.cardLine}>{formatQuotedPrice(card.recentAvg, card.unit, 2)}</Text>
                    <Text style={styles.meta}>{card.windows.recent.start} – {card.windows.recent.end}</Text>
                  </View>
                  <View style={styles.period}>
                    <Text style={styles.meta}>{t('lastYear')}</Text>
                    <Text style={styles.cardLine}>{card.lastYearCount > 0 ? formatQuotedPrice(card.lastYearAvg, card.unit, 2) : t('noLastYear')}</Text>
                    <Text style={styles.meta}>{card.windows.lastYear.start} – {card.windows.lastYear.end}</Text>
                  </View>
                </View>
                {card.previousCount > 0 ? (
                  <Text style={styles.meta}>
                    {t('previous30')} · {formatQuotedPrice(card.previousAvg, card.unit, 2)} · {card.windows.previous.start} – {card.windows.previous.end}
                  </Text>
                ) : null}
                {diff != null ? (
                  <Text style={[styles.diff, diff < 0 && styles.diffDown]}>
                    {t('difference')}: {formatQuotedPrice(Math.abs(diff), card.unit)}{' '}
                    {diff > 0 ? t('upLabel') : diff < 0 ? t('downLabel') : t('sameLabel')}
                  </Text>
                ) : null}
                <Text style={styles.meta}>
                  {t('recordedDays')}: {card.recentCount}
                  {selectedMarket ? ` · ${localizeMarketName(selectedMarket.name, t)}` : ''}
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
  periods: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginVertical: theme.spacing.sm },
  period: { flexGrow: 1, flexBasis: '45%', backgroundColor: theme.colors.cultured, borderRadius: theme.radii.sm, padding: theme.spacing.sm },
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
