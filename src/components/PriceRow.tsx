import React from 'react';
import { Pressable, StyleSheet, Text, View, StyleProp, ViewStyle, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { formatFullDate, formatPrice, formatQuotedPrice } from '../utils/format';
import { useI18n } from '../i18n/I18nContext';
import { localizeMarketName } from '../i18n/marketNames';
import CropBadge from './icons/CropBadge';
import PriceChange from './PriceChange';

interface PriceRowProps {
  name: string;
  priceAvg?: number | null;
  priceLow?: number | null;
  priceHigh?: number | null;
  unit?: string | null;
  marketName?: string | null;
  /** Change vs previous day in Rs. Positive = up, negative = down. */
  trend?: number | null;
  /** Show market under the crop name (Home). Prices screen already shows market above the list. */
  showMarket?: boolean;
  /** Shown when this price is older than the newest one in the list. */
  date?: string | null;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** "Rs./kg" / "Rs/kg" -> "kg"; anything else is shown trimmed. */
function shortUnit(unit?: string | null): string {
  if (!unit) return '';
  const cleaned = unit.replace(/^Rs\.?\s*\/?/i, '').trim();
  return cleaned || unit;
}

export default function PriceRow({
  name,
  priceAvg,
  unit,
  marketName,
  trend,
  showMarket = false,
  date,
  onPress,
  style,
}: PriceRowProps) {
  const { t, language } = useI18n();
  // On very narrow phones the crop name needs the arrow's space.
  const { width } = useWindowDimensions();

  const translationKey = `crop_${name.replace(/\s+/g, '')}`;
  const localizedName = t(translationKey, name);

  const unitLabel = shortUnit(unit);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      android_ripple={{ color: theme.colors.cultured }}
      accessibilityRole="button"
      accessibilityLabel={`${localizedName}, ${formatQuotedPrice(priceAvg, unit)}${marketName ? `, ${marketName}` : ''}${date ? `, ${formatFullDate(date, language)}` : ''}${
        !trend ? '' : `, ${formatPrice(Math.abs(trend))} ${t(trend > 0 ? 'upLabel' : 'downLabel')}`
      }`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, style]}
    >
      <CropBadge name={name} size={48} />

      <View style={styles.mainInfo}>
        <Text style={styles.cropTitle} numberOfLines={3}>
          {localizedName}
        </Text>
        {showMarket && marketName ? (
          <Text style={styles.marketText} numberOfLines={1}>
            {localizeMarketName(marketName, t)}
          </Text>
        ) : localizedName !== name ? (
          <Text style={styles.secondaryTitle} numberOfLines={1}>
            {name}
          </Text>
        ) : null}
        {date ? <Text style={styles.secondaryTitle}>{formatFullDate(date, language)}</Text> : null}
      </View>

      <View style={styles.priceSection}>
        <Text style={styles.priceMain} numberOfLines={1}>
          {formatPrice(priceAvg)}
          {unitLabel ? <Text style={styles.unitText}>/{unitLabel}</Text> : null}
        </Text>
        {trend != null ? <PriceChange value={trend} /> : null}
      </View>

      {onPress && width >= 360 ? (
        <Ionicons name="chevron-forward" size={18} color={theme.colors.spanishGray} style={styles.chevron} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Edge to edge with a thin line between crops, like the printed market sheet.
  row: {
    backgroundColor: theme.colors.paper,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: 72,
  },
  pressed: {
    backgroundColor: theme.colors.cultured,
  },
  mainInfo: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 72,
    justifyContent: 'center',
  },
  cropTitle: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    lineHeight: 26,
  },
  secondaryTitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginTop: 2,
  },
  marketText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.davysGray,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  priceSection: {
    flexGrow: 0,
    flexShrink: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
    maxWidth: '55%',
  },
  priceMain: {
    fontFamily: theme.fontFamily.bold,
    fontSize: 20,
    lineHeight: 28,
    color: theme.colors.eerieBlack,
    textAlign: 'right',
  },
  unitText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  chevron: {
    flexGrow: 0,
    flexShrink: 0,
  },
});
