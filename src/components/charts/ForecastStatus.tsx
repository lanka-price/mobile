import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Forecast } from '../../forecast/types';
import { useI18n } from '../../i18n/I18nContext';
import { formatFullDate } from '../../utils/format';
import { ForecastWhy } from './ForecastWhy';
import { theme } from '../../theme/theme';

export function ForecastStatus({ status, rows, onRetry }: {
  status: 'loading' | 'ready' | 'error' | 'unsupported';
  rows: Forecast[];
  onRetry?: () => void;
}) {
  const { t, language } = useI18n();
  const first = rows[0];
  const label = first
    ? t('chartForecastPublishedOn').replace('{date}', formatFullDate(first.forecastDate, language))
    : t(status === 'loading' ? 'chartForecastLoading' : status === 'error' ? 'chartForecastFailed'
      : status === 'unsupported' ? 'chartForecastKgOnly' : 'chartForecastEmpty');

  return (
    <>
    <View style={styles.row} accessibilityLiveRegion="polite">
      <Ionicons name={first ? 'trending-up-outline' : 'information-circle-outline'} color={theme.colors.forest} size={19} />
      <Text style={styles.copy}>{label}</Text>
      {status === 'error' && onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" style={styles.retry}>
          <Text style={styles.retryText}>{t('tryAgain')}</Text>
        </Pressable>
      ) : null}
    </View>
    <ForecastWhy rows={rows} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center', backgroundColor: theme.colors.cultured, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, borderRadius: theme.radii.md, marginTop: theme.spacing.sm },
  copy: { flex: 1, color: theme.colors.onyx, fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, lineHeight: 21 },
  retry: { minHeight: 44, justifyContent: 'center' },
  retryText: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, color: theme.colors.forest },
});
