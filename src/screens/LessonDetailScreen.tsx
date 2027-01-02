import React, { type ComponentProps, type ComponentRef, useEffect, useRef, useState } from 'react';
import { Linking, Modal, Pressable, type ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { Image } from 'expo-image';
import * as Speech from 'expo-speech';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Screen from '../components/Screen';
import EmptyState from '../components/EmptyState';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { GUIDES, STAGES, type GuideCard, type Stage } from '../data/guides';
import { GUIDE_PICTURES } from '../data/guidePictures';
import { markLessonRead, VOICE } from '../data/lessons';
import type { RootStackParamList } from '../navigation/types';

const STAGE_ICONS: Record<Stage, ComponentProps<typeof MaterialCommunityIcons>['name']> = {
  prepare: 'shovel',
  plant: 'sprout',
  feed: 'sack',
  water: 'watering-can',
  care: 'content-cut',
  pest: 'bug',
  harvest: 'basket',
};

export default function LessonDetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'LessonDetail'>>();
  const { t, language } = useI18n();
  const insets = useSafeAreaInsets();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const guide = GUIDES.find(({ id }) => id === route.params.id);
  const stages = STAGES.filter((name) => guide?.cards.some((card) => card.stage === name));
  const [stage, setStage] = useState<Stage | undefined>(stages[0]);
  const [large, setLarge] = useState<GuideCard>();

  useEffect(() => {
    markLessonRead(route.params.id).catch(() => {});
    return () => { Speech.stop(); };
  }, [route.params.id]);

  if (!guide || !stage) return <Screen showTopBar={false}><EmptyState title={t('loadFailed')} /></Screen>;

  const open = (name: Stage) => {
    Speech.stop();
    setStage(name);
    scroller.current?.scrollTo({ y: 0, animated: false });
  };
  const speak = (card: GuideCard) => {
    Speech.stop();
    Speech.speak([card.title, ...(card.look ? [card.look] : []), ...card.points].map((words) => words[language]).join('. '), { language: VOICE[language] });
  };
  const next = stages[stages.indexOf(stage) + 1];

  return (
    <Screen edges={['left', 'right', 'bottom']} showTopBar={false} scrollRef={scroller}>
      {guide.cover ? <Image source={GUIDE_PICTURES[guide.cover]} style={styles.cover} contentFit="cover" accessible={false} /> : null}
      {stages.length > 1 ? (
        <View style={styles.stages}>
          {stages.map((name) => {
            const active = name === stage;
            return (
              <Pressable
                key={name}
                onPress={() => open(name)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [styles.stage, active && styles.stageActive, pressed && styles.pressed]}
              >
                <MaterialCommunityIcons name={STAGE_ICONS[name]} size={28} color={active ? theme.colors.paper : theme.colors.forest} />
                <Text style={[styles.stageText, active && styles.stageTextActive]}>{t(`guide_${name}`)}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {guide.cards.filter((card) => card.stage === stage).map((card) => (
        <View key={card.title.en} style={styles.card}>
          {card.pic ? (
            <Pressable onPress={() => setLarge(card)} accessibilityRole="imagebutton" accessibilityLabel={`${t('guidePictureOf').replace('{title}', card.title[language])}. ${t('guideZoom')}`}>
              <Image source={GUIDE_PICTURES[card.pic]} style={styles.picture} contentFit="cover" />
              <View style={styles.zoom}><Ionicons name="expand" size={18} color={theme.colors.paper} /></View>
            </Pressable>
          ) : null}
          <View style={styles.copy}>
            <Text style={styles.title} accessibilityRole="header">{card.title[language]}</Text>
            {card.look ? (
              <View style={styles.look}>
                <View style={styles.lookHead}>
                  <Ionicons name="eye" size={20} color={theme.colors.eerieBlack} />
                  <Text style={styles.label}>{t('guideLook')}</Text>
                </View>
                <Text style={styles.text}>{card.look[language]}</Text>
              </View>
            ) : null}
            {card.look ? <Text style={[styles.label, styles.doLabel]}>{t('guideDo')}</Text> : null}
            {card.points.map((point) => (
              <View key={point.en} style={styles.point}>
                <Ionicons name="checkmark-circle" size={22} color={theme.colors.primary} style={styles.tick} />
                <Text style={[styles.text, styles.pointText]}>{point[language]}</Text>
              </View>
            ))}
            <Pressable onPress={() => speak(card)} accessibilityRole="button" style={({ pressed }) => [styles.listen, pressed && styles.pressed]}>
              <Ionicons name="volume-high" size={22} color={theme.colors.forest} />
              <Text style={styles.listenText}>{t('learnListen')}</Text>
            </Pressable>
          </View>
        </View>
      ))}

      {next ? (
        <Pressable onPress={() => open(next)} accessibilityRole="button" style={({ pressed }) => [styles.next, pressed && styles.pressed]}>
          <MaterialCommunityIcons name={STAGE_ICONS[next]} size={24} color={theme.colors.paper} />
          <Text style={styles.nextText}>{t('guideNext').replace('{stage}', t(`guide_${next}`))}</Text>
          <Ionicons name="arrow-forward" size={22} color={theme.colors.paper} />
        </Pressable>
      ) : null}

      <Text style={styles.sourceTitle}>{t('guideSources')}</Text>
      {guide.sources.map((source) => (
        <Pressable key={source.url} onPress={() => Linking.openURL(source.url).catch(() => {})} accessibilityRole="link" style={styles.source}>
          <Text style={styles.sourceText}>{source.name[language]}</Text>
        </Pressable>
      ))}
      <Text style={styles.note}>{t('guideSourcesNote')}</Text>
      {guide.credits.map((credit) => (
        <Text key={credit.url} style={styles.note} onPress={() => Linking.openURL(credit.url).catch(() => {})}>{credit.text}</Text>
      ))}

      <Modal visible={Boolean(large)} transparent animationType="fade" onRequestClose={() => setLarge(undefined)}>
        <Pressable style={[styles.viewer, { paddingTop: insets.top, paddingBottom: insets.bottom }]} onPress={() => setLarge(undefined)} accessibilityRole="button" accessibilityLabel={t('close')}>
          <View style={styles.viewerClose}><Ionicons name="close" size={30} color={theme.colors.paper} /></View>
          {large?.pic ? <Image source={GUIDE_PICTURES[large.pic]} style={styles.viewerImage} contentFit="contain" /> : null}
          <Text style={styles.viewerText}>{large?.look?.[language] ?? large?.title[language]}</Text>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  cover: { height: 200, marginHorizontal: -theme.spacing.lg, marginTop: -theme.spacing.lg, marginBottom: theme.spacing.lg },
  stages: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  stage: {
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: 84,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.paper,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
  },
  stageActive: { backgroundColor: theme.colors.forest, borderColor: theme.colors.forest },
  stageText: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, lineHeight: 20, color: theme.colors.eerieBlack, textAlign: 'center' },
  stageTextActive: { color: theme.colors.paper },
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
  },
  picture: { width: '100%', aspectRatio: 1.5, backgroundColor: theme.colors.cultured },
  zoom: { position: 'absolute', right: theme.spacing.sm, bottom: theme.spacing.sm, backgroundColor: theme.colors.forestShade, borderRadius: theme.radii.sm, padding: theme.spacing.sm },
  copy: { padding: theme.spacing.lg, paddingBottom: theme.spacing.sm },
  title: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, lineHeight: 30, color: theme.colors.forest, marginBottom: theme.spacing.sm },
  look: { backgroundColor: theme.colors.turmeric, borderRadius: theme.radii.sm, padding: theme.spacing.md, marginBottom: theme.spacing.sm },
  lookHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  label: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack },
  doLabel: { marginTop: theme.spacing.xs },
  text: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.sm, lineHeight: 27, color: theme.colors.eerieBlack },
  point: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  tick: { marginTop: 2 },
  pointText: { flex: 1 },
  listen: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: theme.spacing.sm, minHeight: 48, marginTop: theme.spacing.xs },
  listenText: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.forest },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: 60,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.xl,
  },
  nextText: { flex: 1, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.paper },
  sourceTitle: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.onyx },
  source: { minHeight: 44, justifyContent: 'center' },
  sourceText: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.forest, textDecorationLine: 'underline' },
  note: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.sonicSilver, marginTop: theme.spacing.xs },
  viewer: { flex: 1, backgroundColor: '#000000EE', justifyContent: 'center' },
  viewerClose: { alignSelf: 'flex-end', padding: theme.spacing.lg },
  viewerImage: { flex: 1 },
  viewerText: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, lineHeight: 27, color: theme.colors.paper, padding: theme.spacing.lg, textAlign: 'center' },
});
