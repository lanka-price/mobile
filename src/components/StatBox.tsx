import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/theme';

interface StatBoxProps {
  label: string;
  value: string;
  color?: string;
}

export default function StatBox({ label, value, color = theme.colors.eerieBlack }: StatBoxProps) {
  return (
    <View style={styles.box}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
  },
  label: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    textTransform: 'uppercase',
  },
  value: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
});
