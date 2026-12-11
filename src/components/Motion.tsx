import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { theme } from '../theme/theme';

export function FadeIn({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          opacity.setValue(1);
          return;
        }
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          delay,
          useNativeDriver: true,
        }).start();
      })
      .catch(() => {
        opacity.setValue(1);
      });
    return () => {
      cancelled = true;
    };
  }, [delay, opacity]);

  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

export function SkeletonBlock({ height }: { height: number }) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return <Animated.View style={[styles.block, { height, opacity }]} />;
}

export function PriceListSkeleton() {
  return (
    <View>
      <SkeletonBlock height={86} />
      <SkeletonBlock height={86} />
      <SkeletonBlock height={86} />
      <SkeletonBlock height={86} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    width: '100%',
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    marginBottom: theme.spacing.sm,
  },
});
