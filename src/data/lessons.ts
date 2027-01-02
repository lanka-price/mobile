import { readCache, writeCache } from './cache';

export const VOICE: Record<'si' | 'ta' | 'en', string> = { si: 'si-LK', ta: 'ta-LK', en: 'en-US' };

export async function readLessonProgress(): Promise<Record<string, true>> {
  return (await readCache<Record<string, true>>('lesson-progress')) ?? {};
}

export async function markLessonRead(id: string): Promise<Record<string, true>> {
  const current = await readLessonProgress();
  const next = { ...current, [id]: true as const };
  await writeCache('lesson-progress', next);
  return next;
}

export const CROP_LABELS: Record<string, { en: string; si: string; ta: string }> = {
  paddy: { en: 'Paddy', si: 'වී', ta: 'நெல்' },
  onion: { en: 'Onion', si: 'ලූනු', ta: 'வெங்காயம்' },
  beans: { en: 'Beans', si: 'බෝංචි', ta: 'பீன்ஸ்' },
  banana: { en: 'Banana', si: 'කෙසෙල්', ta: 'வாழை' },
  cassava: { en: 'Cassava', si: 'මඤ්ඤොක්කා', ta: 'மரவள்ளி' },
  mushroom: { en: 'Mushroom', si: 'හතු', ta: 'காளான்' },
  chilli: { en: 'Chilli', si: 'මිරිස්', ta: 'மிளகாய்' },
  brinjal: { en: 'Brinjal', si: 'වම්බටු', ta: 'கத்தரி' },
  cabbage: { en: 'Cabbage', si: 'ගෝවා', ta: 'முட்டைக்கோஸ்' },
  capsicum: { en: 'Capsicum', si: 'මාළු මිරිස්', ta: 'குடைமிளகாய்' },
  cinnamon: { en: 'Cinnamon', si: 'කුරුඳු', ta: 'கறுவா' },
  groundnut: { en: 'Groundnut', si: 'රටකජු', ta: 'நிலக்கடலை' },
  guava: { en: 'Guava', si: 'පේර', ta: 'கொய்யா' },
  microgreen: { en: 'Microgreens', si: 'ක්ෂුද්‍ර පලා', ta: 'மைக்ரோகீன்' },
  tomato: { en: 'Tomato', si: 'තක්කාලි', ta: 'தக்காளி' },
  potato: { en: 'Potato', si: 'අර්තාපල්', ta: 'உருளைக்கிழங்கு' },
  maize: { en: 'Maize', si: 'බඩ ඉරිඟු', ta: 'சோளம்' },
  coconut: { en: 'Coconut', si: 'පොල්', ta: 'தேங்காய்' },
  pumpkin: { en: 'Pumpkin', si: 'වට්ටක්කා', ta: 'பூசணி' },
  carrot: { en: 'Carrot', si: 'කැරට්', ta: 'கேரட்' },
  cucumber: { en: 'Cucumber', si: 'පිපිඤ්ඤා', ta: 'வெள்ளரி' },
  mango: { en: 'Mango', si: 'අඹ', ta: 'மாம்பழம்' },
  papaya: { en: 'Papaya', si: 'පැපොල්', ta: 'பப்பாளி' },
  pineapple: { en: 'Pineapple', si: 'අන්නාසි', ta: 'அன்னாசி' },
  livestock: { en: 'Livestock', si: 'පශු සම්පත්', ta: 'கால்நடை' },
  cardamom: { en: 'Cardamom', si: 'එනසාල්', ta: 'ஏலக்காய்' },
  pepper: { en: 'Pepper', si: 'ගම්මිරිස්', ta: 'மிளகு' },
  rubber: { en: 'Rubber', si: 'රබර්', ta: 'இறப்பர்' },
  sugarcane: { en: 'Sugarcane', si: 'උක්', ta: 'கரும்பு' },
  tea: { en: 'Tea', si: 'තේ', ta: 'தேயிலை' },
};

export function cropLabel(crop: string, language: 'en' | 'si' | 'ta'): { name: string } {
  return { name: CROP_LABELS[crop]?.[language] ?? crop.replace(/_/g, ' ') };
}
