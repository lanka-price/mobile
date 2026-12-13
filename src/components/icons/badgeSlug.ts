import { BADGE_XML } from './badgeXml';

const ALIASES: Array<{ match: RegExp; slug: string }> = [
  { match: /\btomato\b/i, slug: 'tomato' },
  { match: /\bcarrot\b/i, slug: 'carrot' },
  { match: /\bpotato\b/i, slug: 'potato' },
  { match: /\bbeans?\b/i, slug: 'beans' },
  { match: /\bcabbage\b|\bknolkhol\b|\bkohlrabi\b/i, slug: 'cabbage' },
  { match: /\bbrinjal\b|\beggplant\b/i, slug: 'brinjal' },
  { match: /\bcapsicum\b|\bbell pepper\b/i, slug: 'capsicum' },
  { match: /\bgreen\s*chill?i\b/i, slug: 'green-chilli' },
  { match: /\bdried\s*chill?i\b/i, slug: 'dried-chilli' },
  { match: /\bbig\s*onion\b/i, slug: 'big-onion' },
  { match: /\bred\s*onion\b/i, slug: 'red-onion' },
  { match: /\bonion\b/i, slug: 'big-onion' },
  { match: /\bpumpkin\b/i, slug: 'pumpkin' },
  { match: /\bleeks?\b/i, slug: 'leeks' },
  { match: /\bcucumber\b/i, slug: 'cucumber' },
  { match: /\bbeet\b/i, slug: 'beetroot' },
  { match: /\blime\b|\blemon\b/i, slug: 'lime' },
  { match: /\bpapaw\b|\bpapaya\b/i, slug: 'papaya' },
  { match: /\bpineapple\b/i, slug: 'pineapple' },
  { match: /\bcoconut\b/i, slug: 'coconut' },
  { match: /\bbanana\b|\bplantain\b/i, slug: 'banana' },
  { match: /\bmango\b/i, slug: 'mango' },
  { match: /\bwatermelon\b/i, slug: 'watermelon' },
  { match: /\bnadu\b.*\brice\b|\brice\b.*\bnadu\b/i, slug: 'nadu-rice' },
  { match: /\brice\b|\bpaddy\b|\bsamba\b|\bkekulu\b/i, slug: 'rice' },
  { match: /\blentil\b|\bdhal\b|\bdal\b/i, slug: 'red-lentils' },
  { match: /\bgarlic\b/i, slug: 'garlic' },
  { match: /\bmanioc\b|\bcassava\b/i, slug: 'cassava' },
  { match: /\btuna\b/i, slug: 'tuna' },
  { match: /\bprawn\b|\bshrimp\b/i, slug: 'prawn' },
  { match: /\bcrab\b/i, slug: 'crab' },
  { match: /\bsardinella\b|\bsardine\b/i, slug: 'sardinella' },
  { match: /\bdried\s*fish\b/i, slug: 'dried-fish' },
  { match: /\bfish\b|\bseafood\b/i, slug: 'seafood' },
  { match: /\bfruit\b/i, slug: 'fruits' },
  { match: /\bvegetable\b/i, slug: 'vegetables' },
];

/** Maps a commodity display name to an official badge slug from the design pack. */
export function resolveBadgeSlug(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'other-products';
  for (const rule of ALIASES) {
    if (rule.match.test(trimmed)) return rule.slug;
  }
  const key = trimmed.toLowerCase().replace(/\s+/g, '-');
  if (BADGE_XML[key]) return key;
  return 'other-products';
}
