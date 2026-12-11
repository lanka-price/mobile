import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../i18n/I18nContext';
import { Language } from '../i18n/translations';
import { theme } from '../theme/theme';

export default function LanguageSelector() {
  const { language, setLanguage } = useI18n();

  const options: { code: Language; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'si', label: 'සිංහල' },
    { code: 'ta', label: 'தமிழ்' },
  ];

  return (
    <View style={styles.container}>
      {options.map((opt) => {
        const isActive = language === opt.code;
        return (
          <Pressable
            key={opt.code}
            hitSlop={8}
            onPress={() => setLanguage(opt.code)}
            style={({ pressed }) => [styles.pill, isActive && styles.pillActive, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Switch language to ${opt.label}`}
          >
            <Text style={[styles.pillText, isActive && styles.pillTextActive]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.sm,
    padding: 2,
  },
  pill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 8,
    borderRadius: theme.radii.sm - 1,
    minWidth: 44,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: theme.colors.salmonPink,
  },
  pressed: {
    opacity: 0.85,
  },
  pillText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  pillTextActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.white,
  },
});
