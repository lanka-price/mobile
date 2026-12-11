import React, { PropsWithChildren } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { SafeAreaView, Edge, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme/theme';
import LanguageSelector from './LanguageSelector';
import { useI18n } from '../i18n/I18nContext';

interface ScreenProps extends PropsWithChildren {
  /** Wrap children in a ScrollView. Default true. */
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Which safe-area edges to pad. Defaults to top, left, right. */
  edges?: Edge[];
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Render standard app top bar with brand & language toggle. Default true. */
  showTopBar?: boolean;
}

export default function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  edges = ['top', 'left', 'right'],
  contentContainerStyle,
  showTopBar = true,
}: ScreenProps) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {showTopBar && (
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.brandBadge}>
              <Text style={styles.brandBadgeText}>LP</Text>
            </View>
            <View>
              <Text style={styles.brandName}>{t('appName')}</Text>
              <Text style={styles.brandTagline}>{t('tagline')}</Text>
            </View>
          </View>

          <LanguageSelector />
        </View>
      )}

      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.content,
            // Dynamic, device-real bottom clearance -- the tab bar sits
            // below this scroll area and is not part of this SafeAreaView
            // (edges excludes 'bottom' by default), so content must clear
            // both the tab bar's own height and the device's home
            // indicator/gesture-bar inset, not a guessed constant.
            { paddingBottom: insets.bottom + theme.spacing.xxl + 56 },
            contentContainerStyle,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={theme.colors.salmonPink}
                colors={[theme.colors.salmonPink]}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.flex, contentContainerStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function ScreenLoader() {
  return (
    <View style={styles.loader}>
      <ActivityIndicator color={theme.colors.salmonPink} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.white,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  brandBadge: {
    width: 32,
    height: 32,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.salmonPink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBadgeText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.white,
  },
  brandName: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.eerieBlack,
    lineHeight: 16,
  },
  brandTagline: {
    fontFamily: theme.fontFamily.regular,
    fontSize: 9,
    color: theme.colors.sonicSilver,
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl + 16,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
  },
});
