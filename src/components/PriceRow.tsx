import React from 'react';
import { Pressable, StyleSheet, Text, View, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { formatPrice, formatQuotedPrice } from '../utils/format';
import { useI18n } from '../i18n/I18nContext';
import { getCropIconComponent } from './icons/CropIcons';

interface PriceRowProps {
  name: string;
  priceAvg?: number | null;
  priceLow?: number | null;
  priceHigh?: number | null;
  unit?: string | null;
  marketName?: string | null;
  /** Change vs previous day in Rs. Positive = up, negative = down. */
  trend?: number | null;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export default function PriceRow({
  name,
  priceAvg,
  priceLow,
  priceHigh,
  unit,
  marketName,
  trend,
  onPress,
  style,
}: PriceRowProps) {
  const { t } = useI18n();

  const translationKey = `crop_${name.replace(/\s+/g, '')}`;
  const localizedName = t(translationKey, name);

  const isUp = (trend ?? 0) > 0;
  const isDown = (trend ?? 0) < 0;
  // A higher wholesale price is an up move for the farmer selling the crop.
  const trendColor = isUp
    ? theme.colors.oceanGreen
    : isDown
      ? theme.colors.bittersweet
      : theme.colors.davysGray;
  const trendBg = isUp
    ? 'rgba(31, 122, 77, 0.14)'
    : isDown
      ? 'rgba(180, 35, 24, 0.12)'
      : theme.colors.cultured;
  const trendIcon = isUp ? 'caret-up' : isDown ? 'caret-down' : 'remove-outline';

  const { component: CropSvgIcon, bg: avatarBg } = getCropIconComponent(name);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`${localizedName}, ${formatQuotedPrice(priceAvg, unit)}${marketName ? `, ${marketName}` : ''}${
        trend == null ? '' : trend > 0 ? `, ${t('upLabel')}` : trend < 0 ? `, ${t('downLabel')}` : `, ${t('sameLabel')}`
      }`}
      style={({ pressed }) => [
        styles.rowCard,
        pressed && styles.pressed,
        style,
      ]}
    >
      {/* SVG Produce Vector Icon Avatar */}
      <View style={[styles.avatarBox, { backgroundColor: avatarBg }]}>
        <CropSvgIcon size={30} />
      </View>

      {/* Main Info Section */}
      <View style={styles.mainInfo}>
        <Text style={styles.cropTitle} numberOfLines={1}>
          {localizedName}
        </Text>

        <View style={styles.subDetailRow}>
          {localizedName !== name && (
            <Text style={styles.secondaryTitle} numberOfLines={1}>
              {name} ·{' '}
            </Text>
          )}
          <Text style={styles.marketText} numberOfLines={1}>
            {marketName ? t(marketName, marketName) : ''}
          </Text>
        </View>

        {priceLow != null && priceHigh != null && Math.round(priceLow) !== Math.round(priceHigh) ? (
          <Text style={styles.rangeText}>
            {formatPrice(priceLow)}–{formatPrice(priceHigh).replace(/^Rs\.\s*/, '')}
          </Text>
        ) : null}
      </View>

      <View style={styles.priceSection}>
        <Text style={styles.priceMain}>{formatQuotedPrice(priceAvg, unit)}</Text>
        {trend != null ? (
          <View style={[styles.trendBadge, { backgroundColor: trendBg }]}>
            <Ionicons name={trendIcon as 'caret-up'} size={12} color={trendColor} />
            <Text style={[styles.trendText, { color: trendColor }]}>
              {isUp || isDown ? `${formatPrice(Math.abs(trend))} ` : ''}
              {isUp ? t('upLabel') : isDown ? t('downLabel') : t('sameLabel')}
            </Text>
          </View>
        ) : null}
      </View>

      {onPress && (
        <View style={styles.chevronBox}>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.spanishGray} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rowCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radii.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm + 2,
    ...theme.shadows.card,
    minHeight: 78,
  },
  pressed: {
    opacity: 0.82,
    backgroundColor: theme.colors.cultured,
  },
  avatarBox: {
    width: 52,
    height: 52,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  mainInfo: {
    flex: 1,
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  cropTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    lineHeight: 26,
  },
  subDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  secondaryTitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  marketText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.davysGray,
    textTransform: 'uppercase',
  },
  rangeText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginTop: 3,
  },
  priceSection: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  priceMain: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    lineHeight: 26,
    color: theme.colors.leafGreen,
    textAlign: 'right',
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radii.sm,
    gap: 3,
    marginTop: 4,
  },
  trendText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xs,
  },
  chevronBox: {
    marginLeft: theme.spacing.xs,
    justifyContent: 'center',
  },
});
