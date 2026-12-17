import React from 'react';
import { Pressable, StyleSheet, Text, View, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { formatPrice, formatQuotedPrice } from '../utils/format';
import { useI18n } from '../i18n/I18nContext';
import { localizeMarketName } from '../i18n/marketNames';
import CropBadge from './icons/CropBadge';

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
  onPress,
  style,
}: PriceRowProps) {
  const { t } = useI18n();

  const translationKey = `crop_${name.replace(/\s+/g, '')}`;
  const localizedName = t(translationKey, name);

  const isUp = (trend ?? 0) > 0;
  const isDown = (trend ?? 0) < 0;
  const trendColor = isUp
    ? theme.colors.oceanGreen
    : isDown
      ? theme.colors.bittersweet
      : theme.colors.davysGray;
  const trendIcon = isUp ? 'caret-up' : isDown ? 'caret-down' : 'remove-outline';
  const unitLabel = shortUnit(unit);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`${localizedName}, ${formatQuotedPrice(priceAvg, unit)}${marketName ? `, ${marketName}` : ''}${
        trend == null ? '' : trend > 0 ? `, ${t('upLabel')}` : trend < 0 ? `, ${t('downLabel')}` : `, ${t('sameLabel')}`
      }`}
      style={({ pressed }) => [styles.rowCard, theme.shadows.card, pressed && styles.pressed, style]}
    >
      <CropBadge name={name} size={48} />

      <View style={styles.mainInfo}>
        <Text style={styles.cropTitle} numberOfLines={1}>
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
      </View>

      <View style={styles.priceSection}>
        <Text style={styles.priceMain} numberOfLines={1}>
          {formatPrice(priceAvg)}
        </Text>
        <View style={styles.priceMeta}>
          {unitLabel ? <Text style={styles.unitText} numberOfLines={1}>/{unitLabel}</Text> : null}
          {trend != null ? (
            <View style={[styles.trendPill, { backgroundColor: `${trendColor}1A` }]}>
              <Ionicons name={trendIcon as 'caret-up'} size={10} color={trendColor} />
              <Text style={[styles.trendText, { color: trendColor }]}>
                {isUp ? t('upLabel') : isDown ? t('downLabel') : t('sameLabel')}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {onPress ? (
        <Ionicons name="chevron-forward" size={18} color={theme.colors.spanishGray} style={styles.chevron} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rowCard: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm + 2,
    gap: theme.spacing.sm,
    minHeight: 72,
  },
  pressed: {
    opacity: 0.88,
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
    fontFamily: theme.fontFamily.bold,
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
    maxWidth: '42%',
  },
  priceMain: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    lineHeight: 26,
    color: theme.colors.forest,
    textAlign: 'right',
  },
  priceMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: 2,
  },
  unitText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
    borderRadius: theme.radii.sm,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  trendText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
  },
  chevron: {
    flexGrow: 0,
    flexShrink: 0,
  },
});
