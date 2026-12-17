import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';
import { useI18n } from '../../i18n/I18nContext';
import { formatFullDate, formatQuotedPrice } from '../../utils/format';
import CropBadge from '../icons/CropBadge';
import PriceAreaChart from './PriceAreaChart';
import { ForecastStatus } from './ForecastStatus';
import { useSeriesForecast } from '../../forecast/useSeriesForecast';
import { localizeMarketName } from '../../i18n/marketNames';

export default function LandscapeChartScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'LandscapeChart'>) {
  const { commodityId, commodityName, marketId, marketName, unit, items, yearView } = route.params;
  const { t, language } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const localizedName = t(`crop_${commodityName.replace(/\s+/g, '')}`, commodityName);
  const latest = items[items.length - 1];
  const forecast = useSeriesForecast(commodityId, marketId, unit, latest?.date);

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
              <Text style={styles.title} numberOfLines={2}>
                {localizedName}
              </Text>
              <Text style={styles.subtitle} numberOfLines={2}>
                {[
                  marketName ? localizeMarketName(marketName, t) : null,
                  t('wholesaleShort'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <View style={styles.chartCard}>
          <PriceAreaChart
            items={items}
            forecasts={forecast.rows}
            height={landscape ? Math.max(112, Math.min(260, height - insets.top - insets.bottom - (forecast.rows.length ? 252 : 236))) : 248}
            color={theme.colors.forest}
            unit={unit}
            showCoverage
            yearView={yearView}
            compact
          />
        </View>

        <ForecastStatus status={forecast.status} rows={forecast.rows} onRetry={forecast.retry} />
        {forecast.rows.length > 0 ? (
          <View style={styles.forecastList}>
            <Text accessibilityRole="header" style={styles.forecastHeading}>{t('chartPublishedForecast')}</Text>
            {forecast.rows.map((point) => (
              <View key={point.forecastId ?? point.targetDate} style={styles.forecastRow}>
                <Text style={styles.forecastDate}>{formatFullDate(point.targetDate!, language)}</Text>
                <Text style={styles.forecastPrice}>{formatQuotedPrice(point.predictedPrice, unit)}</Text>
              </View>
            ))}
          </View>
        ) : null}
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
  chartCard: {
    flexGrow: 1,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.paper,
    padding: theme.spacing.md,
  },
  forecastList: { marginTop: theme.spacing.lg, backgroundColor: theme.colors.paper, borderRadius: theme.radii.md, padding: theme.spacing.md },
  forecastHeading: { fontFamily: theme.fontFamily.bold, color: theme.colors.forest, fontSize: theme.fontSize.sm },
  forecastRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm, minHeight: 44, borderBottomWidth: 1, borderColor: theme.colors.border },
  forecastDate: { flex: 1, color: theme.colors.onyx, fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs },
  forecastPrice: { color: theme.colors.forest, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.xs },
});
