import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { theme } from '../theme/theme';

let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled().then((on) => { reduceMotion = on; }).catch(() => undefined);
AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => { reduceMotion = on; });

/** Every short movement in the app. Jumps straight to the end when the phone asks for less motion. */
export function glide(value: Animated.Value, toValue: number, onEnd?: () => void, duration = 200) {
  Animated.timing(value, {
    toValue,
    duration: reduceMotion ? 0 : duration,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: true,
  }).start(({ finished }) => { if (finished) onEnd?.(); });
}

export function FadeIn({ children }: { children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => glide(opacity, 1), [opacity]);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

function Pulse({ children }: { children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

export function SkeletonBlock({ height }: { height: number }) {
  return <Pulse><View style={[styles.block, { height }]} /></Pulse>;
}

/** Same shape and height as a price row, so nothing jumps when the prices arrive. */
export function PriceListSkeleton() {
  return (
    <Pulse>
      {[0, 1, 2, 3, 4].map((row) => (
        <View key={row} style={styles.row}>
          <View style={styles.picture} />
          <View style={styles.words}>
            <View style={[styles.line, { width: '70%' }]} />
            <View style={[styles.line, { width: '45%' }]} />
          </View>
          <View style={[styles.line, { width: 84 }]} />
        </View>
      ))}
    </Pulse>
  );
}

const styles = StyleSheet.create({
  block: {
    width: '100%',
    borderRadius: theme.radii.lg,
    backgroundColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, minHeight: 77 },
  picture: { width: 48, height: 48, borderRadius: theme.radii.lg, backgroundColor: theme.colors.border },
  words: { flex: 1, gap: theme.spacing.sm },
  line: { height: 16, borderRadius: theme.radii.sm, backgroundColor: theme.colors.border },
});
