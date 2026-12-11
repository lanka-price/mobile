import React, { useState, useEffect, useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import Screen from '../components/Screen';
import NewsCard, { NewsItem } from '../components/NewsCard';
import SectionHeader from '../components/SectionHeader';
import { useI18n } from '../i18n/I18nContext';
import { theme } from '../theme/theme';
import { supabase } from '../utils/supabase';

interface DbNewsArticle {
  id: number;
  headline_si: string;
  headline_ta: string;
  headline_en: string;
  summary_si: string;
  summary_ta: string;
  summary_en: string;
  category: string;
  source: string;
  published_ago: string;
  published_at: string | null;
  created_at: string | null;
}

function normalizeCategory(raw: string): 'market' | 'weather' | 'crop' {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('weather') || raw.includes('කාලගුණ')) return 'weather';
  if (lower.includes('market') || raw.includes('වෙළඳපොළ')) return 'market';
  return 'crop';
}

export default function NewsScreen() {
  const { t, language } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'market' | 'weather' | 'crop'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [dbArticles, setDbArticles] = useState<DbNewsArticle[]>([]);

  const fetchLiveNews = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('news_articles')
        .select('id, headline_si, headline_ta, headline_en, summary_si, summary_ta, summary_en, category, source, published_ago, published_at, created_at')
        .order('published_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .limit(30);

      if (!error && Array.isArray(data) && data.length > 0) {
        setDbArticles(data as DbNewsArticle[]);
      }
    } catch {
      // Fall back to cached/static items silently when offline
    }
  }, []);

  useEffect(() => {
    fetchLiveNews();
  }, [fetchLiveNews]);

  const getFallbackNews = (): NewsItem[] => {
    if (language === 'si') {
      return [
        {
          id: 'fallback-1',
          title: 'නුවරඑළිය සහ දඹුල්ල අස්වනු නෙලීම ඉහළ යයි - පිටකොටුව තොග මිල පහළට',
          summary: 'මෙම සතියේ නුවරඑළිය කැරට් සහ බෝංචි අස්වැන්න සැලකිය යුතු ලෙස ඉහළ ගොස් ඇත.',
          category: 'market',
          date: '2026-12-10',
          source: 'HARTI වෙළඳපොළ වාර්තාව',
          urgent: true,
        },
      ];
    }
    if (language === 'ta') {
      return [
        {
          id: 'fallback-1',
          title: 'நுவரெலியா & தம்புள்ளை அறுவடை அதிகரிப்பு - புறக்கோட்டை மொத்த விலை சரிவு',
          summary: 'இந்த வாரம் நுவரெலியா கேரட் மற்றும் பீன்ஸ் விளைச்சல் கணிசமாக அதிகரித்துள்ளது.',
          category: 'market',
          date: '2026-12-10',
          source: 'HARTI சந்தை அறிக்கை',
          urgent: true,
        },
      ];
    }
    return [
      {
        id: 'fallback-1',
        title: 'Nuwara Eliya & Dambulla Harvest Updates',
        summary: 'Live Sri Lankan agricultural news will appear here once connected.',
        category: 'market',
        date: '2026-12-10',
        source: 'Lanka Price',
      },
    ];
  };

  const mappedNews: NewsItem[] =
    dbArticles.length > 0
      ? dbArticles.map((row) => {
          const title =
            language === 'si'
              ? row.headline_si || row.headline_en
              : language === 'ta'
              ? row.headline_ta || row.headline_en
              : row.headline_en;
          const summary =
            language === 'si'
              ? row.summary_si || row.summary_en
              : language === 'ta'
              ? row.summary_ta || row.summary_en
              : row.summary_en;
          const dateStr = (row.published_at || row.created_at || '').slice(0, 10) || row.published_ago;
          return {
            id: String(row.id),
            title,
            summary,
            category: normalizeCategory(row.category),
            date: dateStr,
            source: row.source,
          };
        })
      : getFallbackNews();

  const newsItems = mappedNews.filter(
    (item) => selectedCategory === 'all' || item.category === selectedCategory
  );

  const categories: { key: 'all' | 'market' | 'weather' | 'crop'; labelKey: string }[] = [
    { key: 'all', labelKey: 'categoryAll' },
    { key: 'market', labelKey: 'categoryMarket' },
    { key: 'weather', labelKey: 'categoryWeather' },
    { key: 'crop', labelKey: 'categoryCrop' },
  ];

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLiveNews();
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Text style={styles.heading}>{t('newsTitle')}</Text>
      <Text style={styles.subheading}>{t('newsSubtitle')}</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsContainer}
      >
        {categories.map((cat) => {
          const isActive = selectedCategory === cat.key;
          return (
            <Pressable
              key={cat.key}
              hitSlop={4}
              onPress={() => setSelectedCategory(cat.key)}
              style={({ pressed }) => [styles.pill, isActive && styles.pillActive, pressed && styles.pillPressed]}
            >
              <Text style={[styles.pillText, isActive && styles.pillTextActive]}>
                {t(cat.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionHeader title={t('latestNews')} style={styles.sectionHeader} />

      {newsItems.map((item) => (
        <NewsCard key={item.id} item={item} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: theme.colors.eerieBlack,
    marginTop: theme.spacing.xs,
  },
  subheading: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: theme.colors.sonicSilver,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  pillsContainer: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  pill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.cultured,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pillActive: {
    backgroundColor: theme.colors.salmonPink,
    borderColor: theme.colors.salmonPink,
  },
  pillPressed: {
    opacity: 0.85,
  },
  pillText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: theme.colors.davysGray,
  },
  pillTextActive: {
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.white,
  },
  sectionHeader: {
    marginBottom: theme.spacing.md,
  },
});
