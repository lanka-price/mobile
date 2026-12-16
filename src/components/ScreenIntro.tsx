import React, { type ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';

type Props = {
  title: string;
  description?: string;
  icon: ComponentProps<typeof Ionicons>['name'];
};

export default function ScreenIntro({ title, description, icon }: Props) {
  return (
    <View style={styles.panel}>
      <View style={styles.icon}>
        <Ionicons name={icon} color={theme.colors.forest} size={24} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row', gap: theme.spacing.md, alignItems: 'flex-start', backgroundColor: theme.colors.cultured, borderRadius: theme.radii.lg, padding: theme.spacing.lg, marginBottom: theme.spacing.lg },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.md, backgroundColor: theme.colors.paper },
  copy: { flex: 1 },
  title: { color: theme.colors.forest, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.lg, lineHeight: 32 },
  description: { color: theme.colors.onyx, fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.xs, lineHeight: 23, marginTop: 3 },
});
