import React, { PropsWithChildren, type ComponentRef, type Ref } from 'react';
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
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { theme } from '../theme/theme';
import LanguageSelector from './LanguageSelector';
import { LeafMark } from './icons/LeafMark';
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
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
}

export default function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  edges = ['top', 'left', 'right'],
  contentContainerStyle,
  showTopBar = true,
  scrollRef,
}: ScreenProps) {
  const { t } = useI18n();

  return (
    <SafeAreaView style={[styles.safe, showTopBar && styles.safeTop]} edges={edges}>
      {showTopBar && (
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <LeafMark size={30} />
            <View style={styles.brandCopy}>
              <Text style={styles.brandName} numberOfLines={1}>{t('appName')}</Text>
              <Text style={styles.brandTagline} numberOfLines={2}>{t('tagline')}</Text>
            </View>
            <LanguageSelector />
          </View>
        </View>
      )}

      {scroll ? (
        <ScrollView
          ref={scrollRef}
          style={styles.page}
          contentContainerStyle={[
            styles.content,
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
        <View style={[styles.content, styles.page, contentContainerStyle]}>{children}</View>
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
  /** The header colour continues behind the phone's status bar. */
  safeTop: {
    backgroundColor: theme.colors.forest,
  },
  page: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  topBar: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.forest,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  brandCopy: {
    flex: 1,
    minWidth: 0,
  },
  brandName: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    lineHeight: 26,
    color: theme.colors.paper,
  },
  brandTagline: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    lineHeight: 22,
    color: theme.colors.cultured,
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
