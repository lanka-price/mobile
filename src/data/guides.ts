import data from './guides.json';
import type { Words } from './fieldCases';
import { cropLabel } from './lessons';

export const STAGES = ['prepare', 'plant', 'feed', 'water', 'care', 'pest', 'harvest'] as const;
export type Stage = (typeof STAGES)[number];

export type GuideCard = {
  stage: Stage;
  title: Words;
  /** What the farmer sees on the plant; only on pest and disease cards. */
  look?: Words;
  points: Words[];
  /** Key in GUIDE_PICTURES. */
  pic?: string;
};

export type Guide = {
  /** Crop key, or t + number for a general subject. */
  id: string;
  cover?: string;
  cards: GuideCard[];
  sources: { name: Words; url: string }[];
  credits: { text: string; url: string }[];
};

/** Short guides written from the official documents; they ship in the app so they open without a connection. */
export const GUIDES = data as unknown as Guide[];

const TOPIC_NAMES: Record<string, Words> = {
  't10.3': { en: 'Know and protect your soil', si: 'ඔබේ පස හඳුනාගෙන රැකගන්න', ta: 'உங்கள் மண்ணை அறிந்து பாதுகாத்தல்' },
  't10.7': { en: 'Watering without waste', si: 'වතුර අරපරිස්සමෙන් දෙන හැටි', ta: 'நீரைச் சிக்கனமாகப் பாய்ச்சுதல்' },
  't10.8': { en: 'Fertiliser and compost', si: 'පොහොර සහ බෝගයට ඕන පෝෂණය', ta: 'உரமும் பயிருக்குத் தேவையான சத்தும்' },
  't10.9': { en: 'Pests, diseases and weeds', si: 'පළිබෝධ, රෝග සහ වල් පැළ පාලනය', ta: 'பூச்சி, நோய், களை கட்டுப்பாடு' },
  't10.6': { en: 'Raising good seedlings', si: 'හොඳ තවානක් හදන හැටි', ta: 'நல்ல நாற்றுமேடை அமைத்தல்' },
  't10.5': { en: 'Preparing the land', si: 'වගාවට බිම සකස් කිරීම', ta: 'பயிருக்கு நிலத்தைத் தயார் செய்தல்' },
  't10.2': { en: 'Weather and the crop', si: 'කාලගුණය බෝගයට බලපාන හැටි', ta: 'வானிலை பயிரைப் பாதிக்கும் விதம்' },
  't11.4': { en: 'Keeping the harvest from waste', si: 'අස්වැන්න නාස්ති නොවී තියාගැනීම', ta: 'அறுவடை வீணாகாமல் காத்தல்' },
  't11.1': { en: 'Seeds, cuttings and grafting', si: 'බීජ, දඬු කැබලි සහ බද්ධ පැළ', ta: 'விதை, தண்டுத் துண்டு, ஒட்டுக் கன்று' },
  't11.3': { en: 'Crop rotation and mixed crops', si: 'බෝග මාරුව සහ මිශ්‍ර වගාව', ta: 'பயிர் சுழற்சியும் கலப்புப் பயிரும்' },
  't11.2': { en: 'Polytunnels and net houses', si: 'පොලිතින් ගෘහ සහ ආවරණ යට වගාව', ta: 'பசுமைக் குடிலில் பயிரிடுதல்' },
  't11.7': { en: 'Drying and storing', si: 'අස්වැන්න වියළීම සහ කල් තබාගැනීම', ta: 'விளைச்சலை உலர்த்தி நீண்ட நாள் வைத்தல்' },
  't11.9': { en: 'Packing and labels', si: 'ඇසුරුම් කිරීම සහ ලේබල් දැමීම', ta: 'பொதியிடலும் லேபல் ஒட்டுதலும்' },
  't11.10': { en: 'Quality that buyers check', si: 'ගැනුම්කරුවන් බලන ගුණාත්මකභාවය', ta: 'வாங்குபவர்கள் பார்க்கும் தரம்' },
};

export const isTopic = (guide: Guide) => guide.id in TOPIC_NAMES;
export const CROP_GUIDES = GUIDES.filter((guide) => !isTopic(guide));
/** Most useful in the field first. */
export const TOPIC_GUIDES = Object.keys(TOPIC_NAMES).flatMap((id) => GUIDES.find((guide) => guide.id === id) ?? []);

export function guideName(guide: Guide, language: 'en' | 'si' | 'ta'): string {
  return TOPIC_NAMES[guide.id]?.[language] ?? cropLabel(guide.id, language).name;
}
