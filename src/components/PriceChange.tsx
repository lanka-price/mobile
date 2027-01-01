import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { formatPrice } from '../utils/format';

/** How much a price moved, in rupees. The arrow carries the direction for people who cannot tell red from green. */
export default function PriceChange({ value, large = false }: { value: number; large?: boolean }) {
  const { t } = useI18n();
  const rupees = Math.round(value);
  const textStyle = [styles.text, large && styles.large];
  if (rupees === 0) return <Text style={[textStyle, { color: theme.colors.sonicSilver }]}>{t('sameLabel')}</Text>;
  const color = rupees > 0 ? theme.colors.positive : theme.colors.negative;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${formatPrice(Math.abs(rupees))} ${t(rupees > 0 ? 'upLabel' : 'downLabel')}`}>
      <MaterialCommunityIcons name={rupees > 0 ? 'arrow-up-bold' : 'arrow-down-bold'} size={large ? 22 : 17} color={color} />
      <Text style={[textStyle, { color }]}>{formatPrice(Math.abs(rupees))}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  text: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, lineHeight: 22 },
  large: { fontSize: theme.fontSize.md, lineHeight: 28 },
});
