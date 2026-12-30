import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../components/Screen';
import EmptyState from '../components/EmptyState';
import { PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { cropLabel, fetchLessons, markLessonRead, readLessonProgress, type LessonSummary } from '../data/lessons';
import type { RootStackParamList } from '../navigation/types';

export default function CropLessonsScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'CropLessons'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, language } = useI18n();
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [progress, setProgress] = useState<Record<string, true>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const label = cropLabel(route.params.crop, language);

  const load = useCallback(async (mode: 'load' | 'refresh') => {
    if (mode === 'refresh') setRefreshing(true);
    try {
      const [rows, seen] = await Promise.all([fetchLessons('crop', language, route.params.crop), readLessonProgress()]);
      setLessons(rows);
      setProgress(seen);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [language, route.params.crop]);

  useEffect(() => {
    load('load');
  }, [load]);

  return (
    <Screen refreshing={refreshing} onRefresh={() => load('refresh')}>
      <Text style={styles.heading}>{label.emoji} {label.name}</Text>
      {loading && lessons.length === 0 ? (
        <PriceListSkeleton />
      ) : error && lessons.length === 0 ? (
        <EmptyState icon="cloud-offline-outline" title={t('loadFailed')} actionLabel={t('tryAgain')} onActionPress={() => load('refresh')} />
      ) : lessons.length === 0 ? (
        <EmptyState icon="book-outline" title={t('learnEmpty')} />
      ) : (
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
            <View style={styles.row}>
              <View style={[styles.dot, progress[lesson.id] && styles.dotRead]} />
              <Text style={styles.level}>{t(lesson.level === 'advanced' ? 'learnAdvanced' : 'learnBasic')}</Text>
            </View>
            <Text style={styles.title}>{lesson.title}</Text>
            <Text style={styles.summary} numberOfLines={3}>{lesson.summary}</Text>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.lg, color: theme.colors.eerieBlack, marginBottom: theme.spacing.lg },
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.xs },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.border },
  dotRead: { backgroundColor: theme.colors.leafGreen },
  level: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, color: theme.colors.sonicSilver },
  title: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, color: theme.colors.eerieBlack },
  summary: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.sm, color: theme.colors.onyx, marginTop: theme.spacing.xs },
});
