import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';
import { useI18n } from '../../i18n/I18nContext';
import { formatFullDate, formatQuotedPrice } from '../../utils/format';
import CropBadge from '../icons/CropBadge';
import PriceAreaChart, { type GuideLevels } from './PriceAreaChart';
import ForecastEstimateCards from './ForecastEstimateCards';
import { forecastGuideLevels } from './alignSeries';
import { getForecastForSeries } from '../../forecast/ForecastProvider';
import { supabase } from '../../utils/supabase';
import { localizeMarketName } from '../../i18n/marketNames';

export default function LandscapeChartScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'LandscapeChart'>) {
  const { commodityId, commodityName, marketId, marketName, unit, items, lastRange } = route.params;
  const { t, language } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const localizedName = t(`crop_${commodityName.replace(/\s+/g, '')}`, commodityName);
  const latest = items[items.length - 1];
  const [forecastGuides, setForecastGuides] = useState<GuideLevels | null>(null);
  const guides = forecastGuides ?? lastRange;

  useEffect(() => {
    let cancelled = false;
    getForecastForSeries(supabase as never, {
      commodityId, marketId, product: commodityName, market: marketName ?? '',
    })
      .then((rows) => {
        if (!cancelled) setForecastGuides(forecastGuideLevels(rows));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [commodityId, marketId, commodityName, marketName]);

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top + theme.spacing.sm,
          paddingBottom: insets.bottom + theme.spacing.md,
          paddingLeft: insets.left + theme.spacing.lg,
          paddingRight: insets.right + theme.spacing.lg,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel={t('close', 'Close')}
        >
          <Ionicons name="chevron-back" size={22} color={theme.colors.forest} />
        </Pressable>
        <View style={styles.titleBlock}>
          <View style={styles.titleRow}>
            <CropBadge name={commodityName} size={36} />
            <View style={styles.titleCopy}>
              <Text style={styles.title} numberOfLines={1}>
                {localizedName}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {[
                  marketName ? localizeMarketName(marketName, t) : null,
                  t('recordedPricesOnly', 'Recorded prices'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {latest ? (
          <Text style={styles.latestLine}>
            {t('lastPriceLabel', 'Last price')}: {latest.date ? formatFullDate(latest.date, language) : ''}
            {', '}
            {formatQuotedPrice(latest.value, unit)}
          </Text>
        ) : null}

        <View style={styles.chartCard}>
          <PriceAreaChart
            items={items}
            guides={landscape ? forecastGuides : null}
            height={landscape ? Math.max(155, height - insets.top - insets.bottom - 167) : 240}
            color={theme.colors.forest}
            unit={unit}
            compact
          />
        </View>

        {landscape && guides ? (
          <ForecastEstimateCards guides={guides} fromForecast={Boolean(forecastGuides)} unit={unit} />
        ) : null}

        {!landscape || !guides ? <Text style={styles.footnote}>{t('notAForecast')}</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  body: { flex: 1 },
  bodyContent: { paddingBottom: theme.spacing.sm },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cultured,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  titleCopy: {
    flex: 1,
  },
  title: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    lineHeight: 32,
    color: theme.colors.forest,
  },
  subtitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 22,
    color: theme.colors.sonicSilver,
  },
  latestLine: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.sm,
    textAlign: 'right',
  },
  chartCard: {
    flexGrow: 1,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.paper,
    padding: theme.spacing.md,
  },
  footnote: {
    marginTop: theme.spacing.md,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    lineHeight: 20,
    color: theme.colors.sonicSilver,
  },
});
