import React, { useCallback, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, RouteProp } from '@react-navigation/native';
import Screen from '../components/Screen';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { localizeMarketName } from '../i18n/marketNames';
import { analyzeCropPhoto, query, watchAgentTasks, type AgentStep } from '../services/intelligenceApi';
import { formatFullDate, formatQuotedPrice } from '../utils/format';
import { buildAskPayload } from '../ask/payload';
import AgentProgress from '../ask/AgentProgress';
import { responsePreview } from '../ask/answers';
import { ReportBlocks, type ReportBlock } from '../ask/ReportBlocks';
import type { RootStackParamList } from '../navigation/types';
import type {
  AnswerResponse,
  ComparisonResponse,
  ErrorResponse,
  PriceResponse,
  QueryResult,
  ResearchResponse,
  StructuredResponse,
  TrendResponse,
} from '../types/intelligence';

type Turn = {
  id: string;
  question: string;
  steps: AgentStep[];
  pending: boolean;
  result?: QueryResult;
  error?: string;
  photoUri?: string;
};

export default function AskAboutPriceScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'AskAboutPrice'>>();
  const { commodityId, commodityName, marketId, marketName, price, unit, observedDate, mode } = route.params;
  const { t, language } = useI18n();
  const hasPrice = commodityId != null && price != null;
  const cropHelp = mode === 'crop';
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const pending = useRef(false);

  const [question, setQuestion] = useState('');
  const [photo, setPhoto] = useState<{ uri: string; imageBase64: string; mimeType: string }>();
  const [photoError, setPhotoError] = useState(false);
  const [photoNotes, setPhotoNotes] = useState<string>();
  const choosePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.65, exif: false });
      if (result.canceled) return;
      const { uri, base64 } = result.assets[0];
      const mimeType = base64?.startsWith('/9j/') ? 'image/jpeg' : base64?.startsWith('iVBOR') ? 'image/png' :
        base64?.startsWith('UklGR') ? 'image/webp' : base64?.startsWith('R0lGOD') ? 'image/gif' : undefined;
      if (!base64 || !mimeType || base64.length > 5_592_400) {
        setPhotoError(true);
        return;
      }
      setPhotoError(false);
      setPhotoNotes(undefined);
      setPhoto({ uri, imageBase64: base64, mimeType });
    } catch {
      setPhotoError(true);
    }
  };
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [turns, setTurns] = useState<Turn[]>([]);

  const suggestions = hasPrice
    ? [t('askWhyHigh'), t('askUnusual'), t('askVsLastYear')]
    : cropHelp ? [t('askCropExample')] : [t('askSuggestMarket'), t('askSuggestSeason'), t('askCropExample')];

  const ask = useCallback(
    async (text: string) => {
      const trimmed = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
      if ((!trimmed && (!photo || photoNotes !== undefined)) || pending.current) return;
      pending.current = true;
      const id = `turn_${Date.now().toString(36)}`;
      setQuestion('');
      setTurns((current) => [...current, { id, question: trimmed || t('askPhoto'), steps: [], pending: true, photoUri: photo?.uri }]);
      if (photo) {
        const notes = [photoNotes, trimmed].filter(Boolean).join("\n").slice(-500);
        const result = await analyzeCropPhoto({
          imageBase64: photo.imageBase64, mimeType: photo.mimeType, crop: commodityName,
          language, notes: notes || undefined,
        });
        pending.current = false;
        if (!result.ok) {
          setTurns((current) => current.map((turn) => turn.id === id
            ? { ...turn, pending: false, error: t('askPhotoFailed') } : turn));
          return;
        }
        const item = result.data;
        const findings = item.findings.map((finding) => [finding.name, ...finding.visible_evidence].join(' · '));
        const response = {
          type: 'answer' as const, language,
          content: [
            ...findings, item.imageQualityNote, ...item.safeImmediateActions,
            ...(item.clarificationQuestions ?? []), item.disclaimer,
          ].filter(Boolean).join('\n\n'),
          report: item.officialGuidance.map((source) => ({ type: 'evidence', summary: source.excerpt, source: source.sourceOrganization ?? source.title, url: source.url })),
        };
        setPhotoNotes(notes);
        setTurns((current) => current.map((turn) => turn.id === id ? { ...turn, pending: false, result: { response } } : turn));
        return;
      }
      const runId = `run_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      const watch = watchAgentTasks(runId, (steps) => {
        setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, steps } : turn)));
      });
      await watch.ready;
      const payload = buildAskPayload({
        message: trimmed,
        language,
        sessionId,
        runId,
        commodityId,
        marketId,
        observedDate,
        unit,
        screen: 'ask',
      });
      const result = await query({
        message: String(payload.message),
        language,
        sessionId,
        runId,
        context: payload.context as
          | {
              commodityId?: number;
              marketId?: number;
              observedDate?: string;
              unit?: string;
              screen?: 'ask';
            }
          | undefined,
      });
      pending.current = false;
      setTimeout(() => watch.stop(), 800);

      if (!result.ok) {
        const message =
          result.kind === 'UNAUTHENTICATED'
            ? t('askSessionExpired')
            : result.kind === 'RATE_LIMITED'
              ? t('askRateLimited')
              : result.kind === 'AI_CAPACITY_UNAVAILABLE'
                ? t('askCapacityUnavailable')
                : result.kind === 'SERVICE_UNAVAILABLE'
                  ? t('askServiceUnavailable')
                  : result.kind === 'INVALID_REQUEST'
                    ? t('askInvalidRequest')
                    : result.kind === 'NETWORK_ERROR'
                      ? t('askNetworkError')
                      : t('askUnknownError');
        setTurns((current) =>
          current.map((turn) =>
            turn.id === id
              ? {
                  ...turn,
                  pending: false,
                  error: message,
                }
              : turn
          )
        );
        return;
      }
      if (result.data.sessionId) setSessionId(result.data.sessionId);
      setTurns((current) =>
        current.map((turn) =>
          turn.id === id
            ? {
                ...turn,
                pending: false,
                result: result.data,
              }
            : turn
        )
      );
    },
    [commodityId, commodityName, marketId, observedDate, unit, language, sessionId, photo, photoNotes, t]
  );

  const busy = turns.some((turn) => turn.pending);
  const canSend = Boolean(question.trim()) || Boolean(photo && photoNotes === undefined);
  const contextLine = [
    marketName ? localizeMarketName(marketName, t) : null,
    price != null ? formatQuotedPrice(price, unit) : null,
    observedDate ? formatFullDate(observedDate, language) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Screen edges={['bottom', 'left', 'right']} showTopBar={false} scroll={false} contentContainerStyle={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {hasPrice ? (
          <View style={styles.contextCard}>
            <Text style={styles.contextTitle}>{t(`crop_${commodityName?.replace(/\s+/g, '')}`, commodityName)}</Text>
            {contextLine ? <Text style={styles.contextSubtitle}>{contextLine}</Text> : null}
          </View>
        ) : null}

        <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.thread}>
          {turns.length === 0 ? (
            <View style={styles.suggestions}>
              {!hasPrice ? (
                <View style={styles.intro}>
                  <View style={styles.introIcon}>
                    <Ionicons name="leaf-outline" size={26} color={theme.colors.forest} />
                  </View>
                  <Text accessibilityRole="header" style={styles.introTitle}>{t(cropHelp ? 'askCropHelpTitle' : 'askTitleGeneral')}</Text>
                  {cropHelp ? <Text style={styles.contextSubtitle}>{t('askCropHelpInstructions')}</Text> : null}
                </View>
              ) : null}
              <Text style={styles.suggestionHeading}>{t('askExamples')}</Text>
              {suggestions.map((item) => (
                <Pressable
                  key={item}
                  style={styles.suggestionChip}
                  onPress={() => {
                    setQuestion(item);
                    inputRef.current?.focus();
                  }}
                  accessibilityRole="button"
                >
                  <Ionicons name="chatbubble-outline" size={19} color={theme.colors.leafGreen} />
                  <Text style={styles.suggestionText}>{item}</Text>
                  <Ionicons name="chevron-forward" size={16} color={theme.colors.leafGreen} />
                </Pressable>
              ))}
            </View>
          ) : null}
          {turns.map((turn, index) => {
            const latest = index === turns.length - 1;
            return (
              <View key={turn.id} style={styles.turn}>
                <Text style={styles.question} numberOfLines={latest ? undefined : 2}>
                  {turn.question}
                </Text>
                {turn.photoUri ? <Image source={{ uri: turn.photoUri }} style={styles.photoPreview} /> : null}
                {turn.pending && turn.photoUri ? <Text style={styles.contextSubtitle}>{t('askPhotoChecking')}</Text> : null}
                {turn.pending && !turn.photoUri ? <AgentProgress steps={turn.steps} active t={t} /> : null}
                {turn.error ? (
                  <View style={styles.errorCard}>
                    <Text style={styles.errorText}>{turn.error}</Text>
                    {!turn.photoUri || photo?.uri === turn.photoUri ? (
                      <Pressable style={styles.retryButton} onPress={() => ask(turn.question === t('askPhoto') ? '' : turn.question)} accessibilityRole="button">
                        <Text style={styles.retryText}>{t('askRetry')}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
                {turn.result ? (
                  latest ? (
                    <AnswerView result={turn.result} t={t} onSelect={(text) => ask(text)} />
                  ) : (
                    <Text style={styles.preview} numberOfLines={3}>
                      {responsePreview(turn.result.response as { [key: string]: unknown })}
                    </Text>
                  )
                ) : null}
                {!turn.pending && latest ? <AgentProgress steps={turn.steps} active={false} t={t} /> : null}
              </View>
            );
          })}
        </ScrollView>

        {photoError ? <Text style={styles.errorText}>{t('askPhotoInvalid')}</Text> : null}
        {photo && !busy ? (
          <View style={styles.photoRow}>
            <Image source={{ uri: photo.uri }} style={styles.photoPreview} />
            <Pressable onPress={() => setPhoto(undefined)} accessibilityRole="button" accessibilityLabel={t('askRemovePhoto')} style={styles.photoButton}>
              <Ionicons name="close" size={21} color={theme.colors.forest} />
            </Pressable>
          </View>
        ) : null}
        <View style={styles.inputRow}>
          <Pressable onPress={choosePhoto} disabled={busy} accessibilityRole="button" accessibilityLabel={t('askPhoto')} style={styles.photoButton}>
            <Ionicons name="image-outline" size={22} color={theme.colors.forest} />
          </Pressable>
          <TextInput
            ref={inputRef}
            style={styles.input}
            value={question}
            onChangeText={setQuestion}
            placeholder={commodityName ? t('askPlaceholder') : t('askGeneralPlaceholder')}
            placeholderTextColor={theme.colors.spanishGray}
            multiline
            maxLength={8000}
            accessibilityLabel={t(commodityName ? 'askPlaceholder' : 'askGeneralPlaceholder')}
          />
          <Pressable
            style={[styles.sendButton, (!canSend || busy) && styles.sendButtonDisabled]}
            disabled={!canSend || busy}
            onPress={() => ask(question)}
            accessibilityRole="button"
            accessibilityLabel={t('askSend')}
          >
            <Ionicons name="send-outline" size={21} color={theme.colors.paper} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function AnswerView({
  result,
  t,
  onSelect,
}: {
  result: QueryResult;
  t: (key: string, fallback?: string) => string;
  onSelect: (text: string) => void;
}) {
  const response = result.response as StructuredResponse;

  if (response.type === 'price') {
    const item = response as PriceResponse;
    const freshness =
      item.freshnessStatus === 'STALE' || item.freshnessStatus === 'stale'
        ? t('freshnessStale')
        : item.freshnessStatus === 'LAST_KNOWN' || item.freshnessStatus === 'aging'
          ? t('freshnessLastKnown')
          : t('freshnessCurrent');
    return (
      <View style={styles.answerCard}>
        <Text style={styles.priceValue}>{formatQuotedPrice(item.modalPrice, item.unit)}</Text>
        <Text style={styles.answerBody}>{item.formattedSummary}</Text>
        <Text style={styles.meta}>
          {freshness} · {t('sourceLabel')}: {item.sourceOrganization}
        </Text>
      </View>
    );
  }

  if (response.type === 'comparison') {
    const item = response as ComparisonResponse;
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{item.summary}</Text>
        <Text style={styles.meta}>
          {t('spreadLabel')}: {item.spreadPercentage}% ({item.lowestMarket} → {item.highestMarket})
        </Text>
      </View>
    );
  }

  if (response.type === 'trend') {
    const item = response as TrendResponse;
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{item.explanation ?? `${item.percentageChange}% (${item.direction}) over ${item.period}`}</Text>
      </View>
    );
  }

  if (response.type === 'research') {
    const item = response as ResearchResponse;
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{item.summary}</Text>
        {(item.keyFindings ?? []).slice(0, 3).map((finding) => (
          <Text key={finding} style={styles.finding}>
            {finding}
          </Text>
        ))}
        {item.unresolvedQuestions.length > 0 ? <Text style={styles.limitation}>{t('insufficientEvidence')}</Text> : null}
        {(item.sourceCards ?? []).slice(0, 3).map((source) => (
          <View key={source.id} style={styles.sourceCard}>
            <Text style={styles.sourceOrg}>{source.organization}</Text>
            <Text style={styles.sourceTitle}>{source.title}</Text>
          </View>
        ))}
      </View>
    );
  }

  if (response.type === 'question') {
    const question = response as { questionText?: string };
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{question.questionText || t('askNoContent')}</Text>
      </View>
    );
  }

  if (response.type === 'clarification') {
    const options = Array.isArray(response.options) ? (response.options as Array<{ id?: string; label?: string }>) : [];
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{String(response.message ?? t('askNoContent'))}</Text>
        <View style={styles.optionRow}>
          {options.map((option) => (
            <Pressable
              key={option.id ?? option.label}
              style={styles.suggestionChip}
              onPress={() => option.label && onSelect(option.label)}
              accessibilityRole="button"
            >
              <Text style={styles.suggestionText}>{option.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  if (response.type === 'error') {
    const item = response as ErrorResponse;
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorText}>{item.message}</Text>
      </View>
    );
  }

  const extra = response as AnswerResponse & {
    summary?: string;
    limitations?: string[];
    report?: ReportBlock[];
  };
  return (
    <View style={styles.answerCard}>
      <Text style={styles.answerBody}>{extra.content ?? extra.summary ?? t('askNoContent')}</Text>
      <ReportBlocks blocks={extra.report ?? []} limitations={extra.limitations ?? []} t={t} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingBottom: theme.spacing.sm,
  },
  flex: {
    flex: 1,
  },
  contextCard: {
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  contextTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    lineHeight: 26,
    color: theme.colors.eerieBlack,
  },
  contextSubtitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.sonicSilver,
  },
  photoPreview: { width: 84, height: 70, borderRadius: theme.radii.md },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginVertical: theme.spacing.sm },
  photoButton: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.md,
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.paper,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.eerieBlack,
    minHeight: 48,
    maxHeight: 96,
  },
  sendButton: {
    backgroundColor: theme.colors.leafGreen,
    borderRadius: theme.radii.md,
    minHeight: 48,
    minWidth: 52,
    paddingHorizontal: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  suggestions: { gap: theme.spacing.sm },
  intro: {
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  introIcon: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: theme.colors.forest,
  },
  suggestionHeading: {
    fontFamily: theme.fontFamily.semibold,
    color: theme.colors.onyx,
    fontSize: theme.fontSize.sm,
  },
  suggestionChip: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  suggestionText: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.davysGray,
  },
  thread: {
    paddingBottom: theme.spacing.xl,
  },
  turn: {
    marginBottom: theme.spacing.md,
  },
  question: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.onyx,
    marginBottom: theme.spacing.xs,
  },
  preview: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.sonicSilver,
  },
  answerCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  priceValue: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    lineHeight: 30,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.xs,
  },
  answerBody: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    lineHeight: 26,
    color: theme.colors.eerieBlack,
  },
  finding: {
    marginTop: theme.spacing.xs,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.onyx,
  },
  meta: {
    marginTop: theme.spacing.sm,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    lineHeight: 20,
    color: theme.colors.sonicSilver,
  },
  limitation: {
    marginTop: theme.spacing.sm,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.warning,
  },
  sourceCard: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  sourceOrg: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    lineHeight: 20,
    color: theme.colors.leafGreen,
  },
  sourceTitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 22,
    color: theme.colors.eerieBlack,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  errorCard: {
    backgroundColor: theme.colors.cultured,
    borderColor: theme.colors.negative,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  errorText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.negative,
  },
  retryButton: {
    marginTop: theme.spacing.sm,
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.leafGreen,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.lg,
    minHeight: 44,
    justifyContent: 'center',
  },
  retryText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.white,
  },
});
