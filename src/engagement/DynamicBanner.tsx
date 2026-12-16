import React from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import type { HomeBannerConfig } from './types';

type Props = {
  banner: HomeBannerConfig;
  onDismiss?: () => void;
};

export default function DynamicBanner({ banner, onDismiss }: Props) {
  if (!banner.enabled || (!banner.title && !banner.body && !banner.imageUrl)) return null;

  const openCta = () => {
    if (banner.ctaUrl) Linking.openURL(banner.ctaUrl).catch(() => {});
  };

  return (
    <View style={styles.wrap} accessibilityRole="summary">
      {banner.imageUrl ? (
        <Image source={{ uri: banner.imageUrl }} style={styles.image} resizeMode="cover" />
      ) : null}
      <View style={styles.copy}>
        {banner.title ? <Text style={styles.title}>{banner.title}</Text> : null}
        {banner.body ? <Text style={styles.body}>{banner.body}</Text> : null}
        {banner.ctaLabel && banner.ctaUrl ? (
          <Pressable onPress={openCta} style={styles.cta} accessibilityRole="link">
            <Text style={styles.ctaText}>{banner.ctaLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      {banner.dismissible !== false && onDismiss ? (
        <Pressable onPress={onDismiss} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel="Dismiss">
          <Ionicons name="close" size={18} color={theme.colors.sonicSilver} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 120,
    backgroundColor: theme.colors.paper,
  },
  copy: {
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  title: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.forest,
  },
  body: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    lineHeight: 22,
  },
  cta: {
    alignSelf: 'flex-start',
    marginTop: theme.spacing.xs,
    backgroundColor: theme.colors.forest,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  ctaText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.paper,
  },
  close: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 12,
    padding: 4,
  },
});
