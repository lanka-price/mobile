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

export const VOICE: Record<'si' | 'ta' | 'en', string> = { si: 'si-LK', ta: 'ta-LK', en: 'en-US' };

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

const SCHOOL_GOALS = /^[\s\S]{0,200}?(?:මෙම (?:පාඩම|ඒකකය)|இந்த அத்தியாய)[\s\S]{0,1600}?(?:නිපුණතා[^\n.]{0,40}|(?:இயலுமாகும்|முடியும்))\s*\.?\s*/;
const ONLY_GOALS = /^[\s\S]{0,200}?මෙම පාඩම[^\n]*\n(?:\s*[•●][^\n]*(?:\n|$))+$/;
const GLOSSARY_HEADING = /^\s*(?:පාරිභාෂික\s*ශබ්ද\S*|கலைச்\s*சொற்கள்)\s*\n/;
/** The web page's tab names, copied between the pest name and its text. */
const PAGE_TABS = /^([^\n]+\n)(?:[^\n]{1,40}\n){2,8}PDF\n/;

/** Lesson text without the classroom goals, the repeated glossary heading and web page menus. */
export function farmerText(content: string): string {
  return content.replace(SCHOOL_GOALS, '').replace(ONLY_GOALS, '').replace(GLOSSARY_HEADING, '').replace(PAGE_TABS, '$1').trim();
}

/** Department guides come first, the school textbook after them. */
export function farmerChunks(chunks: LessonDetail['chunks']): LessonDetail['chunks'] {
  const fromSchoolBook = (chunk: { source_url: string }) => Number(/edupub\.gov\.lk/i.test(chunk.source_url ?? ''));
  return chunks
    .map((chunk) => ({ ...chunk, content: farmerText(chunk.content) }))
    .filter((chunk) => chunk.content && !/lorem ipsum/i.test(chunk.content))
    .sort((a, b) => fromSchoolBook(a) - fromSchoolBook(b));
}

/** Teachers' guides are left out, and so are lessons the server sends in another language as a fallback. */
export async function fetchLessons(track: LessonTrack, language: string): Promise<LessonSummary[]> {
  const params = new URLSearchParams({ track, language });
  const body = await getJson<{ lessons: LessonSummary[] }>(`/api/ai/lessons/v2?${params}`);
  return (body.lessons ?? []).filter((lesson) => lesson.level !== 'advanced' && lesson.id.endsWith(`.${language}`));
}

export async function fetchLessonDetail(id: string): Promise<LessonDetail> {
  const detail = await getJson<LessonDetail>(`/api/ai/lessons/v2/${encodeURIComponent(id)}`);
  return { ...detail, chunks: farmerChunks(detail.chunks) };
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

/** Plain names for the reading list, most useful in the field first. Keys are grade.chapter from the lesson id. */
const READING_TITLES: Record<string, { si: string; ta: string }> = {
  '10.03': { si: 'ඔබේ පස හඳුනාගෙන රැකගන්න', ta: 'உங்கள் மண்ணை அறிந்து பாதுகாத்தல்' },
  '10.07': { si: 'වතුර අරපරිස්සමෙන් දෙන හැටි', ta: 'நீரைச் சிக்கனமாகப் பாய்ச்சுதல்' },
  '10.08': { si: 'පොහොර සහ බෝගයට ඕන පෝෂණය', ta: 'உரமும் பயிருக்குத் தேவையான சத்தும்' },
  '10.09': { si: 'පළිබෝධ, රෝග සහ වල් පැළ පාලනය', ta: 'பூச்சி, நோய், களை கட்டுப்பாடு' },
  '10.06': { si: 'හොඳ තවානක් හදන හැටි', ta: 'நல்ல நாற்றுமேடை அமைத்தல்' },
  '10.05': { si: 'වගාවට බිම සකස් කිරීම', ta: 'பயிருக்கு நிலத்தைத் தயார் செய்தல்' },
  '10.02': { si: 'කාලගුණය බෝගයට බලපාන හැටි', ta: 'வானிலை பயிரைப் பாதிக்கும் விதம்' },
  '11.04': { si: 'අස්වැන්න නාස්ති නොවී තියාගැනීම', ta: 'அறுவடை வீணாகாமல் காத்தல்' },
  '11.01': { si: 'බීජ, දඬු කැබලි සහ බද්ධ පැළ', ta: 'விதை, தண்டுத் துண்டு, ஒட்டுக் கன்று' },
  '11.03': { si: 'බෝග මාරුව සහ මිශ්‍ර වගාව', ta: 'பயிர் சுழற்சியும் கலப்புப் பயிரும்' },
  '11.02': { si: 'පොලිතින් ගෘහ සහ ආවරණ යට වගාව', ta: 'பசுமைக் குடிலில் பயிரிடுதல்' },
  '11.07': { si: 'අස්වැන්න වියළීම සහ කල් තබාගැනීම', ta: 'விளைச்சலை உலர்த்தி நீண்ட நாள் வைத்தல்' },
  '11.09': { si: 'ඇසුරුම් කිරීම සහ ලේබල් දැමීම', ta: 'பொதியிடலும் லேபல் ஒட்டுதலும்' },
  '11.10': { si: 'ගැනුම්කරුවන් බලන ගුණාත්මකභාවය', ta: 'வாங்குபவர்கள் பார்க்கும் தரம்' },
  '11.06': { si: 'ආහාර නරක් වෙන හේතු', ta: 'உணவு பழுதாவதற்கான காரணங்கள்' },
  '10.04': { si: 'බෝග වර්ග', ta: 'பயிர் வகைகள்' },
  '10.01': { si: 'ලංකාවේ ගොවිතැන සහ ආර්ථිකය', ta: 'இலங்கை விவசாயமும் பொருளாதாரமும்' },
  '11.05': { si: 'පවුලේ පෝෂණය', ta: 'குடும்பத்தின் ஊட்டச்சத்து' },
};
const READING_ORDER = Object.keys(READING_TITLES);

function readingKey(id: string): string {
  return id.split('.').slice(2, 4).join('.');
}

export function sortReading(lessons: LessonSummary[]): LessonSummary[] {
  const rank = (lesson: LessonSummary) => (READING_ORDER.indexOf(readingKey(lesson.id)) + 1) || READING_ORDER.length + 1;
  return [...lessons].sort((a, b) => rank(a) - rank(b));
}

/** What the farmer sees as the name, never the school book or file name the text came from. */
export function lessonName(lesson: { id: string; title: string; crop?: string }, language: 'en' | 'si' | 'ta'): string {
  if (lesson.crop) return cropLabel(lesson.crop, language).name;
  return (language === 'en' ? undefined : READING_TITLES[readingKey(lesson.id)]?.[language]) ?? lesson.title;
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
