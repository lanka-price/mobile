import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../../theme/theme';
import { formatPrice, formatQuotedPrice } from '../../utils/format';
import { useI18n } from '../../i18n/I18nContext';
import type { GuideLevels } from './PriceAreaChart';

type Props = {
  guides: GuideLevels;
  /** When true, values came from a model forecast; otherwise last published range. */
  fromForecast: boolean;
  targetLabel?: string;
  unit?: string | null;
};

/** Three min / average / max cards under the chart (landscape mockup). */
export default function ForecastEstimateCards({ guides, fromForecast, targetLabel, unit }: Props) {
  const { t } = useI18n();
  const title = fromForecast
    ? targetLabel
      ? t('estimateForDate').replace('{date}', targetLabel)
      : t('estimateGuidesTitle')
    : t('lastRangeGuidesTitle');

  const cards = [
    { key: 'min', label: t('guideMin'), value: guides.min, emphasize: false },
    { key: 'avg', label: t('guideAvg'), value: guides.avg, emphasize: true },
    { key: 'max', label: t('guideMax'), value: guides.max, emphasize: false },
  ] as const;

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.row}>
        {cards.map((card) => (
          <View key={card.key} style={[styles.card, card.emphasize && styles.cardEmphasize]}>
            <Text style={styles.cardLabel}>{card.label}</Text>
            <Text style={[styles.cardValue, card.emphasize && styles.cardValueEmphasize]}>
              {unit ? formatQuotedPrice(card.value, unit) : formatPrice(card.value)}
            </Text>
          </View>
        ))}
      </View>
      <Text style={styles.note}>
        {fromForecast ? t('estimateDisclaimer') : t('lastRangeDisclaimer')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: theme.spacing.md,
  },
  title: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.forest,
    marginBottom: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  card: {
    flex: 1,
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
    minHeight: 72,
    justifyContent: 'center',
  },
  cardEmphasize: {
    backgroundColor: theme.colors.cultured,
    borderColor: theme.colors.badgeGreen,
  },
  cardLabel: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginBottom: 4,
  },
  cardValue: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
  },
  cardValueEmphasize: {
    color: theme.colors.forest,
  },
  note: {
    marginTop: theme.spacing.sm,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    lineHeight: 18,
    color: theme.colors.sonicSilver,
  },
});
