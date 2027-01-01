import React, { type ComponentProps, useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import EmptyState from '../components/EmptyState';
import ScreenIntro from '../components/ScreenIntro';
import SectionHeader from '../components/SectionHeader';
import CropBadge, { resolveBadgeSlug } from '../components/icons/CropBadge';
import { PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { FIELD_CASES, type FieldCase } from '../data/fieldCases';
import { cropLabel, fetchLessons, lessonName, readLessonProgress, sortReading, type LessonSummary } from '../data/lessons';
import type { RootStackParamList } from '../navigation/types';

function CaseMark({ item, size }: { item: FieldCase; size: number }) {
  if (item.crop) return <CropBadge name={item.crop} size={size} />;
  return (
    <View style={[styles.mark, { width: size, height: size }]}>
      <MaterialCommunityIcons name={item.prices ? 'cash-multiple' : 'shield-check'} size={size * 0.6} color={theme.colors.forest} />
    </View>
  );
}

/** Lesson crops that have no market badge. */
const LESSON_ICONS: Record<string, ComponentProps<typeof MaterialCommunityIcons>['name']> = {
  mushroom: 'mushroom',
  livestock: 'cow',
  cinnamon: 'tree',
  rubber: 'tree',
  pepper: 'seed',
  cardamom: 'seed',
  tea: 'leaf',
};

function CropMark({ crop }: { crop: string }) {
  const name = crop.replace(/_/g, ' ');
  if (!LESSON_ICONS[crop] && resolveBadgeSlug(name) !== 'other-products') return <CropBadge name={name} size={48} />;
  return <MaterialCommunityIcons name={LESSON_ICONS[crop] ?? 'sprout'} size={48} color={theme.colors.badgeGreen} />;
}

export default function LearnScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, language } = useI18n();
  const [crops, setCrops] = useState<LessonSummary[]>([]);
  const [reading, setReading] = useState<LessonSummary[]>([]);
  const [progress, setProgress] = useState<Record<string, true>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const [cropRows, topicRows] = await Promise.all([fetchLessons('crop', language), fetchLessons('topic', language)]);
      setCrops(cropRows);
      setReading(sortReading(topicRows));
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [language]);

  useEffect(() => {
    setCrops([]);
    setReading([]);
    setLoading(true);
    load();
  }, [load]);

  useFocusEffect(useCallback(() => {
    readLessonProgress().then(setProgress).catch(() => {});
  }, []));

  const refresh = () => {
    setRefreshing(true);
    load();
  };
  const next = FIELD_CASES.find(({ id }) => !progress[id]) ?? FIELD_CASES[0];
  const openCase = (id: string) => navigation.navigate('FieldCase', { id });
  const openLesson = (lesson: LessonSummary) => navigation.navigate('LessonDetail', { id: lesson.id, title: lessonName(lesson, language) });

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <ScreenIntro title={t('learnTitle')} description={t('learnIntro')} />

      <Pressable onPress={() => openCase(next.id)} accessibilityRole="button" style={({ pressed }) => [styles.hero, pressed && styles.pressed]}>
        <CaseMark item={next} size={72} />
        <Text style={styles.heroTitle}>{next.title[language]}</Text>
        <Text style={styles.heroScene}>{next.scene[language]}</Text>
        <View style={styles.heroButton}>
          <Text style={styles.heroButtonText}>{t('learnOpen')}</Text>
          <Ionicons name="arrow-forward" size={20} color={theme.colors.forest} />
        </View>
      </Pressable>

      <SectionHeader title={t('learnCases')} />
      <View style={styles.list}>
      {FIELD_CASES.filter((item) => item !== next).map((item) => (
        <Pressable key={item.id} onPress={() => openCase(item.id)} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <CaseMark item={item} size={48} />
          <Text style={styles.rowTitle}>{item.title[language]}</Text>
          {progress[item.id]
            ? <Ionicons name="checkmark-circle" size={22} color={theme.colors.primary} accessibilityLabel={t('learnSeen')} />
            : <Ionicons name="chevron-forward" size={20} color={theme.colors.sonicSilver} />}
        </Pressable>
      ))}
      </View>

      {loading ? (
        <PriceListSkeleton />
      ) : error && crops.length + reading.length === 0 ? (
        <EmptyState icon="cloud-offline-outline" title={t('loadFailed')} message={t('pullToRetry')} actionLabel={t('tryAgain')} onActionPress={refresh} />
      ) : null}

      {crops.length > 0 ? (
        <>
          <SectionHeader title={t('learnCrops')} />
          <View style={styles.grid}>
            {crops.map((lesson) => (
                <Pressable key={lesson.id} onPress={() => openLesson(lesson)} accessibilityRole="button" style={({ pressed }) => [styles.crop, pressed && styles.pressed]}>
                  <CropMark crop={lesson.crop ?? ''} />
                  <Text style={styles.cropName}>{cropLabel(lesson.crop ?? '', language).name}</Text>
                </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {reading.length > 0 ? (
        <>
          <SectionHeader title={t('learnReading')} />
          {reading.map((lesson) => (
            <Pressable key={lesson.id} onPress={() => openLesson(lesson)} accessibilityRole="button" style={({ pressed }) => [styles.read, pressed && styles.pressed]}>
              <Text style={styles.readTitle}>{lessonName(lesson, language)}</Text>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.sonicSilver} />
            </Pressable>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  mark: { alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.md, backgroundColor: theme.colors.cultured },
  hero: { backgroundColor: theme.colors.forest, borderRadius: theme.radii.lg, padding: theme.spacing.xl, marginBottom: theme.spacing.lg },
  heroTitle: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.lg, lineHeight: 36, color: theme.colors.paper, marginTop: theme.spacing.lg },
  heroScene: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.sm, lineHeight: 28, color: theme.colors.cultured, marginTop: theme.spacing.sm },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    minHeight: 56,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.paper,
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.xl,
  },
  heroButtonText: { flexShrink: 1, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.forest },
  list: { marginHorizontal: -theme.spacing.lg, borderTopWidth: 1, borderTopColor: theme.colors.border },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: 72,
    backgroundColor: theme.colors.paper,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  rowTitle: { flex: 1, fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  crop: {
    width: '31%',
    minHeight: 104,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.sm,
  },
  cropName: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.eerieBlack, textAlign: 'center' },
  read: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingVertical: theme.spacing.sm,
  },
  readTitle: { flex: 1, fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack },
});
