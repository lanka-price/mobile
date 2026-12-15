import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/theme';
import { phaseForStep, type StepLike } from './progress';

const PHASE_KEY = {
  understanding: 'phaseUnderstanding',
  researching: 'phaseResearching',
  checking: 'phaseChecking',
  answering: 'phaseAnswering',
} as const;

function activityLabel(type: string) {
  if (type === 'get_current_price') return 'askCheckingMarket';
  if (type.startsWith('compare') || type === 'get_market_statistics') return 'askComparingPrices';
  if (type === 'get_weather_data') return 'askCheckingWeather';
  if (type === 'inspect_source' || type === 'inspect_document') return 'askReadingSource';
  return PHASE_KEY[phaseForStep(type)];
}

export default function AgentProgress({
  steps,
  active,
  t,
}: {
  steps: StepLike[];
  active: boolean;
  t: (key: string, fallback?: string) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const current = [...steps].reverse().find((step) => step.status === 'running');
  const history = steps.filter((step) => step.status === 'complete' || step.status === 'failed' || step.status === 'skipped');
  if (!active && history.length === 0) return null;

  return (
    <View style={styles.card}>
      {active ? (
        <View style={styles.active} accessibilityLiveRegion="polite">
          <ActivityIndicator color={theme.colors.leafGreen} />
          <Text style={[styles.line, styles.running]}>{current ? t(activityLabel(current.type)) : t('phaseWaiting')}</Text>
        </View>
      ) : null}
      {history.length > 0 ? (
        <Pressable onPress={() => setExpanded((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded }}>
          <Text style={styles.line}>{t('askActivity')} · {history.length}</Text>
        </Pressable>
      ) : null}
      {expanded ? history.map((step, index) => {
        const label = step.status === 'complete' ? 'askActivityComplete' : step.status === 'failed' ? 'askActivityFailed' : 'askActivitySkipped';
        return <Text key={index} style={[styles.line, step.status === 'failed' && styles.failed]}>{t(activityLabel(step.type))} · {t(label)}</Text>;
      }) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  active: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  card: {
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  line: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.onyx,
  },
  running: {
    color: theme.colors.leafGreen,
    fontFamily: theme.fontFamily.semibold,
  },
  failed: {
    color: theme.colors.negative,
  },
});
