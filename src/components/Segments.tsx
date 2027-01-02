import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/theme';
import { glide } from './Motion';

/** One row of equal buttons where exactly one is chosen: chart period, sort order. */
export default function Segments<T extends string | number>({ options, value, onChange }: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const [width, setWidth] = useState(0);
  const left = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const target = Math.max(0, options.findIndex((option) => option.value === value)) * width / options.length;

  useEffect(() => {
    if (!width) return;
    if (placed.current) glide(left, target);
    else left.setValue(target);
    placed.current = true;
  }, [left, target, width]);

  return (
    <View style={styles.track} onLayout={(event) => setWidth(event.nativeEvent.layout.width - 2)}>
      {width ? <Animated.View style={[styles.thumb, { width: width / options.length, transform: [{ translateX: left }] }]} /> : null}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [styles.item, pressed && !active && styles.pressed, active && !width && styles.active]}
          >
            <Text style={[styles.text, active && styles.activeText]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: theme.colors.paper,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
  },
  pressed: { backgroundColor: theme.colors.cultured },
  thumb: { position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: theme.colors.forest },
  active: { backgroundColor: theme.colors.forest },
  text: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    lineHeight: 22,
    color: theme.colors.onyx,
    textAlign: 'center',
  },
  activeText: { color: theme.colors.paper },
});
