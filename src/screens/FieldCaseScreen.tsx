import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as Speech from 'expo-speech';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import CropBadge from '../components/icons/CropBadge';
import { VideoCard } from '../ask/VideoCard';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { FIELD_CASES } from '../data/fieldCases';
import { GUIDE_PICTURES } from '../data/guidePictures';
import { markLessonRead, VOICE } from '../data/lessons';
import type { RootStackParamList } from '../navigation/types';

export default function FieldCaseScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'FieldCase'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, language } = useI18n();
  const item = FIELD_CASES.find(({ id }) => id === route.params.id) ?? FIELD_CASES[0];
  const [picks, setPicks] = useState<number[]>([]);
  const done = picks.length === item.steps.length;

  useEffect(() => {
    if (done) markLessonRead(item.id).catch(() => {});
  }, [done, item.id]);
  useEffect(() => () => { Speech.stop(); }, []);

  const listen = (text: string) => (
    <Pressable
      onPress={() => { Speech.stop(); Speech.speak(text, { language: VOICE[language] }); }}
      accessibilityRole="button"
      style={styles.listen}
    >
      <Ionicons name="volume-high" size={20} color={theme.colors.forest} />
      <Text style={styles.listenText}>{t('learnListen')}</Text>
    </Pressable>
  );

  return (
    <Screen edges={['left', 'right', 'bottom']} showTopBar={false}>
      {item.pic ? <Image source={GUIDE_PICTURES[item.pic]} style={styles.scenePicture} contentFit="cover" accessible={false} /> : null}
      <View style={styles.scene}>
        <View style={styles.sceneHead}>
          {item.crop ? <CropBadge name={item.crop} size={64} /> : <MaterialCommunityIcons name={item.prices ? 'cash-multiple' : 'shield-check'} size={52} color={theme.colors.forest} />}
          <Text style={styles.title} accessibilityRole="header">{item.title[language]}</Text>
        </View>
        <Text style={styles.sceneText}>{item.scene[language]}</Text>
        {listen(`${item.title[language]}. ${item.scene[language]}`)}
      </View>

      {item.steps.slice(0, picks.length + 1).map((step, index) => {
        const pick = picks[index];
        const answered = pick !== undefined;
        const agreed = answered && Boolean(step.options[pick].best);
        return (
          <View key={step.ask.en} style={styles.step}>
            <Text style={styles.ask} accessibilityRole="header">{step.ask[language]}</Text>
            {step.options.map((option, choice) => {
              const best = answered && Boolean(option.best);
              const chosen = pick === choice;
              return (
                <Pressable
                  key={option.text.en}
                  disabled={answered}
                  onPress={() => setPicks([...picks, choice])}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chosen, disabled: answered }}
                  accessibilityLabel={best ? `${option.text[language]}. ${t('caseBest')}` : option.text[language]}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed, chosen && styles.chosen, best && styles.best]}
                >
                  <Text style={[styles.optionText, best && styles.bestText]}>{option.text[language]}</Text>
                  {best ? <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} /> : null}
                </Pressable>
              );
            })}
            {answered ? (
              <View style={styles.why} accessibilityLiveRegion="polite">
                <Text style={styles.whyTitle}>{t(agreed ? 'caseAgreed' : 'caseLook')}</Text>
                <Text style={styles.whyText}>{step.why[language]}</Text>
                {step.pic ? <Image source={GUIDE_PICTURES[step.pic]} style={styles.whyPicture} contentFit="cover" accessible={false} /> : null}
                {listen(step.why[language])}
              </View>
            ) : null}
          </View>
        );
      })}

      {done ? (
        <>
          <View style={styles.todo}>
            <Text style={styles.todoTitle} accessibilityRole="header">{t('caseTodo')}</Text>
            {item.todo.map((line, index) => (
              <View key={line.en} style={styles.todoRow}>
                <Text style={styles.todoNumber}>{index + 1}</Text>
                <Text style={styles.todoText}>{line[language]}</Text>
              </View>
            ))}
          </View>
          {item.video ? (
            <>
              {language === 'si' ? null : <Text style={styles.note}>{t('caseVideoSinhala')}</Text>}
              <VideoCard video={item.video} t={t} />
            </>
          ) : null}
          <Pressable
            onPress={() => (item.prices ? navigation.navigate('MainTabs', { screen: 'Prices' }) : navigation.navigate('AskAboutPrice', { mode: 'crop' }))}
            accessibilityRole="button"
            style={({ pressed }) => [styles.cropHelp, pressed && styles.pressed]}
          >
            <Ionicons name={item.prices ? 'pricetags' : 'camera'} size={22} color={theme.colors.paper} />
            <Text style={styles.cropHelpText}>{t(item.prices ? 'caseSeePrices' : 'caseAsk')}</Text>
          </Pressable>
          {item.source ? (
            <Pressable
              disabled={!item.source.url}
              onPress={() => Linking.openURL(item.source!.url!).catch(() => {})}
              accessibilityRole={item.source.url ? 'link' : 'text'}
              style={styles.source}
            >
              <Text style={[styles.note, item.source.url ? styles.link : null]}>{t('caseSource')}: {item.source.name[language]}</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scenePicture: { height: 220, borderRadius: theme.radii.md, marginBottom: theme.spacing.md },
  whyPicture: { height: 200, borderRadius: theme.radii.md, marginTop: theme.spacing.md },
  scene: { backgroundColor: theme.colors.cultured, borderRadius: theme.radii.lg, padding: theme.spacing.lg, marginBottom: theme.spacing.xl },
  sceneHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  title: { flex: 1, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.lg, lineHeight: 34, color: theme.colors.forest },
  sceneText: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.md, lineHeight: 30, color: theme.colors.eerieBlack, marginTop: theme.spacing.md },
  listen: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minHeight: 48, alignSelf: 'flex-start' },
  listenText: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, color: theme.colors.forest },
  step: { marginBottom: theme.spacing.xl },
  ask: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, lineHeight: 30, color: theme.colors.eerieBlack, marginBottom: theme.spacing.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 60,
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  pressed: { opacity: 0.8 },
  chosen: { borderColor: theme.colors.warning },
  best: { borderColor: theme.colors.primary, backgroundColor: theme.colors.cultured },
  optionText: { flex: 1, fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack },
  bestText: { fontFamily: theme.fontFamily.semibold, color: theme.colors.forest },
  why: { borderLeftWidth: 4, borderLeftColor: theme.colors.primary, paddingLeft: theme.spacing.lg, marginTop: theme.spacing.md },
  whyTitle: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.primary },
  whyText: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.sm, lineHeight: 28, color: theme.colors.eerieBlack },
  todo: { backgroundColor: theme.colors.forest, borderRadius: theme.radii.lg, padding: theme.spacing.lg },
  todoTitle: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, lineHeight: 30, color: theme.colors.paper, marginBottom: theme.spacing.sm },
  todoRow: { flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.sm },
  todoNumber: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.lg, lineHeight: 28, color: theme.colors.cultured },
  todoText: { flex: 1, fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, lineHeight: 28, color: theme.colors.paper },
  cropHelp: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, minHeight: 56, borderRadius: theme.radii.lg, backgroundColor: theme.colors.primary, padding: theme.spacing.md, marginTop: theme.spacing.xl },
  cropHelpText: { flexShrink: 1, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.paper },
  source: { minHeight: 44, justifyContent: 'center', marginTop: theme.spacing.md },
  note: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.sonicSilver, marginTop: theme.spacing.md },
  link: { textDecorationLine: 'underline' },
});
