import React from 'react';
import { Pressable, StyleSheet, Text, View, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';
import { formatPrice } from '../../utils/format';
import { useI18n } from '../../i18n/I18nContext';

interface PriceCardProps {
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

export default function PriceCard({
  name,
  priceAvg,
  priceLow,
  priceHigh,
  unit,
  marketName,
  trend,
  onPress,
  style,
}: PriceCardProps) {
  const { t } = useI18n();

  // Normalize key name e.g. "Beans" -> "crop_Beans", "Big Onion" -> "crop_BigOnion"
  const translationKey = `crop_${name.replace(/\s+/g, '')}`;
  const localizedName = t(translationKey, name);

  const isUp = (trend ?? 0) > 0;
  const isDown = (trend ?? 0) < 0;
  const trendColor = isUp
    ? theme.colors.bittersweet
    : isDown
      ? theme.colors.oceanGreen
      : theme.colors.spanishGray;
  const trendIcon = isUp ? 'trending-up' : isDown ? 'trending-down' : 'remove';

  const body = (
    <View style={[styles.card, style]}>
      <View style={styles.cardTop}>
        <View style={styles.nameContainer}>
          <Text style={styles.name} numberOfLines={1}>
            {localizedName}
          </Text>
          {localizedName !== name && (
            <Text style={styles.originalName} numberOfLines={1}>
              {name}
            </Text>
          )}
        </View>

        {trend != null ? (
          <View style={[styles.trendWrap, { backgroundColor: trendColor + '15' }]}>
            <Ionicons name={trendIcon} size={theme.fontSize.xs} color={trendColor} />
            <Text style={[styles.trend, { color: trendColor }]}>
              Rs. {Math.abs(trend).toFixed(0)}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.price}>{formatPrice(priceAvg)}</Text>

      <Text style={styles.range}>
        {priceLow != null && priceHigh != null
          ? `${formatPrice(priceLow)} – ${formatPrice(priceHigh)}`
          : unit ?? t('unitKg')}
      </Text>

      {marketName ? <Text style={styles.market}>{t(marketName, marketName)}</Text> : null}
    </View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${localizedName}, price ${formatPrice(priceAvg)}`}
      style={({ pressed }) => (pressed ? { opacity: 0.85 } : undefined)}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    ...theme.shadows.card,
    minHeight: 110,
    justifyContent: 'space-between',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  nameContainer: {
    flex: 1,
    marginRight: theme.spacing.xs,
  },
  name: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
  },
  originalName: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  trendWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: theme.radii.sm,
    gap: 2,
  },
  trend: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
  },
  price: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: theme.colors.salmonPink,
    marginTop: theme.spacing.xs,
  },
  range: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
    marginTop: 2,
  },
  market: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginTop: theme.spacing.xs,
    textTransform: 'uppercase',
  },
});
