import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { reasonSentence } from '../../forecast/story';
import type { Forecast } from '../../forecast/types';
import { useI18n } from '../../i18n/I18nContext';
import { theme } from '../../theme/theme';

const ADVICE_ICON = { sell: 'trending-down', wait: 'trending-up', none: 'remove' } as const;

/** What the forecast suggests, the facts behind it, and how often forecasts like it were right. */
export function ForecastWhy({ rows }: { rows: Forecast[] }) {
  const { t, language } = useI18n();
  const row = rows[0];
  const why = row?.explanation;
  if (!row || !why) return null;
  const fill = (key: string, values: Record<string, string | number>) =>
    Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, String(value)), t(key));

  return (
    <View style={styles.card}>
      <View style={styles.adviceRow}>
        <Ionicons name={ADVICE_ICON[why.advice]} size={22} color={theme.colors.forest} />
        <Text accessibilityRole="header" style={styles.advice}>{t(`forecastAdvice_${why.advice}`)}</Text>
      </View>
      {why.reasons.length ? <Text accessibilityRole="header" style={styles.heading}>{t('forecastWhyTitle')}</Text> : null}
      {why.reasons.map((reason) => (
        <View key={reason.code} style={styles.reason}>
          <View style={[styles.arrow, { backgroundColor: reason.effect > 0 ? theme.colors.positive : theme.colors.negative }]}>
            <Ionicons name={reason.effect > 0 ? 'arrow-up' : 'arrow-down'} size={18} color={theme.colors.paper} />
          </View>
          <View style={styles.reasonCopy}>
            <Text style={styles.reasonText}>{reasonSentence(reason, language)}</Text>
            <Text style={styles.effect}>{fill(reason.effect > 0 ? 'forecastPushUp' : 'forecastPushDown', { effect: Math.abs(reason.effect) })}</Text>
          </View>
        </View>
      ))}

      <Text accessibilityRole="header" style={styles.heading}>{t('forecastTrustTitle')}</Text>
      <Text style={styles.body}>{t('forecastCoverage')}</Text>
      {why.cases >= 30 ? <Text style={styles.body}>{fill('forecastRecord', { rose: Math.round(why.rose * 10), fell: Math.round(why.fell * 10) })}</Text> : null}
      {why.error != null ? <Text style={styles.body}>{fill('forecastError', { error: Math.round(why.error) })}</Text> : null}
      <Text style={styles.note}>{t('forecastCaution')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: theme.spacing.md, padding: theme.spacing.lg, gap: theme.spacing.sm, backgroundColor: theme.colors.paper, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.border },
  adviceRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  advice: { flex: 1, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, lineHeight: 26, color: theme.colors.forest },
  heading: { marginTop: theme.spacing.xs, fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.sm, lineHeight: 24, color: theme.colors.forest },
  body: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.onyx },
  reason: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md, paddingVertical: theme.spacing.sm, borderBottomWidth: 1, borderColor: theme.colors.border },
  arrow: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  reasonCopy: { flex: 1 },
  reasonText: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, lineHeight: 24, color: theme.colors.onyx },
  effect: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.sonicSilver },
  note: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.sonicSilver },
});
