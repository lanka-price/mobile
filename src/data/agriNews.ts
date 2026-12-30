import { readCache, writeCache } from './cache';

export type AgriNewsItem = {
  type: 'warning' | 'price' | 'content';
  title: string;
  summary: string;
  url?: string;
  issued_at: string;
};

const API = (process.env.EXPO_PUBLIC_INTELLIGENCE_API_URL ?? '').replace(/\/$/, '');

export async function fetchAgriNews(language: string, district?: string): Promise<AgriNewsItem[]> {
  if (!API) throw new Error('SERVICE_UNAVAILABLE');
  const params = new URLSearchParams({ language });
  if (district) params.set('district', district);
  const response = await fetch(`${API}/api/ai/news?${params}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = (await response.json()) as { items?: AgriNewsItem[] };
  const items = body.items ?? [];
  await writeCache(`agri-news:${language}`, items);
  return items;
}

export async function readCachedAgriNews(language: string): Promise<AgriNewsItem[] | null> {
  return readCache<AgriNewsItem[]>(`agri-news:${language}`);
}
