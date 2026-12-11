import { supabase } from '../utils/supabase';

export type Article = {
  id: number;
  headline_si: string | null;
  headline_ta: string | null;
  headline_en: string | null;
  summary_si: string | null;
  summary_ta: string | null;
  summary_en: string | null;
  category: string | null;
  source: string | null;
  source_url: string | null;
  published_at: string | null;
  created_at: string | null;
};

export async function fetchArticles(): Promise<Article[]> {
  const { data, error } = await supabase
    .from('news_articles')
    .select(
      'id, headline_si, headline_ta, headline_en, summary_si, summary_ta, summary_en, category, source, source_url, published_at, created_at'
    )
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) throw new Error(error.message);
  return (data ?? []) as Article[];
}
