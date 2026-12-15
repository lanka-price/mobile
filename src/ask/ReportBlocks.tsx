import React, { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/theme';
import { clipExcerpt, usableTable } from './evidence';
import { uniqueLines } from './answers';
import { safeHttpUrl } from '../utils/links';

export type ReportBlock = {
  type: string;
  text?: string;
  label?: string;
  value?: string;
  headers?: string[];
  rows?: string[][];
  summary?: string;
  source?: string;
  url?: string;
  caption?: string;
  page?: string | number;
};

export function ReportBlocks({
  blocks,
  limitations,
  t,
}: {
  blocks: ReportBlock[];
  limitations: string[];
  t: (key: string, fallback?: string) => string;
}) {
  const evidenceByText = new Map<string, ReportBlock>();
  for (const block of blocks) {
    if (block.type !== 'evidence' && block.type !== 'text') continue;
    const excerpt = clipExcerpt(block.summary ?? block.text ?? '');
    if (excerpt && !evidenceByText.has(excerpt)) evidenceByText.set(excerpt, block);
  }
  const evidence = [...evidenceByText.values()].slice(0, 2);
  const metrics = blocks.filter((block) => block.type === 'metric');
  const tables = blocks.filter((block) => block.type === 'table');
  const images = blocks.filter((block) => block.type === 'image');
  const notes = uniqueLines(limitations);

  return (
    <View>
      {metrics.length > 0 ? (
        <View style={styles.metrics}>
          {metrics.slice(0, 4).map((block, index) => (
            <View key={`${block.label}-${index}`} style={styles.metric}>
              <Text style={styles.metricLabel}>{block.label}</Text>
              <Text style={styles.metricValue}>{block.value}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {tables.map((block, index) => (
        <DataTable key={`table-${index}`} headers={block.headers ?? []} rows={block.rows ?? []} />
      ))}
      {images.map((block, index) =>
        block.url ? (
          <View key={`image-${index}`}>
            <Image source={{ uri: block.url }} style={styles.image} />
            {block.caption || block.source ? (
              <Text style={styles.note}>{[block.caption, block.source].filter(Boolean).join(' — ')}</Text>
            ) : null}
          </View>
        ) : null
      )}
      {notes.map((line) => (
        <Text key={line} style={styles.limitation}>
          {line}
        </Text>
      ))}
      {evidence.map((block, index) => (
        <EvidenceCard
          key={`evidence-${index}`}
          source={block.source}
          summary={block.summary ?? block.text ?? ''}
          page={block.page}
          url={block.url}
          openLabel={t('openSource', 'Open source')}
        />
      ))}
    </View>
  );
}

function DataTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  if (!usableTable(headers)) return null;
  const shown = rows.slice(0, 6);
  if (headers.length > 3) {
    return (
      <View style={styles.tableCards}>
        {shown.map((row, index) => (
          <View key={index} style={styles.tableCard}>
            {headers.map((header, cell) => (
              <Text key={header} style={styles.tableLine}>
                {header}: {row[cell] ?? ''}
              </Text>
            ))}
          </View>
        ))}
      </View>
    );
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.table}>
        <Text style={styles.tableHead}>{headers.join('  ·  ')}</Text>
        {shown.map((row, index) => (
          <Text key={index} style={styles.tableLine}>
            {row.join('  ·  ')}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

function EvidenceCard({
  source,
  summary,
  page,
  url,
  openLabel,
}: {
  source?: string;
  summary: string;
  page?: string | number;
  url?: string;
  openLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const clip = clipExcerpt(summary, 160);
  if (!clip) return null;
  const preview = clipExcerpt(summary, 140);
  const pageLabel = page != null && String(page).trim() ? ` · ${page}` : '';
  const safeUrl = safeHttpUrl(url);
  return (
    <View style={styles.evidence}>
      <Pressable onPress={() => setOpen((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={styles.evidenceSource}>
          {source || 'Source'}
          {pageLabel}
        </Text>
        <Text style={styles.evidenceBody}>{open ? clip : preview}</Text>
      </Pressable>
      {open && safeUrl ? (
        <Pressable
          onPress={() => Linking.openURL(safeUrl).catch(() => {})}
          accessibilityRole="link"
          style={styles.sourceLink}
        >
          <Text style={styles.sourceLinkText}>{openLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  metric: {
    minWidth: 108,
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm,
  },
  metricLabel: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    lineHeight: 20,
    color: theme.colors.sonicSilver,
  },
  metricValue: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    lineHeight: 26,
    color: theme.colors.eerieBlack,
  },
  table: {
    marginTop: theme.spacing.sm,
  },
  tableCards: {
    marginTop: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  tableCard: {
    backgroundColor: theme.colors.cultured,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm,
  },
  tableHead: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    lineHeight: 20,
    color: theme.colors.eerieBlack,
  },
  tableLine: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    lineHeight: 20,
    color: theme.colors.onyx,
  },
  image: {
    width: '100%',
    height: 160,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.cultured,
  },
  note: {
    marginTop: theme.spacing.xs,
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
  evidence: {
    marginTop: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.cultured,
  },
  evidenceSource: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    lineHeight: 20,
    color: theme.colors.eerieBlack,
  },
  evidenceBody: {
    marginTop: 2,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.davysGray,
  },
  sourceLink: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    marginTop: theme.spacing.xs,
  },
  sourceLinkText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.leafGreen,
  },
});
