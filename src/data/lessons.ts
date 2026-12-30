import { readCache, writeCache } from './cache';

export type LessonTrack = 'crop' | 'topic';
export type LessonLevel = 'basic' | 'advanced';

export type LessonSummary = {
  id: string;
  track: LessonTrack;
  title: string;
  summary: string;
  source_count: number;
  level: LessonLevel;
  crop?: string;
  topic?: string;
  grade?: 10 | 11;
  chapter?: number;
};

export type LessonDetail = {
  id: string;
  track: LessonTrack;
  title: string;
  level: LessonLevel;
  language: 'si' | 'ta' | 'en';
  crop?: string;
  topic?: string;
  grade?: 10 | 11;
  chapter?: number;
  chunks: Array<{ content: string; source_url: string }>;
};

const API = (process.env.EXPO_PUBLIC_INTELLIGENCE_API_URL ?? '').replace(/\/$/, '');

async function getJson<T>(path: string): Promise<T> {
  if (!API) throw new Error('SERVICE_UNAVAILABLE');
  const response = await fetch(`${API}${path}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}

export async function fetchLessons(track: LessonTrack, language: string, crop?: string): Promise<LessonSummary[]> {
  const params = new URLSearchParams({ track, language });
  if (crop) params.set('crop', crop);
  const body = await getJson<{ lessons: LessonSummary[] }>(`/api/ai/lessons/v2?${params}`);
  return body.lessons ?? [];
}

export async function fetchLessonDetail(id: string): Promise<LessonDetail> {
  return getJson<LessonDetail>(`/api/ai/lessons/v2/${encodeURIComponent(id)}`);
}

export async function saveLessonOffline(detail: LessonDetail): Promise<void> {
  await writeCache(`lesson:${detail.id}`, detail);
}

export async function readOfflineLesson(id: string): Promise<LessonDetail | null> {
  return readCache<LessonDetail>(`lesson:${id}`);
}

export async function readLessonProgress(): Promise<Record<string, true>> {
  return (await readCache<Record<string, true>>('lesson-progress')) ?? {};
}

export async function markLessonRead(id: string): Promise<Record<string, true>> {
  const current = await readLessonProgress();
  const next = { ...current, [id]: true as const };
  await writeCache('lesson-progress', next);
  return next;
}

export const CROP_LABELS: Record<string, { emoji: string; en: string; si: string; ta: string }> = {
  paddy: { emoji: '🌾', en: 'Paddy', si: 'වී', ta: 'நெல்' },
  onion: { emoji: '🧅', en: 'Onion', si: 'ලූනු', ta: 'வெங்காயம்' },
  beans: { emoji: '🫘', en: 'Beans', si: 'බෝංචි', ta: 'பீன்ஸ்' },
  banana: { emoji: '🍌', en: 'Banana', si: 'කෙසෙල්', ta: 'வாழை' },
  cassava: { emoji: '🥔', en: 'Cassava', si: 'මඤ්ඤොක්කා', ta: 'மரவள்ளி' },
  mushroom: { emoji: '🍄', en: 'Mushroom', si: 'හතු', ta: 'காளான்' },
  chilli: { emoji: '🌶️', en: 'Chilli', si: 'මිරිස්', ta: 'மிளகாய்' },
  brinjal: { emoji: '🍆', en: 'Brinjal', si: 'වම්බටු', ta: 'கத்தரி' },
  cabbage: { emoji: '🥬', en: 'Cabbage', si: 'ගෝවා', ta: 'முட்டைக்கோஸ்' },
  capsicum: { emoji: '🫑', en: 'Capsicum', si: 'මාළු මිරිස්', ta: 'குடைமிளகாய்' },
  cinnamon: { emoji: '🪵', en: 'Cinnamon', si: 'කුරුඳු', ta: 'கறுவா' },
  groundnut: { emoji: '🥜', en: 'Groundnut', si: 'රටකජු', ta: 'நிலக்கடலை' },
  guava: { emoji: '🍈', en: 'Guava', si: 'පේර', ta: 'கொய்யா' },
  microgreen: { emoji: '🌱', en: 'Microgreens', si: 'ක්ෂුද්‍ර පලා', ta: 'மைக்ரோகீன்' },
  tomato: { emoji: '🍅', en: 'Tomato', si: 'තක්කාලි', ta: 'தக்காளி' },
  potato: { emoji: '🥔', en: 'Potato', si: 'අර්තාපල්', ta: 'உருளைக்கிழங்கு' },
  maize: { emoji: '🌽', en: 'Maize', si: 'බඩ ඉරිඟු', ta: 'சோளம்' },
  coconut: { emoji: '🥥', en: 'Coconut', si: 'පොල්', ta: 'தேங்காய்' },
  pumpkin: { emoji: '🎃', en: 'Pumpkin', si: 'වට්ටක්කා', ta: 'பூசணி' },
  carrot: { emoji: '🥕', en: 'Carrot', si: 'කැරට්', ta: 'கேரட்' },
  cucumber: { emoji: '🥒', en: 'Cucumber', si: 'පිපිඤ්ඤා', ta: 'வெள்ளரி' },
  mango: { emoji: '🥭', en: 'Mango', si: 'අඹ', ta: 'மாம்பழம்' },
  papaya: { emoji: '🧡', en: 'Papaya', si: 'පැපොල්', ta: 'பப்பாளி' },
  pineapple: { emoji: '🍍', en: 'Pineapple', si: 'අන්නාසි', ta: 'அன்னாசி' },
  livestock: { emoji: '🐄', en: 'Livestock', si: 'පශු සම්පත්', ta: 'கால்நடை' },
  cardamom: { emoji: '🌿', en: 'Cardamom', si: 'එනසාල්', ta: 'ஏலக்காய்' },
  pepper: { emoji: '⚫', en: 'Pepper', si: 'ගම්මිරිස්', ta: 'மிளகு' },
  rubber: { emoji: '🌳', en: 'Rubber', si: 'රබර්', ta: 'இறப்பர்' },
  sugarcane: { emoji: '🎋', en: 'Sugarcane', si: 'උක්', ta: 'கரும்பு' },
  tea: { emoji: '🍵', en: 'Tea', si: 'තේ', ta: 'தேயிலை' },
};

export function cropLabel(crop: string, language: 'en' | 'si' | 'ta'): { emoji: string; name: string } {
  const known = CROP_LABELS[crop];
  if (known) return { emoji: known.emoji, name: known[language] };
  return { emoji: '🌱', name: crop.replace(/_/g, ' ') };
}
