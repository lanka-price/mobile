import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  category: 'market' | 'weather' | 'crop';
  date: string;
  source: string;
  urgent?: boolean;
}

interface NewsCardProps {
  item: NewsItem;
  onPress?: () => void;
}

export default function NewsCard({ item, onPress }: NewsCardProps) {
  const { t } = useI18n();

  const getCategoryConfig = (category: NewsItem['category']) => {
    switch (category) {
      case 'weather':
        return { icon: 'partly-sunny-outline', color: theme.colors.sandyBrown, labelKey: 'categoryWeather' };
      case 'crop':
        return { icon: 'leaf-outline', color: theme.colors.oceanGreen, labelKey: 'categoryCrop' };
      case 'market':
      default:
        return { icon: 'trending-up-outline', color: theme.colors.salmonPink, labelKey: 'categoryMarket' };
    }
  };

  const config = getCategoryConfig(item.category);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, item.urgent && styles.urgentCard, pressed && styles.pressed]}
      accessibilityRole={onPress ? "link" : undefined}
    >
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: config.color + '20' }]}>
          <Ionicons name={config.icon as any} size={14} color={config.color} />
          <Text style={[styles.badgeText, { color: config.color }]}>
            {t(config.labelKey)}
          </Text>
        </View>

        <Text style={styles.dateText}>{item.date}</Text>
      </View>

      <Text style={styles.title}>
        {item.title}
      </Text>

      <Text style={styles.summary} numberOfLines={3}>
        {item.summary}
      </Text>

      <View style={styles.footer}>
        <Text style={styles.sourceText}>{item.source}</Text>
        {onPress ? (
          <View style={styles.readMoreContainer}>
            <Text style={styles.readMoreText}>{t('openSource')}</Text>
            <Ionicons name="open-outline" size={16} color={theme.colors.salmonPink} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.card,
  },
  urgentCard: {
    borderColor: theme.colors.bittersweet,
    borderWidth: 1.5,
  },
  pressed: {
    opacity: 0.85,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radii.sm,
  },
  badgeText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
  },
  dateText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  title: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.xs,
  },
  summary: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
    lineHeight: 24,
    marginBottom: theme.spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  sourceText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  readMoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  readMoreText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.salmonPink,
  },
});
