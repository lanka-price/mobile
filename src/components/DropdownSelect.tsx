import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { glide } from './Motion';

export type DropdownOption = {
  value: string;
  label: string;
  sublabel?: string;
  /** Extra text matched by search (e.g. English market name while label is Sinhala). */
  searchText?: string;
};

type Props = {
  label?: string;
  value: string | null;
  options: DropdownOption[];
  /** Override the closed-trigger label (e.g. short language code). */
  triggerLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  compact?: boolean;
  landscape?: boolean;
  onChange: (value: string) => void;
  accessibilityLabel?: string;
};

/** Single-select control matching the landscape chart mockups (button + sheet). */
export default function DropdownSelect({
  label,
  value,
  options,
  triggerLabel,
  placeholder,
  searchPlaceholder,
  searchable = false,
  compact = false,
  landscape = false,
  onChange,
  accessibilityLabel,
}: Props) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { height } = useWindowDimensions();
  const shown = useRef(new Animated.Value(0)).current;

  /** The sheet slides away first; the screen behind it changes after that, so neither one stutters. */
  const close = (then?: () => void) => glide(shown, 0, () => {
    setOpen(false);
    setQuery('');
    then?.();
  }, 160);

  const selected = options.find((option) => option.value === value) ?? null;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((option) => {
      const haystack = [option.label, option.sublabel, option.searchText]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [options, query]);

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, compact && styles.triggerCompact, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label ?? selected?.label ?? placeholder}
        accessibilityState={{ expanded: open }}
      >
        <Text style={[styles.triggerText, compact && styles.triggerTextCompact, !selected && styles.placeholder]} numberOfLines={1}>
          {triggerLabel ?? selected?.label ?? placeholder ?? t('selectOption', 'Select')}
        </Text>
        <Ionicons name="chevron-down" size={compact ? 18 : 24} color={theme.colors.forest} />
      </Pressable>

      <Modal
        visible={open}
        animationType="none"
        onShow={() => glide(shown, 1, undefined, 240)}
        transparent
        supportedOrientations={landscape ? ['landscape-left', 'landscape-right'] : ['portrait']}
        onRequestClose={() => close()}
      >
        <Animated.View style={[styles.backdrop, { opacity: shown }]}>
          <Pressable style={styles.fill} onPress={() => close()} accessibilityRole="button" accessibilityLabel={t('close', 'Close')} />
        </Animated.View>
        <Animated.View
          style={[styles.sheet, {
            paddingBottom: insets.bottom + theme.spacing.md,
            transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [height * 0.7, 0] }) }],
          }]}
        >
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{label ?? placeholder ?? t('selectOption', 'Select')}</Text>
            <Pressable
              onPress={() => close()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={t('close', 'Close')}
            >
              <Ionicons name="close" size={22} color={theme.colors.eerieBlack} />
            </Pressable>
          </View>
          {searchable ? (
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={20} color={theme.colors.sonicSilver} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={searchPlaceholder ?? t('searchPlaceholder')}
                placeholderTextColor={theme.colors.spanishGray}
                style={styles.searchInput}
              />
            </View>
          ) : null}
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.value}
            keyboardShouldPersistTaps="handled"
            style={styles.list}
            renderItem={({ item }) => {
              const active = item.value === value;
              return (
                <Pressable
                  onPress={() => close(() => onChange(item.value))}
                  style={({ pressed }) => [styles.option, (active || pressed) && styles.optionActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={styles.optionCopy}>
                    <Text style={[styles.optionLabel, active && styles.optionLabelActive]} numberOfLines={1}>
                      {item.label}
                    </Text>
                    {item.sublabel ? (
                      <Text style={styles.optionSub} numberOfLines={1}>
                        {item.sublabel}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.empty}>{t('noPricesFound', 'Nothing found')}</Text>
            }
          />
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing.md,
  },
  wrapCompact: {
    marginBottom: 0,
  },
  fieldLabel: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginBottom: theme.spacing.xs,
  },
  trigger: {
    minHeight: 54,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.paper,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  triggerCompact: {
    minHeight: 40,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radii.sm,
  },
  pressed: {
    opacity: 0.9,
    backgroundColor: theme.colors.cultured,
  },
  triggerText: {
    flex: 1,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
  },
  /** The compact button is only as wide as its text; a flexible width would shrink to nothing on a phone. */
  triggerTextCompact: {
    flex: 0,
    flexShrink: 1,
    flexBasis: 'auto',
    fontSize: theme.fontSize.xs,
  },
  placeholder: {
    color: theme.colors.spanishGray,
    fontFamily: theme.fontFamily.medium,
  },
  fill: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(41, 42, 35, 0.35)',
  },
  sheet: {
    backgroundColor: theme.colors.white,
    borderTopLeftRadius: theme.radii.lg,
    borderTopRightRadius: theme.radii.lg,
    maxHeight: '70%',
    paddingTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  sheetTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.forest,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.paper,
    paddingHorizontal: theme.spacing.md,
    minHeight: 48,
    marginBottom: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    padding: 0,
  },
  list: {
    flexGrow: 0,
  },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    marginHorizontal: -theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  optionActive: {
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    borderBottomColor: 'transparent',
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.paper,
  },
  radioActive: {
    borderColor: theme.colors.forest,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.forest,
  },
  optionCopy: {
    flex: 1,
  },
  optionLabel: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
  },
  optionLabelActive: {
    color: theme.colors.forest,
    fontFamily: theme.fontFamily.bold,
  },
  optionSub: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginTop: 2,
  },
  empty: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
    paddingVertical: theme.spacing.lg,
    textAlign: 'center',
  },
});
