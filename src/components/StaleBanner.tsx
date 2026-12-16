import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { formatFullDate } from '../utils/format';

export default function StaleBanner({ date, compact = false }: { date: string; compact?: boolean }) {
  const { t, language } = useI18n();
  const label = compact ? t('newerPriceReportPending') : t('pricesAreOld').replace('{date}', formatFullDate(date, language));
  return (
    <View style={styles.banner} accessibilityRole="text">
      <Ionicons name="time-outline" size={18} color={theme.colors.warning} />
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  text: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.eerieBlack,
  },
});
