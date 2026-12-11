import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import Screen from '../components/Screen';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { query } from '../services/intelligenceApi';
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

type ViewState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'answered'; result: QueryResult }
  | { kind: 'error'; message: string };

export default function AskAboutPriceScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'AskAboutPrice'>>();
  const { commodityId, commodityName, marketId, marketName, price, unit, observedDate } = route.params;
  const { t, language } = useI18n();

  const [question, setQuestion] = useState('');
  const [state, setState] = useState<ViewState>({ kind: 'idle' });

  const suggestions = [
    t('askWhyHigh', 'Why is this price high?'),
    t('askUnusual', 'Is this unusual?'),
    t('askVsLastYear', 'How does this compare with last year?'),
  ];

  const ask = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setState({ kind: 'loading' });
      const result = await query({
        message: trimmed,
        language,
        context: { commodityId, marketId },
      });

      if (!result.ok) {
        // Phase 1 has no login (see docs/public-ai-access.md) — asking a question never requires
        // signing in. UNAUTHENTICATED here can only mean a stale/invalid cached session was
        // attached automatically; it is never the reason an ordinary anonymous question would fail.
        const message =
          result.kind === 'UNAUTHENTICATED'
            ? t('askSessionExpired', 'Your session could not be verified — please try again.')
            : result.kind === 'RATE_LIMITED'
            ? t('askRateLimited', 'Too many questions right now — please wait a moment and try again.')
            : result.kind === 'AI_CAPACITY_UNAVAILABLE'
            ? t('askCapacityUnavailable', 'AI service is temporarily busy. Please try again later.')
            : result.kind === 'SERVICE_UNAVAILABLE'
            ? t('askServiceUnavailable', 'The AI assistant is temporarily unavailable.')
            : result.kind === 'INVALID_REQUEST'
            ? t('askInvalidRequest', 'That question could not be understood — try rephrasing it.')
            : result.kind === 'NETWORK_ERROR'
            ? t('askNetworkError', 'Unable to reach the network. Please check your connection.')
            : t('askUnknownError', 'Something went wrong answering that question.');
        setState({ kind: 'error', message });
        return;
      }
      setState({ kind: 'answered', result: result.data });
    },
    [commodityId, marketId, language, t]
  );

  return (
    <Screen edges={['bottom', 'left', 'right']} showTopBar={false}>
      <View style={styles.contextCard}>
        <Text style={styles.contextTitle}>{commodityName}</Text>
        <Text style={styles.contextSubtitle}>
          {[marketName, price != null ? `Rs ${price}${unit ? `/${unit}` : ''}` : null, observedDate ? `· ${observedDate}` : null]
            .filter(Boolean)
            .join(' ')}
        </Text>
      </View>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={question}
          onChangeText={setQuestion}
          placeholder={t('askPlaceholder', 'Ask about this price…')}
          placeholderTextColor={theme.colors.spanishGray}
          multiline
        />
        <Pressable
          style={[styles.sendButton, !question.trim() && styles.sendButtonDisabled]}
          disabled={!question.trim() || state.kind === 'loading'}
          onPress={() => ask(question)}
        >
          <Text style={styles.sendButtonText}>{t('askSend', 'Ask')}</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.suggestionsRow}>
        {suggestions.map((s) => (
          <Pressable key={s} style={styles.suggestionChip} onPress={() => ask(s)}>
            <Text style={styles.suggestionText}>{s}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {state.kind === 'loading' && (
        <View style={styles.centerBox}>
          <ActivityIndicator color={theme.colors.salmonPink} />
          <Text style={styles.loadingText}>{t('askThinking', 'Checking verified price data and evidence…')}</Text>
        </View>
      )}

      {state.kind === 'error' && (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{state.message}</Text>
        </View>
      )}

      {state.kind === 'answered' && <AnswerView result={state.result} t={t} />}
    </Screen>
  );
}

function AnswerView({ result, t }: { result: QueryResult; t: (key: string, d?: string) => string }) {
  const response = result.response as StructuredResponse;

  if (response.type === 'price') {
    const r = response as PriceResponse;
    const freshnessLabel =
      r.freshnessStatus === 'STALE' || r.freshnessStatus === 'stale'
        ? t('freshnessStale', 'Stale — this may not reflect the current price')
        : r.freshnessStatus === 'LAST_KNOWN' || r.freshnessStatus === 'aging'
        ? t('freshnessLastKnown', 'Last known verified price')
        : t('freshnessCurrent', 'Current verified price');
    return (
      <View style={styles.answerCard}>
        <Text style={styles.priceValue}>
          Rs {r.modalPrice}/{r.unit}
        </Text>
        <Text style={styles.answerBody}>{r.formattedSummary}</Text>
        <View style={styles.provenanceRow}>
          <Text style={styles.provenanceLabel}>{freshnessLabel}</Text>
          <Text style={styles.provenanceLabel}>{t('sourceLabel', 'Source')}: {r.sourceOrganization}</Text>
        </View>
      </View>
    );
  }

  if (response.type === 'comparison') {
    const r = response as ComparisonResponse;
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{r.summary}</Text>
        <Text style={styles.provenanceLabel}>
          {t('spreadLabel', 'Spread')}: {r.spreadPercentage}% ({r.lowestMarket} → {r.highestMarket})
        </Text>
      </View>
    );
  }

  if (response.type === 'trend') {
    const r = response as TrendResponse;
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{r.explanation ?? `${r.percentageChange}% (${r.direction}) over ${r.period}`}</Text>
      </View>
    );
  }

  if (response.type === 'research') {
    const r = response as ResearchResponse;
    const insufficientEvidence = r.unresolvedQuestions.length > 0;
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{r.summary}</Text>
        {insufficientEvidence && (
          <Text style={styles.evidenceGapText}>
            {t(
              'insufficientEvidence',
              "We found what changed, but there isn't enough reliable evidence yet to confirm exactly why."
            )}
          </Text>
        )}
        {(r.sourceCards ?? []).map((source) => (
          <View key={source.id} style={styles.sourceCard}>
            <Text style={styles.sourceOrg}>{source.organization}</Text>
            <Text style={styles.sourceTitle}>{source.title}</Text>
            {source.publishedDate && <Text style={styles.sourceMeta}>{source.publishedDate}</Text>}
          </View>
        ))}
      </View>
    );
  }

  if (response.type === 'error') {
    const r = response as ErrorResponse;
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorText}>{r.message}</Text>
      </View>
    );
  }

  // 'answer' and 'composite_answer' and any unmodeled type: render the best available text
  // rather than silently dropping the response.
  const r = response as AnswerResponse;
  return (
    <View style={styles.answerCard}>
      <Text style={styles.answerBody}>{r.content ?? (response as any).summary ?? t('askNoContent', 'No answer content was returned.')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contextCard: {
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  contextTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.eerieBlack,
  },
  contextSubtitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
    marginTop: 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
    maxHeight: 96,
  },
  sendButton: {
    backgroundColor: theme.colors.salmonPink,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm + 2,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.md,
    color: theme.colors.white,
  },
  suggestionsRow: {
    marginBottom: theme.spacing.md,
  },
  suggestionChip: {
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginRight: theme.spacing.sm,
  },
  suggestionText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.davysGray,
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
    gap: theme.spacing.sm,
  },
  loadingText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
  },
  errorCard: {
    backgroundColor: 'rgba(255, 102, 102, 0.10)',
    borderColor: theme.colors.bittersweet,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  errorText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.bittersweet,
  },
  answerCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    ...theme.shadows.card,
  },
  priceValue: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xxl,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.xs,
  },
  answerBody: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: theme.colors.davysGray,
    lineHeight: 20,
  },
  evidenceGapText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sandyBrown,
    marginTop: theme.spacing.sm,
  },
  provenanceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  provenanceLabel: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
  },
  sourceCard: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  sourceOrg: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.salmonPink,
    textTransform: 'uppercase',
  },
  sourceTitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.eerieBlack,
    marginTop: 2,
  },
  sourceMeta: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginTop: 2,
  },
});
