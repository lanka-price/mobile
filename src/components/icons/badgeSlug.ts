import { BADGE_XML } from './badgeXml';

const ALIASES: Array<{ match: RegExp; slug: string }> = [
  { match: /\bsweet\s*potato(es)?\b/i, slug: 'vegetables' },
  { match: /\btomato(es)?\b/i, slug: 'tomato' },
  { match: /\bcarrot\b/i, slug: 'carrot' },
  { match: /\bpotato(es)?\b/i, slug: 'potato' },
  { match: /\bbeans?\b/i, slug: 'beans' },
  { match: /\bcabbage\b|\bknol-?khol\b|\bkohlrabi\b/i, slug: 'cabbage' },
  { match: /\bbrinjals?\b|\beggplant\b/i, slug: 'brinjal' },
  { match: /\bcapsicum\b|\bbell pepper\b/i, slug: 'capsicum' },
  { match: /\bgreen\s*chill?i(es)?\b/i, slug: 'green-chilli' },
  { match: /\bdried\s*chill?i(es)?\b/i, slug: 'dried-chilli' },
  { match: /\bchill?i\b/i, slug: 'green-chilli' },
  { match: /\bbig\s*onions?\b/i, slug: 'big-onion' },
  { match: /\bred\s*onions?\b/i, slug: 'red-onion' },
  { match: /\bonion\b/i, slug: 'big-onion' },
  { match: /\bpumpkin\b/i, slug: 'pumpkin' },
  { match: /\bleeks?\b/i, slug: 'leeks' },
  { match: /\bcucumber\b|\bkekiri\b/i, slug: 'cucumber' },
  { match: /\bbeet\b/i, slug: 'beetroot' },
  { match: /\bsnake\s*gourd\b|\bpathola\b/i, slug: 'snake-gourd' },
  { match: /\bbitter\s*gourd\b|\bbitter\s*melon\b|\bkaravila\b/i, slug: 'bitter-gourd' },
  { match: /\bladies?\s*fingers?\b|\blady\s*finger\b|\bokra\b|\bbandakka\b/i, slug: 'ladies-fingers' },
  { match: /\bdrumstick?\b|\bmurunga\b|\bmoringa\b/i, slug: 'drumstick' },
  { match: /\bash\s*gourd\b|\bwinter\s*melon\b|\bwhite\s*gourd\b/i, slug: 'ash-gourd' },
  { match: /\blime\b|\blemon\b/i, slug: 'lime' },
  { match: /\bpapaw\b|\bpapaya\b/i, slug: 'papaya' },
  { match: /\bpineapple\b/i, slug: 'pineapple' },
  { match: /\bcoconut\b/i, slug: 'coconut' },
  { match: /\bbanana\b|\bplantains?\b|\bambun\b|\banamalu\b|\bkolikuttu\b|\bambul\b|\bseeni\b/i, slug: 'banana' },
  { match: /\bmango\b|\bbetti\b|\bkartha?kolomban\b|\bvilad\b|\bkohu\b/i, slug: 'mango' },
  { match: /\bwatermelon\b/i, slug: 'watermelon' },
  { match: /\borange\b/i, slug: 'orange' },
  { match: /\bmandarin\b/i, slug: 'mandarin' },
  { match: /\bguava\b/i, slug: 'guava' },
  { match: /\bavocado\b/i, slug: 'avocado' },
  { match: /\bpassion\b/i, slug: 'passion-fruit' },
  { match: /\bjack\s*fruit\b|\bjackfruit\b|\bkos\b/i, slug: 'jackfruit' },
  { match: /\bbread\s*fruit\b|\bbreadfruit\b|\bdel\b/i, slug: 'breadfruit' },
  { match: /\bpomegranate\b/i, slug: 'pomegranate' },
  { match: /\bgrapes\b/i, slug: 'grapes' },
  { match: /\b(wood|slime)\s*apple\b|\bwoodapple\b|\bdivul\b/i, slug: 'wood-apple' },
  { match: /\bambarella\b|\bamra\b|\bjune\s*plum\b/i, slug: 'ambarella' },
  { match: /\brambutan\b/i, slug: 'rambutan' },
  { match: /\bgreen\s*gram\b|\bmung\b/i, slug: 'green-gram' },
  { match: /\bcowpea\b|\bcow\s*pea\b/i, slug: 'cowpea' },
  { match: /\bground\s*nut\b|\bgroundnut\b|\bpeanut\b/i, slug: 'groundnut' },
  { match: /\bginger\b/i, slug: 'ginger' },
  { match: /\bmaize\b|\bcorn\b/i, slug: 'maize' },
  { match: /\beggs?\b/i, slug: 'eggs' },
  { match: /\bchicken\b|\bbroiler\b/i, slug: 'chicken' },
  { match: /\bnadu\b/i, slug: 'nadu-rice' },
  { match: /\brice\b|\braw\b.*\b(red|white)\b|\bpaddy\b|\bsamba\b|\bkekulu\b/i, slug: 'rice' },
  { match: /\blentil\b|\bdhal\b|\bdal\b/i, slug: 'red-lentils' },
  { match: /\bgarlic\b/i, slug: 'garlic' },
  { match: /\bmanioc\b|\bcassava\b/i, slug: 'cassava' },
  { match: /\btuna\b/i, slug: 'tuna' },
  { match: /\bprawns?\b|\bshrimps?\b/i, slug: 'prawn' },
  { match: /\bcrab\b/i, slug: 'crab' },
  { match: /\bsardinella\b|\bsardine\b/i, slug: 'sardinella' },
  { match: /\bdried\s*fish\b|\bdried\s*sprats\b|\bsprats\b.*\bimported\b|\bkatta\b/i, slug: 'dried-fish' },
  { match: /\bfish\b|\bsprats\b|\bthalapath\b|\bseafood\b/i, slug: 'seafood' },
  { match: /\bfruits?\b|\bapple\b/i, slug: 'fruits' },
  { match: /\bvegetables?\b|\bmukunuwenna\b|\bkankun\b|\bgotukola\b|\bradd?ish\b|\bluffa\b/i, slug: 'vegetables' },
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
