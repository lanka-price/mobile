import React, { type ComponentProps, useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import ScreenIntro from '../components/ScreenIntro';
import SectionHeader from '../components/SectionHeader';
import CropBadge, { resolveBadgeSlug } from '../components/icons/CropBadge';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { FIELD_CASES, type FieldCase } from '../data/fieldCases';
import { CROP_GUIDES, guideName, TOPIC_GUIDES, type Guide } from '../data/guides';
import { GUIDE_PICTURES } from '../data/guidePictures';
import { readLessonProgress } from '../data/lessons';
import type { RootStackParamList } from '../navigation/types';

function CaseMark({ item, size }: { item: FieldCase; size: number }) {
  if (item.pic) return <Image source={GUIDE_PICTURES[item.pic]} style={{ width: size, height: size, borderRadius: theme.radii.sm }} contentFit="cover" />;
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
  const [progress, setProgress] = useState<Record<string, true>>({});

  useFocusEffect(useCallback(() => {
    readLessonProgress().then(setProgress).catch(() => {});
  }, []));

  const next = FIELD_CASES.find(({ id }) => !progress[id]) ?? FIELD_CASES[0];
  const openCase = (id: string) => navigation.navigate('FieldCase', { id });
  const openGuide = (guide: Guide) => navigation.navigate('LessonDetail', { id: guide.id, title: guideName(guide, language) });

  return (
    <Screen>
      <ScreenIntro title={t('learnTitle')} description={t('learnIntro')} />

      <Pressable onPress={() => openCase(next.id)} accessibilityRole="button" style={({ pressed }) => [styles.hero, pressed && styles.pressed]}>
        {next.pic ? <Image source={GUIDE_PICTURES[next.pic]} style={styles.heroPicture} contentFit="cover" /> : <CaseMark item={next} size={72} />}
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
          <CaseMark item={item} size={60} />
          <Text style={styles.rowTitle}>{item.title[language]}</Text>
          {progress[item.id]
            ? <Ionicons name="checkmark-circle" size={22} color={theme.colors.primary} accessibilityLabel={t('learnSeen')} />
            : <Ionicons name="chevron-forward" size={20} color={theme.colors.sonicSilver} />}
        </Pressable>
      ))}
      </View>

      <SectionHeader title={t('learnCrops')} />
      <View style={styles.grid}>
        {CROP_GUIDES.map((guide) => (
          <Pressable key={guide.id} onPress={() => openGuide(guide)} accessibilityRole="button" style={({ pressed }) => [styles.crop, pressed && styles.pressed]}>
            {guide.cover
              ? <Image source={GUIDE_PICTURES[guide.cover]} style={styles.cropPicture} contentFit="cover" />
              : <View style={[styles.cropPicture, styles.cropMark]}><CropMark crop={guide.id} /></View>}
            <Text style={styles.cropName}>{guideName(guide, language)}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader title={t('learnReading')} />
      <View style={styles.list}>
        {TOPIC_GUIDES.map((guide) => (
          <Pressable key={guide.id} onPress={() => openGuide(guide)} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            {guide.cover
              ? <Image source={GUIDE_PICTURES[guide.cover]} style={styles.topicPicture} contentFit="cover" />
              : <View style={[styles.topicPicture, styles.cropMark]}><MaterialCommunityIcons name="sprout" size={34} color={theme.colors.badgeGreen} /></View>}
            <Text style={styles.rowTitle}>{guideName(guide, language)}</Text>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.sonicSilver} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  mark: { alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.md, backgroundColor: theme.colors.cultured },
  hero: { overflow: 'hidden', backgroundColor: theme.colors.forest, borderRadius: theme.radii.lg, padding: theme.spacing.xl, marginBottom: theme.spacing.lg },
  heroPicture: { height: 190, marginHorizontal: -theme.spacing.xl, marginTop: -theme.spacing.xl },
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
    flexGrow: 1,
    flexBasis: '45%',
    maxWidth: '49%',
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  cropPicture: { width: '100%', height: 112, backgroundColor: theme.colors.cultured },
  cropMark: { alignItems: 'center', justifyContent: 'center' },
  cropName: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack, padding: theme.spacing.md },
  topicPicture: { width: 76, height: 60, borderRadius: theme.radii.sm, backgroundColor: theme.colors.cultured },
});
