import React, { createElement, useState } from 'react';
import { Image, Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { safeHttpUrl } from '../utils/links';
import { formatDuration, youtubeEmbed, youtubeId, youtubeThumb } from './youtube';

type Translate = (key: string, fallback?: string) => string;

export type VideoCardItem = {
  url: string;
  title: string;
  thumbnail_url?: string;
  duration?: number;
};

export function VideoCard({ video, t }: { video: VideoCardItem; t: Translate }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const safeUrl = safeHttpUrl(video.url);
  const id = youtubeId(video.url);
  const thumb = safeHttpUrl(video.thumbnail_url) ?? (id ? youtubeThumb(id) : null);
  const duration = formatDuration(video.duration);
  if (!safeUrl) return null;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => (id ? setOpen(true) : Linking.openURL(safeUrl).catch(() => {}))}
        accessibilityRole="button"
        accessibilityLabel={`${video.title}${duration ? ` ${duration}` : ''}`}
        style={({ pressed }) => pressed && styles.pressed}
      >
        {thumb ? <Image source={{ uri: thumb }} style={styles.thumb} /> : <View style={[styles.thumb, styles.thumbEmpty]} />}
        <View style={styles.play}>
          <Ionicons name="play" size={22} color={theme.colors.paper} />
        </View>
        {duration ? <Text style={styles.duration}>{duration}</Text> : null}
        <Text style={styles.title}>{video.title}</Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.player}>
          {failed || !id ? (
            <View style={styles.fallback}>
              {thumb ? <Image source={{ uri: thumb }} style={styles.fallbackThumb} /> : null}
              <Text style={styles.fallbackText}>{t('askVideoUnavailable', 'This video could not play in the app.')}</Text>
              <Pressable onPress={() => Linking.openURL(safeUrl).catch(() => {})} accessibilityRole="link" style={styles.link}>
                <Text style={styles.linkText}>{t('askOpenInBrowser', 'Open in browser')}</Text>
              </Pressable>
            </View>
          ) : Platform.OS === 'web' ? (
            // react-native-webview has no web implementation; a plain iframe keeps playback in the page.
            <View style={styles.webview}>
              {createElement('iframe', {
                src: youtubeEmbed(id),
                title: video.title,
                allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
                allowFullScreen: true,
                style: { border: 0, width: '100%', height: '100%' },
              })}
            </View>
          ) : (
            <WebView
              source={{ uri: youtubeEmbed(id) }}
              allowsFullscreenVideo
              mediaPlaybackRequiresUserAction={false}
              onError={() => setFailed(true)}
              onHttpError={() => setFailed(true)}
              style={styles.webview}
            />
          )}
          <Pressable onPress={() => setOpen(false)} accessibilityRole="button" style={styles.close}>
            <Text style={styles.closeText}>{t('askClose', 'Close')}</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    marginTop: theme.spacing.md,
  },
  pressed: { opacity: 0.8 },
  thumb: { width: '100%', height: 180, backgroundColor: theme.colors.cultured },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  play: {
    position: 'absolute',
    top: 74,
    alignSelf: 'center',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(30, 63, 46, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  duration: {
    position: 'absolute',
    right: theme.spacing.sm,
    top: 152,
    backgroundColor: 'rgba(41, 42, 35, 0.82)',
    color: theme.colors.paper,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radii.sm,
    overflow: 'hidden',
  },
  title: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.eerieBlack,
    padding: theme.spacing.md,
  },
  player: { flex: 1, backgroundColor: theme.colors.eerieBlack, paddingTop: 48 },
  webview: { flex: 1, backgroundColor: theme.colors.eerieBlack },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.xl, gap: theme.spacing.md },
  fallbackThumb: { width: '100%', height: 180, borderRadius: theme.radii.md },
  fallbackText: { color: theme.colors.paper, fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.sm, textAlign: 'center' },
  link: { padding: theme.spacing.md },
  linkText: { color: theme.colors.cultured, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.sm },
  close: { alignItems: 'center', padding: theme.spacing.lg },
  closeText: { color: theme.colors.paper, fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.sm },
});
