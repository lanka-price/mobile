import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import type { RootStackParamList } from '../../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';
import { useI18n } from '../../i18n/I18nContext';
import PriceAreaChart, { dateAxisHeight } from './PriceAreaChart';
import { fetchHistory } from '../../data/prices';
import { useSeriesForecast } from '../../forecast/useSeriesForecast';
import { localizeMarketName } from '../../i18n/marketNames';

const WINDOWS = [
  { days: 30, label: 'days30' },
  { days: 90, label: 'days90' },
  { days: 365, label: 'year1' },
] as const;

/** One thin bar and the chart. The reasons and advice stay on the price page. */
export default function LandscapeChartScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'LandscapeChart'>) {
  const { commodityId, commodityName, marketId, marketName, unit } = route.params;
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const [view, setView] = useState({ days: route.params.windowDays, items: route.params.items });
  const [pending, setPending] = useState<number>();
  const [failed, setFailed] = useState(false);
  const [chartHeight, setChartHeight] = useState(0);
  const request = useRef(0);
  const forecast = useSeriesForecast(commodityId, marketId, unit, view.items);

  // The navigator asks the phone to turn. Tablets, split screens and browsers may refuse, so the page then turns itself.
  const upright = height > width;
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    if (!upright) return setRefused(false);
    const timer = setTimeout(() => setRefused(true), 500);
    return () => clearTimeout(timer);
  }, [upright]);
  const turned = upright && refused;
  const edge = turned
    ? { top: insets.right, right: insets.bottom, bottom: insets.left, left: insets.top }
    : insets;

  const choose = async (days: typeof view.days) => {
    const version = ++request.current;
    setFailed(false);
    setPending(days);
    try {
      const rows = await fetchHistory(commodityId, marketId, days);
      if (version === request.current && rows.length) setView({ days, items: rows.map((row) => ({ value: row.price_avg, date: row.date })) });
    } catch {
      if (version === request.current) setFailed(true);
    } finally {
      if (version === request.current) setPending(undefined);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      {upright && !turned ? null : (
        <View
          style={[
            turned ? { position: 'absolute', width: height, height: width, left: (width - height) / 2, top: (height - width) / 2, transform: [{ rotate: '90deg' }] } : styles.fill,
            { paddingTop: edge.top + 6, paddingBottom: edge.bottom + 4, paddingLeft: edge.left + 12, paddingRight: edge.right + 12 },
          ]}
        >
          <View style={styles.bar}>
            <Pressable onPress={() => navigation.goBack()} style={styles.close} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('close', 'Close')}>
              <Ionicons name="close" size={20} color={theme.colors.forest} />
            </Pressable>
            <Text accessibilityRole="header" style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {t(`crop_${commodityName.replace(/\s+/g, '')}`, commodityName)}
              {marketName ? <Text style={styles.market}>  {localizeMarketName(marketName, t)}</Text> : null}
            </Text>
            {pending ? <ActivityIndicator size="small" color={theme.colors.forest} /> : null}
            {failed ? <Text style={styles.market} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.2}>{t('loadFailed')}</Text> : null}
            {WINDOWS.map(({ days, label }) => {
              const active = (pending ?? view.days) === days;
              return (
                <Pressable key={days} onPress={() => choose(days)} hitSlop={{ top: 8, bottom: 8 }} accessibilityRole="button" accessibilityState={{ selected: active }} style={[styles.window, active && styles.windowActive]}>
                  <Text maxFontSizeMultiplier={1.2} style={[styles.windowText, active && styles.windowTextActive]}>{t(label)}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.fill} onLayout={(event) => setChartHeight(event.nativeEvent.layout.height)}>
            {chartHeight > 0 ? (
              <PriceAreaChart
                items={view.items}
                forecasts={forecast.rows}
                height={Math.max(100, Math.floor(chartHeight - dateAxisHeight(fontScale)))}
                unit={unit}
                yearView={view.days === 365}
                full
                turned={turned}
              />
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.paper },
  fill: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minHeight: 38, marginBottom: 4 },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.cultured },
  title: { flex: 1, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, lineHeight: 28, color: theme.colors.forest },
  market: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, color: theme.colors.sonicSilver },
  window: { minHeight: 32, justifyContent: 'center', paddingHorizontal: theme.spacing.md, borderRadius: 16, backgroundColor: theme.colors.cultured },
  windowActive: { backgroundColor: theme.colors.forest },
  windowText: { fontFamily: theme.fontFamily.medium, fontSize: 13, lineHeight: 20, color: theme.colors.forest },
  windowTextActive: { color: theme.colors.paper },
});
