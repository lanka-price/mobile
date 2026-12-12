import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/theme';
import { progressPhases, type StepLike } from './progress';

const PHASE_KEY = {
  understanding: 'phaseUnderstanding',
  researching: 'phaseResearching',
  checking: 'phaseChecking',
  answering: 'phaseAnswering',
} as const;

export default function AgentProgress({
  steps,
  t,
}: {
  steps: StepLike[];
  t: (key: string, fallback?: string) => string;
}) {
  const phases = progressPhases(steps);
  if (phases.length === 0) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color={theme.colors.leafGreen} />
        <Text style={styles.line}>{t('phaseWaiting', 'Checking your question…')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.card} accessibilityRole="progressbar">
      {phases.map((item) => {
        const mark = item.status === 'complete' ? '✓' : item.status === 'failed' ? '✕' : '●';
        return (
          <Text
            key={item.phase}
            style={[styles.line, item.status === 'running' && styles.running, item.status === 'failed' && styles.failed]}
          >
            {mark} {t(PHASE_KEY[item.phase])}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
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
