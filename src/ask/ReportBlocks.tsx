import React, { useState } from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { clipExcerpt, usableTable } from './evidence';
import { uniqueLines } from './answers';
import { safeHttpUrl } from '../utils/links';
import { youtubeId } from './youtube';
import { VideoCard } from './VideoCard';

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
  title?: string;
  thumbnail_url?: string;
  duration?: number;
};

type Translate = (key: string, fallback?: string) => string;

/** Notes shown before the rest fold away behind "show more". */
const VISIBLE_NOTES = 3;

export function ReportBlocks({
  blocks,
  limitations,
  t,
}: {
  blocks: ReportBlock[];
  limitations: string[];
  t: Translate;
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
  const videos = blocks.filter((block) => block.type === 'video' && block.url);
  const evidenceVideos = evidence.filter((block) => youtubeId(block.url));
  const notes = uniqueLines(limitations);
  const [showAllNotes, setShowAllNotes] = useState(false);
  const shownNotes = showAllNotes ? notes : notes.slice(0, VISIBLE_NOTES);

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
        block.url ? <AnswerImage key={`image-${index}`} block={block} t={t} /> : null,
      )}
      {videos.map((block, index) => (
        <VideoCard
          key={`video-${index}`}
          video={{ url: block.url!, title: block.title || block.caption || t('askVideo', 'Video'), thumbnail_url: block.thumbnail_url, duration: block.duration }}
          t={t}
        />
      ))}
      {evidenceVideos.map((block, index) => (
        <VideoCard
          key={`evidence-video-${index}`}
          video={{ url: block.url!, title: block.source || t('askVideo', 'Video') }}
          t={t}
        />
      ))}
      {notes.length > 0 ? (
        <View style={styles.notes}>
          <View style={styles.notesHead}>
            <Ionicons name="information-circle-outline" size={18} color={theme.colors.warning} />
            <Text accessibilityRole="header" style={styles.notesTitle}>{t('askNotes', 'Please note')}</Text>
            {notes.length > VISIBLE_NOTES ? (
              <Pressable
                onPress={() => setShowAllNotes((value) => !value)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityState={{ expanded: showAllNotes }}
                style={styles.notesToggle}
              >
                <Text style={styles.notesToggleText}>
                  {showAllNotes ? t('askNotesLess') : t('askNotesMore').replace('{count}', String(notes.length - VISIBLE_NOTES))}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {shownNotes.map((line) => (
            <View key={line} style={styles.noteRow}>
              <View style={styles.noteMark} />
              <Text style={styles.noteText}>{line}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {evidence.filter((block) => !youtubeId(block.url)).map((block, index) => (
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

/**
 * A picture from the answer, shown whole in its own proportions. Tap opens it full screen; a picture
 * that does not load says so and offers the address instead of leaving an empty grey box.
 */
function AnswerImage({ block, t }: { block: ReportBlock; t: Translate }) {
  const [width, setWidth] = useState(0);
  const [ratio, setRatio] = useState<number>();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const safeUrl = safeHttpUrl(block.url);
  const caption = block.caption ?? '';
  const source = block.source ?? '';
  const line = [caption, source].filter(Boolean).join(' — ');
  if (!safeUrl) return null;

  if (failed) {
    return (
      <View style={styles.imageFallback}>
        <Ionicons name="image-outline" size={20} color={theme.colors.sonicSilver} />
        <Text style={styles.note}>{[t('askImageUnavailable'), caption].filter(Boolean).join(' ')}</Text>
        <Pressable onPress={() => Linking.openURL(safeUrl).catch(() => {})} hitSlop={8} accessibilityRole="link" style={styles.sourceLink}>
          <Text style={styles.sourceLinkText}>{t('askOpenInBrowser')}</Text>
        </Pressable>
      </View>
    );
  }

  // Until the picture has loaded its shape is unknown; a medium box with "contain" never crops it.
  const height = ratio && width ? Math.min(Math.max(width * ratio, 160), 400) : 220;
  return (
    <View style={styles.imageBlock} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="imagebutton"
        accessibilityLabel={`${t('askTapToEnlarge')}. ${line}`}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Image
          source={{ uri: safeUrl }}
          style={[styles.image, { height }]}
          resizeMode="contain"
          onLoad={(event) => {
            const loaded = event.nativeEvent.source;
            if (loaded?.width && loaded?.height) setRatio(loaded.height / loaded.width);
          }}
          onError={() => setFailed(true)}
        />
      </Pressable>
      {line ? (
        <View style={styles.imageCaption}>
          <Ionicons name="expand-outline" size={16} color={theme.colors.leafGreen} />
          <Text style={styles.note}>{line}</Text>
        </View>
      ) : null}
      <Modal visible={open} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setOpen(false)}>
        <PictureViewer uri={safeUrl} line={line} onClose={() => setOpen(false)} t={t} />
      </Modal>
    </View>
  );
}

/**
 * A picture as large as the screen allows, with its caption under it. Tapping the picture closes it;
 * the browser link is there for pinch-zoom. Used for answer pictures and for the farmer's own photo.
 */
export function PictureViewer({ uri, line, onClose, t }: { uri: string; line: string; onClose: () => void; t: Translate }) {
  return (
    <View style={styles.viewer}>
      <Pressable style={styles.viewerStage} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('askClose')}>
        <Image source={{ uri }} style={styles.viewerImage} resizeMode="contain" />
      </Pressable>
      <View style={styles.viewerBar}>
        {line ? <Text style={styles.viewerCaption} numberOfLines={3}>{line}</Text> : null}
        <View style={styles.viewerActions}>
          <Pressable onPress={() => Linking.openURL(uri).catch(() => {})} hitSlop={8} accessibilityRole="link" style={styles.viewerAction}>
            <Ionicons name="open-outline" size={18} color={theme.colors.cultured} />
            <Text style={styles.viewerActionText}>{t('askOpenInBrowser')}</Text>
          </Pressable>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('askClose')} style={styles.viewerAction}>
            <Ionicons name="close" size={20} color={theme.colors.cultured} />
            <Text style={styles.viewerActionText}>{t('askClose')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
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
  // Two tiles to a row; a long Sinhala or Tamil value wraps inside its own tile.
  metric: {
    flexGrow: 1,
    flexBasis: '44%',
    minWidth: 140,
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
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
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
  imageBlock: {
    marginTop: theme.spacing.sm,
  },
  image: {
    width: '100%',
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
  },
  pressed: {
    opacity: 0.85,
  },
  imageCaption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  imageFallback: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
  },
  note: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    lineHeight: 20,
    color: theme.colors.sonicSilver,
  },
  notes: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  notesHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  notesTitle: {
    flex: 1,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.onyx,
  },
  notesToggle: {
    minHeight: 36,
    justifyContent: 'center',
  },
  notesToggleText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.leafGreen,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  // The warning colour marks the group once; the lines themselves stay easy to read.
  noteMark: {
    width: 3,
    borderRadius: 2,
    backgroundColor: theme.colors.warning,
  },
  noteText: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.onyx,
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
  viewer: {
    flex: 1,
    backgroundColor: theme.colors.forestShade,
  },
  // The picture takes the room above its caption; the caption never lies over the picture.
  viewerStage: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    paddingTop: theme.spacing.xl,
  },
  viewerImage: {
    width: '100%',
    flex: 1,
  },
  viewerBar: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
    gap: theme.spacing.sm,
  },
  viewerCaption: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.paper,
  },
  viewerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.lg,
  },
  viewerAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  viewerActionText: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.cultured,
  },
});
