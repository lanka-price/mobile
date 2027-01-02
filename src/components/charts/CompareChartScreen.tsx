import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import type { RootStackParamList } from '../../navigation/types';
import { theme } from '../../theme/theme';
import { useI18n } from '../../i18n/I18nContext';
import { localizeMarketName } from '../../i18n/marketNames';
import { fetchCommodities, fetchHistory, fetchMarketsForCommodity } from '../../data/prices';
import type { Commodity, Market } from '../../types/db';
import { formatFullDate, formatPrice, isStalePrice } from '../../utils/format';
import DropdownSelect from '../DropdownSelect';
import EmptyState from '../EmptyState';
import Screen from '../Screen';
import Segments from '../Segments';
import PriceAreaChart, { SERIES_COLORS, type ChartSeries } from './PriceAreaChart';
import { groupChartSeries } from './alignSeries';
import { priceOn } from './chartGeometry';

type CompareMode = 'crops' | 'markets';

const WINDOWS = [
  { days: 30, key: 'window30' },
  { days: 90, key: 'window90' },
  { days: 365, key: 'year1' },
] as const;

/** Lowest and highest price on the newest day, when at least two lines have one. */
function spread(entries: ChartSeries[]) {
  const newest = entries.flatMap((entry) => entry.items.map((item) => item.date ?? '')).sort().at(-1);
  const now = entries.flatMap((entry) => {
    const value = newest ? priceOn(entry.items, newest)?.value : undefined;
    return value == null ? [] : [{ label: entry.label, value }];
  }).sort((a, b) => b.value - a.value);
  return newest && now.length > 1 ? { best: now[0], worst: now[now.length - 1], date: newest } : undefined;
}

