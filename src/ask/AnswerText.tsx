import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { isLocalScript, parseAnswer } from './answerParsing';

/**
 * An agent answer with its structure visible: the direct answer first, then each section under a
 * heading, with bullets for points and numbers for steps in order. Text without that structure
 * (a price answer, a short reply) reads exactly as before.
 */
export default function AnswerText({ text }: { text: string }) {
  const parts = useMemo(() => parseAnswer(text), [text]);
  const local = isLocalScript(text);
  const body = [styles.body, local && styles.bodyLocalScript];
  // The opening paragraph sits flush; each further paragraph stands a little apart from the one before it.
  let paragraphs = 0;

  return (
    <View>
      {parts.map((part, index) => {
        if (part.kind === 'paragraph') {
          paragraphs += 1;
          return (
            <Text key={index} style={paragraphs === 1 ? body : [body, styles.spaced]}>
              {part.text}
            </Text>
          );
        }
        if (part.kind === 'followUp') {
          return (
            <View key={index} style={styles.followUp} accessibilityRole="text">
              <Ionicons name="chatbubble-outline" size={18} color={theme.colors.leafGreen} />
              <Text style={[styles.followUpText, local && styles.bodyLocalScript]}>{part.text}</Text>
            </View>
          );
        }
        return (
          <View key={index} style={styles.section}>
            {part.title ? (
              <Text accessibilityRole="header" style={[styles.heading, local && styles.headingLocalScript]}>
                {part.title}
              </Text>
            ) : null}
            {part.paragraphs.map((paragraph, at) => (
              <Text key={`paragraph-${at}`} style={body}>
                {paragraph}
              </Text>
            ))}
            {part.items.map((item, at) => (
              <View key={`item-${at}`} style={styles.item}>
                {item.kind === 'step' ? (
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepDigit}>{item.number}</Text>
                  </View>
                ) : (
                  <Text style={styles.bullet}>•</Text>
                )}
                <Text style={[styles.body, styles.itemText, local && styles.bodyLocalScript]}>{item.text}</Text>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    lineHeight: 26,
    color: theme.colors.eerieBlack,
  },
  bodyLocalScript: {
    lineHeight: 30,
  },
  spaced: {
    marginTop: theme.spacing.sm,
  },
  section: {
    marginTop: theme.spacing.md,
  },
  heading: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.md,
    lineHeight: 28,
    color: theme.colors.forest,
  },
  headingLocalScript: {
    lineHeight: 32,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  bullet: {
    width: 16,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    lineHeight: 26,
    color: theme.colors.leafGreen,
  },
  itemText: {
    flex: 1,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginTop: 1,
    backgroundColor: theme.colors.leafGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDigit: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xs,
    lineHeight: 18,
    color: theme.colors.paper,
  },
  followUp: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.cultured,
  },
  followUpText: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 26,
    color: theme.colors.onyx,
  },
});
