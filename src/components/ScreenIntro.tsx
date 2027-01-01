import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/theme';

export default function ScreenIntro({ title, description }: { title: string; description?: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: theme.spacing.md },
  title: { color: theme.colors.eerieBlack, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.xl, lineHeight: 38 },
  description: { color: theme.colors.onyx, fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.sm, lineHeight: 26, marginTop: theme.spacing.xs },
});