export default function CompareChartScreen({ route }: NativeStackScreenProps<RootStackParamList, 'CompareChart'>) {
  const { marketId, marketName, quotes } = route.params;
  const { t, language } = useI18n();
  const [mode, setMode] = useState<CompareMode>('markets');
  const [windowDays, setWindowDays] = useState<30 | 90 | 365>(30);
  const [cropIds, setCropIds] = useState(() => quotes.slice(0, 2).map(({ commodity }) => commodity.id));
  const [marketCropId, setMarketCropId] = useState<number | undefined>(quotes[0]?.commodity.id);
  const [marketIds, setMarketIds] = useState<number[]>([]);
  const [commodities, setCommodities] = useState<Commodity[]>([]);
  const [cropMarkets, setCropMarkets] = useState<Market[]>([]);
  const [series, setSeries] = useState<ChartSeries[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    fetchCommodities()
      .then((rows) => { if (current) setCommodities(rows.filter((row) => row.category?.trim() !== 'Fish')); })
      .catch(() => {});
    return () => { current = false; };
  }, []);

  useEffect(() => {
    if (marketCropId == null) return;
    let current = true;
    fetchMarketsForCommodity(marketCropId)
      .then((rows) => {
        if (!current) return;
        setCropMarkets(rows);
        setMarketIds((previous) => {
          const keep = previous.filter((id) => rows.some((market) => market.id === id));
          if (keep.length) return keep;
          return [...rows].sort((a, b) => Number(b.id === marketId) - Number(a.id === marketId)).slice(0, 3).map((row) => row.id);
        });
        if (!rows.length) setLoading(false);
      })
      .catch(() => {
        if (!current) return;
        setError(true);
        setLoading(false);
      });
    return () => { current = false; };
  }, [marketCropId, marketId, retry]);

  const cropOptions = useMemo(() => {
    const board = quotes.map((quote) => quote.commodity);
    const rest = commodities.filter((row) => !board.some((item) => item.id === row.id));
    return [...board, ...rest].map((commodity) => ({
      value: String(commodity.id),
      label: t(`crop_${commodity.name.replace(/\s+/g, '')}`, commodity.name),
      searchText: commodity.name,
    }));
  }, [quotes, commodities, t]);
  const marketOptions = useMemo(() => cropMarkets.map((market) => ({
    value: String(market.id),
    label: localizeMarketName(market.name, t),
    searchText: market.name,
  })), [cropMarkets, t]);

  const byCrop = mode === 'crops';
  const options = byCrop ? cropOptions : marketOptions;
  const chosen = byCrop ? cropIds : marketIds;
  const setChosen = byCrop ? setCropIds : setMarketIds;
  const nameOf = (id: number) => options.find((option) => option.value === String(id))?.label ?? '';
  const pairs = (byCrop ? cropIds.map((id) => [id, marketId]) : marketIds.map((id) => [marketCropId, id]))
    .filter((pair): pair is [number, number] => pair[0] != null && pair[1] != null);
  const request = JSON.stringify(pairs);

  useEffect(() => {
    const wanted = JSON.parse(request) as [number, number][];
    if (!wanted.length) {
      setSeries([]);
      return;
    }
    let current = true;
    setLoading(true);
    // The old chart stays until every new line is here.
    Promise.allSettled(wanted.map(([crop, market]) => fetchHistory(crop, market, windowDays))).then((results) => {
      if (!current) return;
      setSeries(results.flatMap((result, index) => {
        if (result.status !== 'fulfilled' || !result.value.length) return [];
        return [{
          id: wanted[index].join(':'),
          label: '',
          color: SERIES_COLORS[index % SERIES_COLORS.length],
          unit: result.value.at(-1)?.unit,
          items: result.value.map((row) => ({ value: row.price_avg, date: row.date })),
        }];
      }));
      setError(results.some((result) => result.status === 'rejected'));
      setLoading(false);
    });
    return () => { current = false; };
  }, [request, windowDays, retry]);

  const lineId = (id: number) => (byCrop ? `${id}:${marketId}` : `${marketCropId}:${id}`);
  const named = chosen.flatMap((id) => {
    const line = series.find((entry) => entry.id === lineId(id));
    return line ? [{ ...line, label: nameOf(id) }] : [];
  });
  const gap = byCrop ? undefined : spread(named);
  const addable = options.filter((option) => !chosen.includes(Number(option.value)));

  return (
    <Screen edges={['left', 'right', 'bottom']} showTopBar={false}>
      <Segments
        value={mode}
        onChange={setMode}
        options={[
          { value: 'markets', label: t('compareMarkets') },
          { value: 'crops', label: t('compareCrops') },
        ]}
      />
      {byCrop ? (marketName ? <Text style={styles.place}>{localizeMarketName(marketName, t)}</Text> : null) : (
        <DropdownSelect
          label={t('cropLabel')}
          value={marketCropId != null ? String(marketCropId) : null}
          options={cropOptions}
          searchable
          onChange={(value) => {
            if (Number(value) === marketCropId) return;
            setCropMarkets([]);
            setMarketIds([]);
            setMarketCropId(Number(value));
          }}
        />
      )}

      <View style={styles.chips}>
        {chosen.map((id, index) => (
          <Pressable
            key={id}
            disabled={chosen.length < 2}
            onPress={() => setChosen(chosen.filter((item) => item !== id))}
            accessibilityRole="button"
            accessibilityLabel={`${nameOf(id)}. ${t('compareRemove')}`}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
          >
            <View style={[styles.dot, { backgroundColor: SERIES_COLORS[index % SERIES_COLORS.length] }]} />
            <Text style={styles.chipText}>{nameOf(id)}</Text>
            {chosen.length > 1 ? <Ionicons name="close" size={18} color={theme.colors.sonicSilver} /> : null}
          </Pressable>
        ))}
      </View>
      {chosen.length < SERIES_COLORS.length && addable.length ? (
        <DropdownSelect
          value={null}
          options={addable}
          searchable
          placeholder={t(byCrop ? 'compareAddCrop' : 'compareAddMarket')}
          onChange={(value) => setChosen([...chosen, Number(value)])}
        />
      ) : null}

      <Segments value={windowDays} onChange={setWindowDays} options={WINDOWS.map((item) => ({ value: item.days, label: t(item.key) }))} />

      {gap && gap.best.value > gap.worst.value ? (
        <View style={styles.answer}>
          <Text style={styles.answerMain}>{t('compareBest').replace('{place}', gap.best.label)}</Text>
          <Text style={styles.answerMore}>
            {t('compareGap').replace('{amount}', formatPrice(gap.best.value - gap.worst.value)).replace('{place}', gap.worst.label)}
          </Text>
          {isStalePrice(gap.date) ? <Text style={styles.answerMore}>{t('recordedOn').replace('{date}', formatFullDate(gap.date, language))}</Text> : null}
        </View>
      ) : null}

      {error ? (
        <EmptyState icon="cloud-offline-outline" title={t('loadFailed')} actionLabel={t('tryAgain')} onActionPress={() => { setError(false); setRetry((value) => value + 1); }} />
      ) : null}
      {named.length ? (
        <View style={loading && styles.updating}>
          {groupChartSeries(named).map(([unit, entries]) => (
            <View key={entries[0].id} style={styles.card}>
              {entries.length > 1
                ? <PriceAreaChart series={entries} unit={unit} height={260} yearView={windowDays === 365} />
                : <><Text style={styles.place}>{entries[0].label}</Text><PriceAreaChart items={entries[0].items} color={entries[0].color} unit={unit} height={260} yearView={windowDays === 365} /></>}
            </View>
          ))}
        </View>
      ) : loading ? <ActivityIndicator color={theme.colors.forest} size="large" style={styles.wait} />
        : error ? null : <Text style={styles.none}>{t('noHistory')}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  place: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack, marginBottom: theme.spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 48,
    maxWidth: '100%',
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
  },
  dot: { width: 14, height: 14, borderRadius: 7 },
  chipText: { flexShrink: 1, fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack },
  answer: { backgroundColor: theme.colors.turmeric, borderRadius: theme.radii.md, padding: theme.spacing.lg, marginBottom: theme.spacing.md },
  answerMain: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, lineHeight: 30, color: theme.colors.eerieBlack },
  answerMore: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack },
  updating: { opacity: 0.5 },
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  wait: { marginTop: theme.spacing.xxl },
  none: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.sonicSilver, textAlign: 'center', marginTop: theme.spacing.xl },
});
