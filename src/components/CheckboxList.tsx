import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';

export type CheckboxOption = {
  value: string;
  label: string;
  searchText?: string;
};

type Props = {
  label?: string;
  options: CheckboxOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  searchable?: boolean;
  maxHeight?: number;
};

/** Multi-select checklist (not radio). Toggle any number of items. */
export default function CheckboxList({
  label,
  options,
  selected,
  onChange,
  searchable = true,
  maxHeight = 180,
}: Props) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((option) => {
      const haystack = `${option.label} ${option.searchText ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [options, query]);

  const toggle = (value: string) => {
    if (selectedSet.has(value)) onChange(selected.filter((item) => item !== value));
    else onChange([...selected, value]);
  };

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      {searchable && options.length > 6 ? (
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={theme.colors.sonicSilver} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('searchPlaceholder')}
            placeholderTextColor={theme.colors.spanishGray}
            style={styles.searchInput}
          />
        </View>
      ) : null}
      <ScrollView style={{ maxHeight }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
        {filtered.map((option) => {
          const checked = selectedSet.has(option.value);
          return (
            <Pressable
              key={option.value}
              onPress={() => toggle(option.value)}
              style={[styles.row, checked && styles.rowChecked]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
            >
              <View style={[styles.box, checked && styles.boxChecked]}>
                {checked ? <Ionicons name="checkmark" size={14} color={theme.colors.paper} /> : null}
              </View>
              <Text style={[styles.rowLabel, checked && styles.rowLabelChecked]} numberOfLines={1}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
        {filtered.length === 0 ? <Text style={styles.empty}>{t('noPricesFound')}</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing.sm,
  },
  label: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginBottom: theme.spacing.xs,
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
    minHeight: 44,
    marginBottom: theme.spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.eerieBlack,
    padding: 0,
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radii.sm,
  },
  rowChecked: {
    backgroundColor: theme.colors.cultured,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    borderColor: theme.colors.forest,
    backgroundColor: theme.colors.forest,
  },
  rowLabel: {
    flex: 1,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.eerieBlack,
  },
  rowLabelChecked: {
    color: theme.colors.forest,
    fontFamily: theme.fontFamily.bold,
  },
  empty: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
    textAlign: 'center',
    paddingVertical: theme.spacing.md,
  },
});
