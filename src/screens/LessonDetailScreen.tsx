import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import EmptyState from '../components/EmptyState';
import { PriceListSkeleton } from '../components/Motion';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { fetchLessonDetail, markLessonRead, readOfflineLesson, saveLessonOffline, type LessonDetail } from '../data/lessons';
import { safeHttpUrl } from '../utils/links';
import { youtubeId } from '../ask/youtube';
import { VideoCard } from '../ask/VideoCard';
import type { RootStackParamList } from '../navigation/types';

const VOICE: Record<'si' | 'ta' | 'en', string> = { si: 'si-LK', ta: 'ta-LK', en: 'en-US' };

export default function LessonDetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'LessonDetail'>>();
  const { t, language } = useI18n();
  const [detail, setDetail] = useState<LessonDetail | null>(null);
  const [open, setOpen] = useState<Record<number, boolean>>({ 0: true });
  const [saved, setSaved] = useState(false);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const fresh = await fetchLessonDetail(route.params.id);
      setDetail(fresh);
      setOffline(false);
      setError(false);
      const cached = await readOfflineLesson(route.params.id);
      setSaved(Boolean(cached));
      await markLessonRead(route.params.id);
    } catch {
      const cached = await readOfflineLesson(route.params.id);
      if (cached) {
        setDetail(cached);
        setOffline(true);
        setSaved(true);
        setError(false);
      } else {
        setError(true);
      }
    } finally {
      setLoading(false);
    }
  }, [route.params.id]);

  useEffect(() => {
    load();
    return () => {
      Speech.stop();
    };
  }, [load]);

  const speak = (text: string) => {
    Speech.stop();
    Speech.speak(text, { language: VOICE[language] });
  };

  return (
    <Screen onRefresh={load} refreshing={loading && Boolean(detail)}>
      {loading && !detail ? (
        <PriceListSkeleton />
      ) : error || !detail ? (
        <EmptyState icon="cloud-offline-outline" title={t('loadFailed')} actionLabel={t('tryAgain')} onActionPress={load} />
      ) : (
        <>
          <Text style={styles.title}>{detail.title}</Text>
          {detail.grade ? (
            <Text style={styles.meta}>{t('learnGrade')} {detail.grade} · {t('learnChapter')} {detail.chapter}</Text>
          ) : (
            <Text style={styles.meta}>{t(detail.level === 'advanced' ? 'learnAdvanced' : 'learnBasic')}</Text>
          )}
          {offline ? <Text style={styles.offline}>{t('learnOffline')}</Text> : null}
          <Pressable
            style={styles.save}
            onPress={() => saveLessonOffline(detail).then(() => setSaved(true)).catch(() => {})}
            accessibilityRole="button"
          >
            <Ionicons name={saved ? 'checkmark-circle' : 'download-outline'} size={18} color={theme.colors.forest} />
            <Text style={styles.saveText}>{saved ? t('learnSaved') : t('learnSaveOffline')}</Text>
          </Pressable>
          {detail.chunks.map((chunk, index) => {
            const expanded = Boolean(open[index]);
            const source = safeHttpUrl(chunk.source_url);
            const video = youtubeId(chunk.source_url);
            return (
              <View key={`${chunk.source_url}-${index}`} style={styles.chunk}>
                <Pressable
                  onPress={() => setOpen((current) => ({ ...current, [index]: !expanded }))}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  style={styles.chunkHead}
                >
                  <Text style={styles.chunkTitle}>{t('learnSection')} {index + 1}</Text>
                  <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={theme.colors.forest} />
                </Pressable>
                {expanded ? (
                  <>
                    <Text style={styles.body}>{chunk.content}</Text>
                    <View style={styles.actions}>
                      <Pressable onPress={() => speak(chunk.content)} accessibilityRole="button" style={styles.action}>
                        <Ionicons name="volume-high-outline" size={18} color={theme.colors.forest} />
                        <Text style={styles.actionText}>{t('learnListen')}</Text>
                      </Pressable>
                      {source ? (
                        <Pressable onPress={() => Linking.openURL(source).catch(() => {})} accessibilityRole="link" style={styles.action}>
                          <Text style={styles.actionText}>{t('openSource')}</Text>
                        </Pressable>
                      ) : null}
                    </View>
                    {video ? <VideoCard video={{ url: chunk.source_url, title: detail.title }} t={t} /> : null}
                  </>
                ) : null}
              </View>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.lg, color: theme.colors.eerieBlack },
  meta: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, color: theme.colors.sonicSilver, marginTop: theme.spacing.xs, marginBottom: theme.spacing.md },
  offline: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, color: theme.colors.warning, marginBottom: theme.spacing.sm },
  save: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minHeight: 44, marginBottom: theme.spacing.md },
  saveText: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.sm, color: theme.colors.forest },
  chunk: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  chunkHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  chunkTitle: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.sm, color: theme.colors.forest },
  body: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack, marginTop: theme.spacing.sm },
  actions: { flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.sm },
  action: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, minHeight: 44 },
  actionText: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, color: theme.colors.forest },
});
