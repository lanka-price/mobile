import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { theme } from '../theme/theme';

type Market = { id: number; name: string };

export default function MarketSelector({
  markets,
  marketId,
  onSelect,
}: {
  markets: Market[];
  marketId: number | null;
  onSelect: (id: number) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {markets.map((market) => {
        const active = market.id === marketId;
        return (
          <Pressable
            key={market.id}
            onPress={() => onSelect(market.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={market.name}
            style={[styles.pill, active && styles.pillActive]}
          >
            <Text style={[styles.text, active && styles.textActive]}>{market.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  pill: {
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 44,
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: theme.colors.eerieBlack,
    borderColor: theme.colors.eerieBlack,
  },
  text: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  textActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.white,
  },
});
