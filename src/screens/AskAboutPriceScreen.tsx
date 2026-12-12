import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import Screen from '../components/Screen';
import { theme } from '../theme/theme';
import { useI18n } from '../i18n/I18nContext';
import { query, watchAgentTasks, type AgentStep } from '../services/intelligenceApi';
import { formatQuotedPrice } from '../utils/format';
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
  | { kind: 'working'; steps: AgentStep[] }
  | { kind: 'answered'; result: QueryResult; steps: AgentStep[] }
  | { kind: 'error'; message: string; steps: AgentStep[] };

export default function AskAboutPriceScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'AskAboutPrice'>>();
  const { commodityId, commodityName, marketId, marketName, price, unit, observedDate } = route.params;
  const { t, language } = useI18n();

  const [question, setQuestion] = useState('');
  const [sessionId, setSessionId] = useState<string | undefined>();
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
      setQuestion(trimmed);
      setState({ kind: 'working', steps: [] });
      const runId = `run_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      const watch = watchAgentTasks(runId, (steps) => {
        setState((current) =>
          current.kind === 'idle' ? current : { ...current, steps }
        );
      });
      await watch.ready;
      const result = await query({
        message: trimmed,
        language,
        sessionId,
        runId,
        context: commodityId != null ? { commodityId, marketId } : undefined,
      });
      setTimeout(() => watch.stop(), 800);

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
        setState((current) => ({
          kind: 'error',
          message,
          steps: (current.kind === 'working' ? current.steps : []).map((step) =>
            step.status === 'running' ? { ...step, status: 'failed' as const } : step
          ),
        }));
        return;
      }
      if (result.data.sessionId) setSessionId(result.data.sessionId);
      setState((current) => ({
        kind: 'answered',
        result: result.data,
        steps: (current.kind === 'working' ? current.steps : []).map((step) =>
          step.status === 'running' || step.status === 'pending' ? { ...step, status: 'complete' as const } : step
        ),
      }));
    },
    [commodityId, marketId, language, sessionId, t]
  );

  return (
    <Screen edges={['bottom', 'left', 'right']} showTopBar={false}>
      <View style={styles.contextCard}>
        <Text style={styles.contextTitle}>{commodityName ?? t('askTitleGeneral')}</Text>
        <Text style={styles.contextSubtitle}>
          {[marketName, price != null ? formatQuotedPrice(price, unit) : null, observedDate ? `· ${observedDate}` : null]
            .filter(Boolean)
            .join(' ')}
        </Text>
      </View>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={question}
          onChangeText={setQuestion}
          placeholder={commodityName ? t('askPlaceholder', 'Ask about this price…') : t('askGeneralPlaceholder')}
          placeholderTextColor={theme.colors.spanishGray}
          multiline
        />
        <Pressable
          style={[styles.sendButton, !question.trim() && styles.sendButtonDisabled]}
          disabled={!question.trim() || state.kind === 'working'}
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

      {state.kind === 'working' && <TaskList steps={state.steps} t={t} />}

      {state.kind === 'error' && (
        <View>
          {state.steps.length > 0 ? <TaskList steps={state.steps} t={t} /> : null}
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{state.message}</Text>
            <Pressable style={styles.retryButton} onPress={() => ask(question)}>
              <Text style={styles.retryText}>{t('askRetry')}</Text>
            </Pressable>
          </View>
        </View>
      )}

      {state.kind === 'answered' && (
        <View>
          {state.steps.length > 0 ? <TaskList steps={state.steps} t={t} /> : null}
          <AnswerView result={state.result} t={t} onSelect={(text) => { setQuestion(text); void ask(text); }} />
        </View>
      )}
    </Screen>
  );
}

function taskLabel(step: AgentStep, t: (key: string, d?: string) => string): string {
  const translated = t(`task_${step.type}`);
  if (translated !== `task_${step.type}`) return translated;
  return step.goal || t('taskWorking');
}

function TaskList({ steps, t }: { steps: AgentStep[]; t: (key: string, d?: string) => string }) {
  if (steps.length === 0) {
    return (
      <View style={styles.planCard}>
        <ActivityIndicator color={theme.colors.salmonPink} />
        <Text style={styles.stepTitle}>{t('taskWorking')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.planCard}>
      <Text style={styles.stepTitle}>{t('taskListTitle')}</Text>
      {steps.map((step) => {
        const mark = step.status === 'complete' ? '✓' : step.status === 'failed' ? '✕' : step.status === 'running' ? '…' : '•';
        return (
          <Text
            key={step.id}
            style={[
              styles.planLine,
              step.status === 'running' && styles.planLineActive,
              step.status === 'failed' && styles.planLineFailed,
              step.status === 'complete' && styles.planLineDone,
            ]}
          >
            {mark} {taskLabel(step, t)}
          </Text>
        );
      })}
    </View>
  );
}

function AnswerView({ result, t, onSelect }: { result: QueryResult; t: (key: string, d?: string) => string; onSelect: (text: string) => void }) {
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
          {formatQuotedPrice(r.modalPrice, r.unit)}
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
      <View>
        <View style={styles.answerCard}>
          <Text style={styles.stepTitle}>{t('answerTitle', 'The answer')}</Text>
          <Text style={styles.answerBody}>{r.summary}</Text>
          {(r.keyFindings ?? []).slice(0, 3).map((finding) => (
            <Text key={finding} style={styles.planLine}>{`• ${finding}`}</Text>
          ))}
          {insufficientEvidence && (
            <Text style={styles.evidenceGapText}>
              {t(
                'insufficientEvidence',
                "We found what changed, but there isn't enough reliable evidence yet to confirm exactly why."
              )}
            </Text>
          )}
          {(r.sourceCards ?? []).slice(0, 3).map((source) => (
            <View key={source.id} style={styles.sourceCard}>
              <Text style={styles.sourceOrg}>{source.organization}</Text>
              <Text style={styles.sourceTitle}>{source.title}</Text>
              {source.publishedDate && <Text style={styles.sourceMeta}>{source.publishedDate}</Text>}
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (response.type === 'question') {
    const question = response as { questionText?: string };
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{question.questionText || t('askNoContent', 'No answer content was returned.')}</Text>
      </View>
    );
  }

  if (response.type === 'clarification') {
    const options = Array.isArray(response.options) ? response.options as Array<{ id?: string; label?: string }> : [];
    return (
      <View style={styles.answerCard}>
        <Text style={styles.answerBody}>{String(response.message ?? t('askNoContent', 'Which one do you mean?'))}</Text>
        {options.map((option) => (
          <Pressable key={option.id ?? option.label} style={styles.suggestionChip} onPress={() => option.label && onSelect(option.label)}>
            <Text style={styles.suggestionText}>{option.label}</Text>
          </Pressable>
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
  const extra = response as AnswerResponse & {
    summary?: string;
    limitations?: string[];
    report?: Array<{ type: string; text?: string; label?: string; value?: string; headers?: string[]; rows?: string[][]; summary?: string; source?: string; url?: string; caption?: string }>;
  };
  return (
    <View style={styles.answerCard}>
      <Text style={styles.answerBody}>{extra.content ?? extra.summary ?? t('askNoContent', 'No answer content was returned.')}</Text>
      {(extra.report ?? []).map((block, index) => (
        <ReportBlockView key={`${block.type}-${index}`} block={block} />
      ))}
      {(extra.limitations ?? []).map((line) => (
        <Text key={line} style={styles.provenanceLabel}>{line}</Text>
      ))}
    </View>
  );
}

function ReportBlockView({ block }: { block: { type: string; text?: string; label?: string; value?: string; headers?: string[]; rows?: string[][]; summary?: string; source?: string; url?: string; caption?: string } }) {
  if (block.type === 'metric') {
    return <Text style={styles.priceValue}>{block.label}: {block.value}</Text>;
  }
  if (block.type === 'warning') {
    return <Text style={styles.provenanceLabel}>{block.text}</Text>;
  }
  if (block.type === 'table' && block.headers && block.rows) {
    return (
      <View>
        <Text style={styles.stepTitle}>{block.headers.join(' | ')}</Text>
        {block.rows.slice(0, 6).map((row, index) => (
          <Text key={index} style={styles.planLine}>{row.join(' | ')}</Text>
        ))}
      </View>
    );
  }
  if (block.type === 'image' && block.url) {
    return (
      <View>
        <Image source={{ uri: block.url }} style={styles.reportImage} />
        <Text style={styles.provenanceLabel}>{[block.caption, block.source].filter(Boolean).join(' — ')}</Text>
      </View>
    );
  }
  if (block.type === 'evidence' || block.type === 'text') {
    return <Text style={styles.answerBody}>{block.summary ?? block.text}{block.source ? `\n${block.source}` : ''}</Text>;
  }
  return null;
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
    minHeight: 56,
    maxHeight: 120,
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  reportImage: {
    width: '100%',
    height: 180,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.cultured,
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
    fontSize: theme.fontSize.md,
    color: theme.colors.bittersweet,
    lineHeight: 26,
  },
  retryButton: {
    marginTop: theme.spacing.md,
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.salmonPink,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    minHeight: 48,
    justifyContent: 'center',
  },
  retryText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.white,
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
  planCard: {
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  stepTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.eerieBlack,
    lineHeight: 30,
  },
  planLine: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: theme.colors.onyx,
    lineHeight: 28,
  },
  planLineActive: {
    color: theme.colors.salmonPink,
    fontFamily: theme.fontFamily.bold,
  },
  planLineDone: {
    color: theme.colors.onyx,
  },
  planLineFailed: {
    color: theme.colors.bittersweet,
  },
  answerBody: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.lg,
    color: theme.colors.eerieBlack,
    lineHeight: 32,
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
