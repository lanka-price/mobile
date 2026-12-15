import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { LeafMark } from './icons/LeafMark';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { useMarket } from '../data/MarketContext';

const MIN_VISIBLE_MS = 1600;
const MAX_WAIT_MS = 3200;

type Props = {
  onFinish: () => void;
};

/**
 * Branded start screen: holds after the native splash until fonts/markets are ready,
 * then fades into the main app. Motions: leaf breathe, copy rise, exit fade.
 */
export default function BootSplash({ onFinish }: Props) {
  const { t } = useI18n();
  const { ready } = useMarket();
  const startedAt = useRef(Date.now());
  const finished = useRef(false);

  const opacity = useRef(new Animated.Value(1)).current;
  const leafScale = useRef(new Animated.Value(0.72)).current;
  const leafGlow = useRef(new Animated.Value(0.35)).current;
  const copyY = useRef(new Animated.Value(18)).current;
  const copyOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(leafScale, {
        toValue: 1,
        friction: 7,
        tension: 48,
        useNativeDriver: true,
      }),
      Animated.timing(copyOpacity, {
        toValue: 1,
        duration: 520,
        delay: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(copyY, {
        toValue: 0,
        duration: 520,
        delay: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(leafGlow, {
          toValue: 0.85,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(leafGlow, {
          toValue: 0.35,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    breathe.start();
    return () => breathe.stop();
  }, [copyOpacity, copyY, leafGlow, leafScale]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tryFinish = () => {
      if (finished.current) return;
      const elapsed = Date.now() - startedAt.current;
      const waitMore = Math.max(0, MIN_VISIBLE_MS - elapsed);
      timer = setTimeout(() => {
        if (finished.current) return;
        finished.current = true;
        Animated.timing(opacity, {
          toValue: 0,
          duration: 380,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }).start(({ finished: ok }) => {
          if (ok) onFinish();
        });
      }, waitMore);
    };

    if (ready) {
      tryFinish();
    } else {
      timer = setTimeout(tryFinish, MAX_WAIT_MS);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [onFinish, opacity, ready]);

  return (
    <Animated.View style={[styles.root, { opacity }]} pointerEvents="auto">
      <StatusBar style="dark" />
      <LinearGradient
        colors={['#EDF2DA', '#F7F6F0', '#FFFFFF']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.halo} />
      <View style={styles.center}>
        <View style={styles.markWrap}>
          <Animated.View style={[styles.glow, { opacity: leafGlow, transform: [{ scale: leafScale }] }]} />
          <Animated.View style={{ transform: [{ scale: leafScale }] }}>
            <LeafMark size={72} />
          </Animated.View>
        </View>
        <Animated.View style={{ opacity: copyOpacity, transform: [{ translateY: copyY }] }}>
          <Text style={styles.brand}>{t('appName')}</Text>
          <Text style={styles.tagline}>{t('tagline')}</Text>
        </Animated.View>
      </View>
      <Text style={styles.footer}>{t('splashHint', 'Official wholesale prices')}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.white,
  },
  halo: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(31, 122, 77, 0.08)',
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  markWrap: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xl,
  },
  glow: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(31, 122, 77, 0.18)',
  },
  brand: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xxl,
    color: theme.colors.forest,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  tagline: {
    marginTop: theme.spacing.sm,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.onyx,
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
});
