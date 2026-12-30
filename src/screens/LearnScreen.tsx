import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import ScreenIntro from '../components/ScreenIntro';
import EmptyState from '../components/EmptyState';
import { PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { cropLabel, fetchLessons, markLessonRead, readLessonProgress, type LessonSummary } from '../data/lessons';
import type { RootStackParamList } from '../navigation/types';

export default function LearnScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, language } = useI18n();
  const [track, setTrack] = useState<'topic' | 'crop'>('topic');
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [progress, setProgress] = useState<Record<string, true>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async (mode: 'load' | 'refresh') => {
    if (mode === 'refresh') setRefreshing(true);
    try {
      const [rows, seen] = await Promise.all([fetchLessons(track, language), readLessonProgress()]);
      setLessons(rows);
      setProgress(seen);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [language, track]);

  useEffect(() => {
    setLessons([]);
    setLoading(true);
    load('load');
  }, [load]);

  const crops = useMemo(() => {
    const seen = new Set<string>();
    return lessons.flatMap((lesson) => {
      if (!lesson.crop || seen.has(lesson.crop)) return [];
      seen.add(lesson.crop);
      return [lesson.crop];
    });
  }, [lessons]);

  return (
    <Screen refreshing={refreshing} onRefresh={() => load('refresh')}>
      <ScreenIntro icon="book-outline" title={t('learnTitle')} description={t('learnIntro')} />
      <View style={styles.pills}>
        {(['topic', 'crop'] as const).map((key) => {
          const active = track === key;
          return (
            <Pressable
              key={key}
              onPress={() => setTrack(key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{t(key === 'topic' ? 'learnFromStart' : 'learnByCrop')}</Text>
            </Pressable>
          );
        })}
      </View>
      {loading && lessons.length === 0 ? (
        <PriceListSkeleton />
      ) : error && lessons.length === 0 ? (
        <EmptyState icon="cloud-offline-outline" title={t('loadFailed')} message={t('pullToRetry')} actionLabel={t('tryAgain')} onActionPress={() => load('refresh')} />
      ) : track === 'topic' ? (
        lessons.map((lesson) => (
          <Pressable
            key={lesson.id}
            style={styles.card}
            onPress={() => {
              markLessonRead(lesson.id).then(setProgress).catch(() => {});
              navigation.navigate('LessonDetail', { id: lesson.id, title: lesson.title });
            }}
            accessibilityRole="button"
          >
            <View style={styles.dotRow}>
              <View style={[styles.dot, progress[lesson.id] && styles.dotRead]} />
              <Text style={styles.meta}>
                {t('learnGrade')} {lesson.grade} · {t('learnChapter')} {lesson.chapter}
              </Text>
            </View>
            <Text style={styles.title}>{lesson.title}</Text>
            <Text style={styles.summary} numberOfLines={3}>{lesson.summary}</Text>
          </Pressable>
        ))
      ) : crops.length === 0 ? (
        <EmptyState icon="leaf-outline" title={t('learnEmpty')} />
      ) : (
        <View style={styles.grid}>
          {crops.map((crop) => {
            const label = cropLabel(crop, language);
            const ids = lessons.filter((lesson) => lesson.crop === crop).map((lesson) => lesson.id);
            const read = ids.filter((id) => progress[id]).length;
            return (
              <Pressable
                key={crop}
                style={styles.crop}
                onPress={() => navigation.navigate('CropLessons', { crop })}
                accessibilityRole="button"
              >
                <Text style={styles.emoji}>{label.emoji}</Text>
                <Text style={styles.cropName}>{label.name}</Text>
                <Text style={styles.meta}>{read}/{ids.length}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  pill: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pillActive: { backgroundColor: theme.colors.salmonPink, borderColor: theme.colors.salmonPink },
  pillText: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, color: theme.colors.davysGray },
  pillTextActive: { fontFamily: theme.fontFamily.bold, color: theme.colors.white },
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  dotRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.xs },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.border },
  dotRead: { backgroundColor: theme.colors.leafGreen },
  meta: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, color: theme.colors.sonicSilver },
  title: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, color: theme.colors.eerieBlack },
  summary: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.sm, color: theme.colors.onyx, marginTop: theme.spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  crop: {
    width: '31%',
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.sm,
  },
  emoji: { fontSize: 28 },
  cropName: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, color: theme.colors.eerieBlack, textAlign: 'center' },
});
