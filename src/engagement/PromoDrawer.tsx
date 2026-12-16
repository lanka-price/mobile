import React from 'react';
import { Image, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme/theme';
import type { HomePopupConfig } from './types';

type Props = {
  popup: HomePopupConfig;
  visible: boolean;
  onClose: () => void;
};

/** Bottom sheet-style promo drawer driven by Remote Config. */
export default function PromoDrawer({ popup, visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  if (!popup.enabled) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close promo">
        <Pressable style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]} onPress={(e) => e.stopPropagation()}>
          {popup.imageUrl ? (
            <Image source={{ uri: popup.imageUrl }} style={styles.image} resizeMode="cover" />
          ) : null}
          <Text style={styles.title}>{popup.title}</Text>
          {popup.body ? <Text style={styles.body}>{popup.body}</Text> : null}
          <View style={styles.actions}>
            {popup.ctaLabel && popup.ctaUrl ? (
              <Pressable
                style={styles.primary}
                onPress={() => {
                  Linking.openURL(popup.ctaUrl).catch(() => {});
                  onClose();
                }}
              >
                <Text style={styles.primaryText}>{popup.ctaLabel}</Text>
              </Pressable>
            ) : null}
            <Pressable style={styles.secondary} onPress={onClose}>
              <Text style={styles.secondaryText}>Close</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(41, 42, 35, 0.45)',
  },
  sheet: {
    backgroundColor: theme.colors.paper,
    borderTopLeftRadius: theme.radii.lg,
    borderTopRightRadius: theme.radii.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.sm,
  },
  image: {
    width: '100%',
    height: 160,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.cultured,
  },
  title: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.forest,
  },
  body: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    lineHeight: 22,
  },
  actions: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  primary: {
    backgroundColor: theme.colors.forest,
    borderRadius: theme.radii.md,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.paper,
  },
  secondary: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
  },
});
