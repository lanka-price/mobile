export type Words = { en: string; si: string; ta: string };

export type FieldStep = {
  ask: Words;
  options: Array<{ text: Words; best?: true }>;
  why: Words;
  /** Key in GUIDE_PICTURES, shown with the explanation. */
  pic?: string;
};

export type FieldCase = {
  id: string;
  /** English crop name used for the badge and the crop_ translation key. */
  crop?: string;
  /** Key in GUIDE_PICTURES, shown with the story. */
  pic?: string;
  title: Words;
  scene: Words;
  steps: FieldStep[];
  todo: Words[];
  source?: { name: Words; url?: string };
  /** Official Department of Agriculture channels only. All are in Sinhala. */
  video?: { url: string; title: string; duration: number };
  /** The case is about prices, so it leads to the Prices tab instead of crop help. */
  prices?: true;
};

const SAFE: Words = {
  en: 'Department of Agriculture, SAFE project field guide',
  si: 'කෘෂිකර්ම දෙපාර්තමේන්තුව, SAFE ව්‍යාපෘති ක්ෂේත්‍ර උපදෙස්',
  ta: 'விவசாயத் திணைக்களம், SAFE திட்ட வழிகாட்டி',
};

// shortcut: the cases ship inside the app, move them to the server when they change more often than releases.
export const FIELD_CASES: FieldCase[] = [
  {
    id: 'case.tomato-wilt',
    crop: 'Tomato',
    title: { en: 'Tomato plants wilt suddenly', si: 'තක්කාලි ගස් එකපාරටම මැලවෙනවා', ta: 'தக்காளிச் செடிகள் திடீரென வாடுகின்றன' },
    scene: {
      en: 'Last week one or two branches drooped. Today the whole plant is down, and it does not recover.',
      si: 'ගිය සතියේ අතු එකක් දෙකක් මැලවුණා. අද මුළු ගසම මැලවිලා, ආයෙත් නැගිටින්නේ නැහැ.',
      ta: 'கடந்த வாரம் ஒன்றிரண்டு கிளைகள் வாடின. இன்று முழுச் செடியும் வாடிவிட்டது, மீளவில்லை.',
    },
    steps: [
      {
        ask: { en: 'How would you find out what it is?', si: 'මේ මොකක්ද කියලා ඔබ හොයාගන්නේ කොහොමද?', ta: 'இது என்னவென்று எப்படிக் கண்டுபிடிப்பீர்கள்?' },
        options: [
          { text: { en: 'Give more water and wait', si: 'වතුර වැඩිපුර දාලා බලනවා', ta: 'அதிக நீர் ஊற்றிப் பார்ப்பேன்' } },
          { text: { en: 'Cut the stem and stand it in clear water', si: 'කඳ කපලා පිරිසිදු වතුර වීදුරුවක තියනවා', ta: 'தண்டை வெட்டி தெளிந்த நீரில் வைப்பேன்' }, best: true },
          { text: { en: 'Add fertiliser', si: 'පොහොර දානවා', ta: 'உரம் இடுவேன்' } },
        ],
        why: {
          en: 'If a white, milky ooze comes out of the cut stem, it is bacterial wilt. The inside of the stem is also brown.',
          si: 'කපපු තැනින් සුදු පාට දියරයක් වතුරට එනවා නම්, ඒ බැක්ටීරියා හිටු මැරීම. කඳ ඇතුළත් දුඹුරු පාටයි.',
          ta: 'வெட்டிய இடத்திலிருந்து வெள்ளை நிறக் கசிவு வந்தால் அது பாக்டீரியா வாடல் நோய். தண்டின் உட்புறமும் பழுப்பாக இருக்கும்.',
        },
        pic: '007a6a10c2',
      },
      {
        ask: { en: 'White ooze came out. What now?', si: 'සුදු දියරය ආවා. දැන් මොකද කරන්නේ?', ta: 'வெள்ளைக் கசிவு வந்தது. இப்போது என்ன செய்வீர்கள்?' },
        options: [
          { text: { en: 'Spray a strong chemical', si: 'සැර බෙහෙතක් ගහනවා', ta: 'வலுவான மருந்து தெளிப்பேன்' } },
          { text: { en: 'Leave it, the others look fine', si: 'අනිත් ගස් හොඳයි, ඒක එහෙම තියනවා', ta: 'மற்றவை நன்றாக உள்ளன, விட்டுவிடுவேன்' } },
          { text: { en: 'Pull it out, destroy it, and keep water from flowing on from that spot', si: 'ගස ගලවලා විනාශ කරලා, එතනින් අනිත් ගස්වලට වතුර ගලන එක නවත්වනවා', ta: 'செடியைப் பிடுங்கி அழித்து, அங்கிருந்து நீர் மற்றச் செடிகளுக்குப் பாயாமல் தடுப்பேன்' }, best: true },
        ],
        why: {
          en: 'No chemical is recommended for this disease, so spraying only costs you money. Water running from the sick spot can carry it to healthy plants.',
          si: 'මේ රෝගයට නිර්දේශිත රසායනිකයක් නැහැ. බෙහෙත් ගැහුවොත් වියදම විතරයි. ලෙඩ තැනින් ගලන වතුරෙන් හොඳ ගස්වලටත් රෝගය යන්න පුළුවන්.',
          ta: 'இந்நோய்க்குப் பரிந்துரைக்கப்பட்ட மருந்து இல்லை, தெளிப்பது வீண் செலவு. நோயுற்ற இடத்திலிருந்து பாயும் நீர் நல்ல செடிகளுக்கும் நோயைக் கொண்டு செல்லலாம்.',
        },
      },
    ],
    todo: [
      { en: 'Walk the field and mark every drooping plant.', si: 'වගාව පුරා ඇවිදලා මැලවෙන ගස් සලකුණු කරන්න.', ta: 'வயலைச் சுற்றி வந்து வாடும் செடிகளைக் குறியிடுங்கள்.' },
      { en: 'Do not grow on land that had this disease for at least 3 years.', si: 'රෝගය තිබුණු බිම අඩුම තරමේ අවුරුදු 3ක් මේ වගාවට ගන්න එපා.', ta: 'நோய் இருந்த நிலத்தைக் குறைந்தது 3 ஆண்டுகள் இப்பயிருக்குப் பயன்படுத்த வேண்டாம்.' },
      { en: 'Ask your agriculture instructor about grafted seedlings that stand up to wilt.', si: 'හිටු මැරීමට ඔරොත්තු දෙන බද්ධ පැළ ගැන කෘෂිකර්ම උපදේශකගෙන් අහන්න.', ta: 'வாடலைத் தாங்கும் ஒட்டுக் கன்றுகள் பற்றி விவசாயப் போதனாசிரியரிடம் கேளுங்கள்.' },
    ],
    source: { name: SAFE },
    video: { url: 'https://www.youtube.com/watch?v=zIHzQFfpqZQ', title: 'බැක්ටීරියා හිටුමැරීමට බද්ධ තක්කාලි පැළ | Krushi TV', duration: 103 },
  },
  {
    id: 'case.brinjal-borer',
    pic: 'd9aa765995',
    crop: 'Brinjal',
    title: { en: 'Brinjal shoot tips are drooping', si: 'වම්බටු කරටි මැලවිලා', ta: 'கத்தரிக் குருத்துகள் வாடுகின்றன' },
    scene: {
      en: 'The plants look healthy, but the young tips hang down. Just below one of them you see a hole as small as a dot.',
      si: 'ගස් හොඳට තියෙනවා, ඒත් ළපටි කරටි එල්ලිලා. ඊට ටිකක් පහළින් තිතක් වගේ පොඩි සිදුරක් පේනවා.',
      ta: 'செடிகள் நன்றாக உள்ளன, ஆனால் இளம் குருத்துகள் தொங்குகின்றன. அதற்குச் சற்றுக் கீழே புள்ளி போன்ற சிறு துளை தெரிகிறது.',
    },
    steps: [
      {
        ask: { en: 'What is behind it?', si: 'මේකට හේතුව මොකක්ද?', ta: 'இதற்குக் காரணம் என்ன?' },
        options: [
          { text: { en: 'A caterpillar inside the shoot', si: 'රිකිල්ල ඇතුළේ ඉන්න පණුවෙක්', ta: 'குருத்தின் உள்ளே இருக்கும் புழு' }, best: true },
          { text: { en: 'Not enough water', si: 'වතුර මදි', ta: 'நீர் போதாது' } },
          { text: { en: 'Not enough fertiliser', si: 'පොහොර මදි', ta: 'உரம் போதாது' } },
        ],
        why: {
          en: 'This is the shoot and fruit borer. It eats inside the shoot first, then goes into the fruit. The hole may be packed with black droppings.',
          si: 'මේ කරටි හා ගෙඩි විදින්නා. රිකිලි ඇතුළෙත් ගෙඩි ඇතුළෙත් ඉඳගෙන කනවා. සිදුර කළු පාට අපද්‍රව්‍යවලින් පිරිලා තියෙන්නත් පුළුවන්.',
          ta: 'இது குருத்து மற்றும் காய் துளைப்பான். குருத்துக்குள்ளும் காய்க்குள்ளும் இருந்து உண்ணும். துளை கருநிறக் கழிவால் நிரம்பியிருக்கலாம்.',
        },
      },
      {
        ask: { en: 'Where do you cut?', si: 'කපන්නේ කොතනින්ද?', ta: 'எங்கே வெட்டுவீர்கள்?' },
        options: [
          { text: { en: 'Only the drooping tip', si: 'මැලවුණු කරටිය විතරයි', ta: 'வாடிய நுனியை மட்டும்' } },
          { text: { en: 'An inch below where it droops, then destroy it', si: 'මැලවුණු තැනින් අඟලක් පහළින් කපලා විනාශ කරනවා', ta: 'வாடிய இடத்திலிருந்து ஒரு அங்குலம் கீழே வெட்டி அழிப்பேன்' }, best: true },
          { text: { en: 'I would wait for the fruit', si: 'ගෙඩි එනකම් බලනවා', ta: 'காய் வரும் வரை காத்திருப்பேன்' } },
        ],
        why: {
          en: 'The caterpillar sits lower than the wilted part. Cut too high and it stays in the plant. Destroy damaged fruit too.',
          si: 'පණුවා ඉන්නේ මැලවුණු කොටසට වඩා පහළින් වෙන්න පුළුවන්. උඩින් කැපුවොත් පණුවා ගසේම ඉතුරු වෙනවා. හානි වුණු ගෙඩිත් විනාශ කරන්න.',
          ta: 'புழு வாடிய பகுதிக்குக் கீழே இருக்கலாம். மேலே வெட்டினால் அது செடியிலேயே தங்கிவிடும். சேதமடைந்த காய்களையும் அழியுங்கள்.',
        },
      },
    ],
    todo: [
      { en: 'Cut and destroy drooping shoots each time you walk the field.', si: 'වගාවට යන හැම වෙලාවකම මැලවුණු කරටි කපලා විනාශ කරන්න.', ta: 'வயலுக்குச் செல்லும் ஒவ்வொரு முறையும் வாடிய குருத்துகளை வெட்டி அழியுங்கள்.' },
      { en: 'Use pheromone traps for the moths.', si: 'සලබයන්ට පෙරමෝන උගුල් දාන්න.', ta: 'அந்துப்பூச்சிகளுக்கு இனக்கவர்ச்சிப் பொறிகளை வையுங்கள்.' },
      { en: 'Clear last season’s plants before planting. Rotate with crops outside the tomato, chilli and brinjal family.', si: 'සිටුවන්න කලින් පරණ ගස් ඉවත් කරන්න. තක්කාලි, මිරිස්, වම්බටු පවුලට අයිති නැති බෝගයක් මාරුවට දාන්න.', ta: 'நடுவதற்கு முன் பழைய செடிகளை அகற்றுங்கள். தக்காளி, மிளகாய், கத்தரி குடும்பம் அல்லாத பயிரை மாற்றிப் பயிரிடுங்கள்.' },
    ],
    source: { name: SAFE },
    video: { url: 'https://www.youtube.com/watch?v=l9w74b8hexc', title: 'වම්බටු, ගෝවා, බණ්ඩක්කා දළඹු හානියට කහ බල්බ පද්ධතිය | කෘෂිකර්ම දෙපාර්තමේන්තුව', duration: 390 },
  },
  {
    id: 'case.cabbage-moth',
    pic: '795dc708bf',
    crop: 'Cabbage',
    title: { en: 'Tiny windows in cabbage leaves', si: 'ගෝවා කොළවල පොඩි කවුළු', ta: 'முட்டைக்கோஸ் இலைகளில் சிறு துளைகள்' },
    scene: {
      en: 'The leaves have small see-through holes. Little grey-brown moths fly up when you walk past.',
      si: 'කොළවල පොඩි පොඩි කවුළු වගේ සිදුරු. ළඟින් යද්දී පුංචි අළු දුඹුරු සලබයෝ පියාඹනවා.',
      ta: 'இலைகளில் சிறு ஜன்னல் போன்ற துளைகள். அருகே நடக்கும்போது சிறிய சாம்பல்-பழுப்பு அந்துகள் பறக்கின்றன.',
    },
    steps: [
      {
        ask: { en: 'Where do you look for the caterpillars?', si: 'පණුවෝ හොයන්නේ කොතනද?', ta: 'புழுக்களை எங்கே தேடுவீர்கள்?' },
        options: [
          { text: { en: 'In the soil', si: 'පසේ', ta: 'மண்ணில்' } },
          { text: { en: 'On top of the leaf', si: 'කොළේ උඩ පැත්තේ', ta: 'இலையின் மேற்புறம்' } },
          { text: { en: 'Under the leaf', si: 'කොළේ යට පැත්තේ', ta: 'இலையின் அடிப்புறம்' }, best: true },
        ],
        why: {
          en: 'Diamondback moth caterpillars are 5–8 mm long and mostly stay underneath. The moth has a white diamond pattern on its back.',
          si: 'දියමන්ති පිටැති සලබයාගේ පණුවා මි.මී. 5–8යි. වැඩිපුරම ඉන්නේ කොළ යට. සලබයාගේ පිටේ සුදු දියමන්ති හැඩයක් තියෙනවා.',
          ta: 'வைரமுதுகு அந்தின் புழு 5–8 மி.மீ. நீளம், பெரும்பாலும் இலையின் அடியில் இருக்கும். அந்தின் முதுகில் வெள்ளை வைர வடிவம் உண்டு.',
        },
      },
      {
        ask: { en: 'You want fewer of them. What helps?', si: 'මේ ගාණ අඩු කරගන්න මොකක්ද උදව් වෙන්නේ?', ta: 'இவற்றைக் குறைக்க எது உதவும்?' },
        options: [
          { text: { en: 'A border of mustard, destroyed once eggs and caterpillars are on it', si: 'වටේට අබ වවලා, බිත්තරයි පණුවොයි ආවම ඒ අබ විනාශ කරනවා', ta: 'சுற்றிலும் கடுகு பயிரிட்டு, முட்டையும் புழுவும் வந்ததும் அதை அழிப்பது' }, best: true },
          { text: { en: 'Extra fertiliser so the leaves grow back', si: 'කොළ ආයෙත් එන්න පොහොර වැඩිපුර දානවා', ta: 'இலைகள் மீண்டும் வர அதிக உரம் இடுவது' } },
          { text: { en: 'Leave old cabbage plants in the field', si: 'පරණ ගෝවා ගස් වගාවේම තියනවා', ta: 'பழைய முட்டைக்கோஸ் செடிகளை வயலிலேயே விடுவது' } },
        ],
        why: {
          en: 'The moth lays on the mustard, and you destroy it there. Old cabbage plants keep the pest going, and fertiliser above the recommended amount is not advised.',
          si: 'සලබයා අබවල බිත්තර දානවා, ඔබ එතනම විනාශ කරනවා. පරණ ගෝවා අවශේෂ විනාශ කරන්න ඕන. පොහොර දාන්න ඕන නිර්දේශිත ගාණට විතරයි.',
          ta: 'அந்து கடுகில் முட்டையிடும், அங்கேயே நீங்கள் அழிக்கலாம். பழைய முட்டைக்கோஸ் எச்சங்களை அழிக்க வேண்டும். உரம் பரிந்துரைத்த அளவு மட்டுமே.',
        },
      },
    ],
    todo: [
      { en: 'Turn over a few leaves in different parts of the field.', si: 'වගාවේ තැන් කීපයක කොළ පෙරළලා බලන්න.', ta: 'வயலின் பல இடங்களில் இலைகளைத் திருப்பிப் பாருங்கள்.' },
      { en: 'Keep some natural plants around the field. They shelter the insects that kill this pest.', si: 'වගාව වටේ ස්වාභාවික පැළෑටි ටිකක් තියන්න. මේ පණුවා මරන කෘමීන්ට ඒවා ආරක්ෂාව දෙනවා.', ta: 'வயலைச் சுற்றி இயற்கைச் செடிகளை வைத்திருங்கள். இப்பூச்சியைக் கொல்லும் பூச்சிகளுக்கு அவை புகலிடம்.' },
      { en: 'Rotate with tomato, onion or maize.', si: 'තක්කාලි, ලූනු හෝ බඩ ඉරිඟු එක්ක බෝග මාරු කරන්න.', ta: 'தக்காளி, வெங்காயம் அல்லது சோளத்துடன் பயிர் சுழற்சி செய்யுங்கள்.' },
    ],
    source: { name: SAFE },
    video: { url: 'https://www.youtube.com/watch?v=zjXI4KzTvGA', title: 'ගෝවා වගාවේ දියමන්ති පිටැති සළඹයා ජෛව විද්‍යාත්මකව පාලනය | Krushi TV', duration: 337 },
  },
  {
    id: 'case.cabbage-clubroot',
    crop: 'Cabbage',
    title: { en: 'Wilts by day, fine by night', si: 'දවල්ට මැලවෙනවා, රෑට හොඳයි', ta: 'பகலில் வாடுகிறது, இரவில் நிமிர்கிறது' },
    scene: {
      en: 'Your cabbages droop in the hot sun and stand up again at night. They stay small and the leaves turn yellow.',
      si: 'ගෝවා ගස් දවල් අව්වට මැලවෙනවා, රෑට ආයෙත් කෙළින් වෙනවා. ගස් පොඩියි, කොළ කහ වෙනවා.',
      ta: 'முட்டைக்கோஸ் வெயிலில் வாடி இரவில் மீண்டும் நிமிர்கிறது. செடிகள் சிறியதாகவே உள்ளன, இலைகள் மஞ்சளாகின்றன.',
    },
    steps: [
      {
        ask: { en: 'What do you check first?', si: 'මුලින්ම බලන්නේ මොකක්ද?', ta: 'முதலில் எதைப் பார்ப்பீர்கள்?' },
        options: [
          { text: { en: 'Pull one up and look at the roots', si: 'ගසක් ගලවලා මුල් බලනවා', ta: 'ஒரு செடியைப் பிடுங்கி வேரைப் பார்ப்பேன்' }, best: true },
          { text: { en: 'Water more often', si: 'වතුර දාන වාර ගාණ වැඩි කරනවා', ta: 'அடிக்கடி நீர் பாய்ச்சுவேன்' } },
          { text: { en: 'Spray the leaves', si: 'කොළවලට බෙහෙත් ගහනවා', ta: 'இலைகளுக்கு மருந்து தெளிப்பேன்' } },
        ],
        why: {
          en: 'Swollen, lumpy roots mean club root. The disease lives in the soil and does well in wet ground, so more water makes it worse.',
          si: 'මුල් ඉදිමිලා ගැට ගැහිලා නම් ඒ බරවා රෝගය. මේක පසේ ඉන්න රෝගයක්. තෙත වැඩි පසේ වැඩෙන නිසා වතුර වැඩි කළොත් තත්ත්වය නරක වෙනවා.',
          ta: 'வேர்கள் வீங்கி முடிச்சுகளாக இருந்தால் அது வேர் வீக்க நோய். இது மண்ணில் வாழ்கிறது, ஈர மண்ணில் வளர்கிறது. அதிக நீர் நிலைமையை மோசமாக்கும்.',
        },
      },
      {
        ask: { en: 'The roots are swollen. What do you plant there next?', si: 'මුල් ඉදිමිලා. ඊළඟට එතන වවන්නේ මොනවද?', ta: 'வேர்கள் வீங்கியுள்ளன. அடுத்து அங்கே என்ன நடுவீர்கள்?' },
        options: [
          { text: { en: 'Cabbage again, with a stronger chemical', si: 'ආයෙත් ගෝවා, සැර බෙහෙතක් එක්ක', ta: 'மீண்டும் முட்டைக்கோஸ், வலுவான மருந்துடன்' } },
          { text: { en: 'Tomato or potato, and no cabbage for 4 years', si: 'තක්කාලි හෝ අර්තාපල්. අවුරුදු 4ක් ගෝවා නැහැ', ta: 'தக்காளி அல்லது உருளைக்கிழங்கு. 4 ஆண்டுகள் முட்டைக்கோஸ் இல்லை' }, best: true },
          { text: { en: 'Cabbage, after composting the sick plants', si: 'ලෙඩ ගස් කොම්පෝස්ට් කරලා ආයෙත් ගෝවා', ta: 'நோயுற்ற செடிகளை உரமாக்கி மீண்டும் முட்டைக்கோஸ்' } },
        ],
        why: {
          en: 'There is no chemical control for club root. Changing the crop is what breaks it. Never put sick plants in compost, or you spread it yourself.',
          si: 'බරවා රෝගයට රසායනික පාලනයක් නැහැ. රෝගය බිඳින්නේ බෝගය මාරු කිරීමෙන්. ලෙඩ ගස් කොම්පෝස්ට් වලට දාන්න එපා.',
          ta: 'வேர் வீக்க நோய்க்கு இரசாயனக் கட்டுப்பாடு இல்லை. பயிரை மாற்றுவதே நோயைத் தடுக்கும். நோயுற்ற செடிகளை உரக்குழியில் போடாதீர்கள்.',
        },
      },
    ],
    todo: [
      { en: 'Pull out and destroy the sick plants, and water less.', si: 'ලෙඩ ගස් ගලවලා විනාශ කරන්න. වතුර අඩු කරන්න.', ta: 'நோயுற்ற செடிகளைப் பிடுங்கி அழியுங்கள். நீரைக் குறையுங்கள்.' },
      { en: 'Wash tools and footwear before going to another plot.', si: 'වෙන ලියැද්දකට යන්න කලින් උපකරණයි පාවහනුයි හෝදන්න.', ta: 'வேறு பாத்திக்குச் செல்லும் முன் கருவிகளையும் காலணிகளையும் கழுவுங்கள்.' },
      { en: 'Get the soil pH tested. Lime goes in two weeks before planting.', si: 'පසේ pH අගය බලවාගන්න. හුණු දාන්නේ සිටුවන්න සති දෙකකට කලින්.', ta: 'மண்ணின் pH அளவைப் பரிசோதியுங்கள். சுண்ணாம்பை நடுவதற்கு இரண்டு வாரம் முன் இடுங்கள்.' },
    ],
    source: { name: SAFE },
  },
  {
    id: 'case.bean-fly',
    pic: '6805bebf38',
    crop: 'Beans',
    title: { en: 'Young bean plants turn yellow', si: 'ළපටි බෝංචි පැළ කහ වෙනවා', ta: 'இளம் பீன்ஸ் செடிகள் மஞ்சளாகின்றன' },
    scene: {
      en: 'The beans came up well. Now some young plants are yellow and wilting, here and there across the bed.',
      si: 'බෝංචි හොඳට පැළ වුණා. දැන් තැනින් තැන ළපටි පැළ කහ වෙලා මැලවෙනවා.',
      ta: 'பீன்ஸ் நன்றாக முளைத்தது. இப்போது ஆங்காங்கே இளம் செடிகள் மஞ்சளாகி வாடுகின்றன.',
    },
    steps: [
      {
        ask: { en: 'What do you check before spending money?', si: 'සල්ලි වියදම් කරන්න කලින් බලන්නේ මොකක්ද?', ta: 'பணம் செலவழிக்கும் முன் எதைப் பார்ப்பீர்கள்?' },
        options: [
          { text: { en: 'The colour of the soil', si: 'පසේ පාට', ta: 'மண்ணின் நிறம்' } },
          { text: { en: 'Split a sick stem and look inside', si: 'ලෙඩ පැළයක කඳ පළලා ඇතුළ බලනවා', ta: 'நோயுற்ற தண்டைப் பிளந்து உள்ளே பார்ப்பேன்' }, best: true },
          { text: { en: 'Nothing, yellow means fertiliser', si: 'මුකුත් නැහැ, කහ නම් පොහොර මදි', ta: 'எதுவுமில்லை, மஞ்சள் என்றால் உரம் போதாது' } },
        ],
        why: {
          en: 'Cream maggots about 3 mm long, or pupae near the base, mean bean fly. The fly itself is small and shiny black.',
          si: 'කඳ ඇතුළේ මි.මී. 3ක විතර ක්‍රීම් පාට පණුවෝ, නැත්නම් මුල ළඟ කෝෂ තියෙනවා නම් ඒ බෝංචි මැස්සා. මැස්සා පොඩියි, දිලිසෙන කළු පාටයි.',
          ta: 'சுமார் 3 மி.மீ. கிரீம் நிறப் புழுக்கள் அல்லது அடிப்பகுதியில் கூட்டுப்புழுக்கள் இருந்தால் அது பீன்ஸ் ஈ. ஈ சிறியது, பளபளப்பான கருப்பு நிறம்.',
        },
      },
      {
        ask: { en: 'How do you help the plants that are still standing?', si: 'තාම හොඳට තියෙන පැළවලට උදව් කරන්නේ කොහොමද?', ta: 'இன்னும் நிற்கும் செடிகளுக்கு எப்படி உதவுவீர்கள்?' },
        options: [
          { text: { en: 'Heap soil around the base', si: 'පැළේ මුලට පස් එකතු කරනවා', ta: 'அடியில் மண் அணைப்பேன்' }, best: true },
          { text: { en: 'Scrape soil away from the base', si: 'මුලෙන් පස් ඉවත් කරනවා', ta: 'அடியிலிருந்து மண்ணை அகற்றுவேன்' } },
          { text: { en: 'Leave the sick ones beside them', si: 'ලෙඩ පැළ ළඟම තියනවා', ta: 'நோயுற்றவற்றை அருகிலேயே விடுவேன்' } },
        ],
        why: {
          en: 'Soil around the base makes the plant grow extra roots. Pull out the damaged plants and destroy them.',
          si: 'මුලට පස් දැම්මම පැළේ අමතර මුල් අදිනවා. හානි වුණු පැළ ගලවලා විනාශ කරන්න.',
          ta: 'அடியில் மண் அணைத்தால் செடி கூடுதல் வேர்விடும். சேதமடைந்த செடிகளைப் பிடுங்கி அழியுங்கள்.',
        },
      },
    ],
    todo: [
      { en: 'Split two or three sick stems today.', si: 'අදම ලෙඩ පැළ දෙක තුනක කඳ පළලා බලන්න.', ta: 'இன்றே நோயுற்ற இரண்டு மூன்று தண்டுகளைப் பிளந்து பாருங்கள்.' },
      { en: 'Clear last season’s bean plants and change the crop.', si: 'පෙර කන්නයේ බෝංචි අවශේෂ ඉවත් කරලා බෝගය මාරු කරන්න.', ta: 'கடந்த பருவ பீன்ஸ் எச்சங்களை அகற்றி பயிரை மாற்றுங்கள்.' },
      { en: 'Next time, ask your agriculture instructor about treating the seed before planting.', si: 'ඊළඟ වතාවේ සිටුවන්න කලින් බීජ ප්‍රතිකාර ගැන කෘෂිකර්ම උපදේශකගෙන් අහන්න.', ta: 'அடுத்த முறை நடுவதற்கு முன் விதை நேர்த்தி பற்றி விவசாயப் போதனாசிரியரிடம் கேளுங்கள்.' },
    ],
    source: { name: SAFE },
  },
  {
    id: 'case.onion-store',
    pic: '157ed6c752',
    crop: 'Big Onion',
    title: { en: 'Hold your onions for a better price', si: 'හොඳ මිලක් එනකම් ලූනු තියාගන්න', ta: 'நல்ல விலை வரும் வரை வெங்காயத்தை வைத்திருங்கள்' },
    scene: {
      en: 'Harvest is close and everyone is selling at once. Well-cured big onions can wait 3 to 5 months.',
      si: 'අස්වැන්න ළඟයි, හැමෝම එකපාර විකුණනවා. හොඳට පදම් කළ ලොකු ලූනු මාස 3–5ක් තියාගන්න පුළුවන්.',
      ta: 'அறுவடை நெருங்குகிறது, எல்லோரும் ஒரே நேரத்தில் விற்கிறார்கள். நன்கு பதப்படுத்திய பெரிய வெங்காயத்தை 3–5 மாதம் வைக்கலாம்.',
    },
    steps: [
      {
        ask: { en: 'When do you stop watering?', si: 'වතුර නවත්වන්නේ කවද්ද?', ta: 'நீர் பாய்ச்சுவதை எப்போது நிறுத்துவீர்கள்?' },
        options: [
          { text: { en: 'The day before harvest', si: 'අස්වනු නෙළන්න කලින් දවසේ', ta: 'அறுவடைக்கு முந்தைய நாள்' } },
          { text: { en: 'About 2 weeks before harvest', si: 'නෙළන්න සති 2කට විතර කලින්', ta: 'அறுவடைக்குச் சுமார் 2 வாரம் முன்' }, best: true },
          { text: { en: 'I keep watering for bigger bulbs', si: 'ගෙඩි ලොකු වෙන්න දිගටම දානවා', ta: 'பெரிதாக வளரத் தொடர்ந்து பாய்ச்சுவேன்' } },
        ],
        why: {
          en: 'The Department of Agriculture advises stopping water two weeks before, and insecticide three weeks before harvest.',
          si: 'අස්වනු නෙළන්න සති දෙකකට කලින් වතුරත්, සති තුනකට කලින් කෘමිනාශකත් නවත්වන්න කියලා කෘෂිකර්ම දෙපාර්තමේන්තුව කියනවා.',
          ta: 'அறுவடைக்கு இரண்டு வாரம் முன் நீரையும், மூன்று வாரம் முன் பூச்சிநாசினியையும் நிறுத்துமாறு விவசாயத் திணைக்களம் கூறுகிறது.',
        },
      },
      {
        ask: { en: 'The bulbs are out, but the necks are still green. Now?', si: 'ගෙඩි ගැලෙව්වා, ඒත් ගෙල තාම කොළ පාටයි. දැන්?', ta: 'வெங்காயம் எடுத்தாயிற்று, ஆனால் கழுத்து இன்னும் பச்சை. இப்போது?' },
        options: [
          { text: { en: 'Store them straight away', si: 'එහෙම්මම ගබඩා කරනවා', ta: 'உடனே களஞ்சியப்படுத்துவேன்' } },
          { text: { en: 'Dry them fast in strong sun', si: 'සැර අව්වේ ඉක්මනට වේලනවා', ta: 'கடும் வெயிலில் விரைவாக உலர்த்துவேன்' } },
          { text: { en: 'Air-dry until the necks are thin and brown', si: 'ගෙල හීනි වෙලා දුඹුරු වෙනකම් පවනේ වේලනවා', ta: 'கழுத்து மெலிந்து பழுப்பாகும் வரை காற்றில் உலர்த்துவேன்' }, best: true },
        ],
        why: {
          en: 'The bulbs are cured when the green has gone from the neck. Keep strong sun off them while they cure.',
          si: 'ගෙලේ කොළ පාට නැති වුණාම තමයි හොඳට පදම් වෙලා තියෙන්නේ. පදම් වෙද්දී සැර අව්ව වැටෙන්න දෙන්න එපා.',
          ta: 'கழுத்தின் பச்சை மறைந்தால்தான் நன்கு பதப்பட்டுள்ளது. பதப்படும்போது கடும் வெயில் படாமல் பாருங்கள்.',
        },
      },
    ],
    todo: [
      { en: 'Leave about 2.5 cm (an inch) of neck when you trim.', si: 'කපද්දී ගෙලෙන් සෙ.මී. 2.5ක් (අඟලක්) ඉතුරු කරන්න.', ta: 'வெட்டும்போது கழுத்தில் 2.5 செ.மீ. (ஓர் அங்குலம்) விடுங்கள்.' },
      { en: 'Store only sound bulbs, on racks in a dry, airy place, no more than 2–3 bulbs deep.', si: 'හානි නොවුණු ගෙඩි විතරක්, වියළි හුළං එන තැනක රාක්කවල, ගෙඩි 2–3කට වඩා ගොඩ නොගහා තියන්න.', ta: 'சேதமில்லாதவற்றை மட்டும், உலர்ந்த காற்றோட்டமான இடத்தில் தட்டுகளில், 2–3 அடுக்குக்கு மேல் இல்லாமல் வையுங்கள்.' },
      { en: 'Pick out sprouting and rotting bulbs regularly, and watch the price.', si: 'පැළ වෙන, කුණු වෙන ගෙඩි වරින් වර අයින් කරන්න. මිලත් බලාගෙන ඉන්න.', ta: 'முளைக்கும், அழுகும் வெங்காயத்தை அவ்வப்போது அகற்றுங்கள். விலையையும் கவனியுங்கள்.' },
    ],
    source: {
      name: { en: 'Department of Agriculture, big onion guide', si: 'කෘෂිකර්ම දෙපාර්තමේන්තුව, ලොකු ලූනු වගා උපදෙස්', ta: 'விவசாயத் திணைக்களம், பெரிய வெங்காய வழிகாட்டி' },
      url: 'https://doa.gov.lk/field-crops-bigonion-si/',
    },
    video: { url: 'https://www.youtube.com/watch?v=-s8VhzgCUiI', title: 'ලොකු ලූණු වගාවේ අස්වනු නෙලීම | Krushi TV', duration: 218 },
  },
  {
    id: 'case.market-trip',
    prices: true,
    title: { en: 'Is the far market worth the trip?', si: 'දුර පොළට ගියොත් වාසිද?', ta: 'தூரச் சந்தைக்குப் போவது இலாபமா?' },
    scene: {
      en: 'Example: you have 200 kg of tomatoes. The near market pays Rs 200 a kilo, the far one Rs 230. The lorry costs Rs 8,000 more.',
      si: 'උදාහරණයක්: තක්කාලි කිලෝ 200ක් තියෙනවා. ළඟ පොළේ කිලෝව රු. 200යි, දුර පොළේ රු. 230යි. ලොරියට රු. 8,000ක් වැඩිපුර යනවා.',
      ta: 'உதாரணம்: உங்களிடம் 200 கிலோ தக்காளி உள்ளது. அருகிலுள்ள சந்தையில் கிலோ ரூ. 200, தூரச் சந்தையில் ரூ. 230. லொறிக்கு ரூ. 8,000 அதிகம்.',
    },
    steps: [
      {
        ask: { en: 'Where do you take this load?', si: 'මේ බඩු ටික ගෙනියන්නේ කොහාටද?', ta: 'இந்தச் சுமையை எங்கே கொண்டு செல்வீர்கள்?' },
        options: [
          { text: { en: 'The far market', si: 'දුර පොළට', ta: 'தூரச் சந்தைக்கு' } },
          { text: { en: 'The near market', si: 'ළඟ පොළට', ta: 'அருகிலுள்ள சந்தைக்கு' }, best: true },
          { text: { en: 'It makes no difference', si: 'දෙකම එකයි', ta: 'இரண்டும் ஒன்றுதான்' } },
        ],
        why: {
          en: 'Rs 30 more × 200 kg = Rs 6,000. The lorry takes Rs 8,000. The higher price leaves you Rs 2,000 worse off.',
          si: 'රු. 30ක් වැඩියි × කිලෝ 200 = රු. 6,000. ලොරියට රු. 8,000ක් යනවා. මිල වැඩි වුණත් ඔබට රු. 2,000ක් පාඩුයි.',
          ta: 'ரூ. 30 அதிகம் × 200 கிலோ = ரூ. 6,000. லொறிக்கு ரூ. 8,000. விலை அதிகமானாலும் உங்களுக்கு ரூ. 2,000 நட்டம்.',
        },
      },
      {
        ask: { en: 'A neighbour wants to share the lorry. From how many kilos does the trip pay?', si: 'අසල්වැසියෙක් ලොරිය හවුලේ ගන්න කැමතියි. කිලෝ කීයක ඉඳන්ද වාසි?', ta: 'அயலவர் லொறியைப் பகிர விரும்புகிறார். எத்தனை கிலோவிலிருந்து இலாபம்?' },
        options: [
          { text: { en: 'About 150 kg', si: 'කිලෝ 150ක් විතර', ta: 'சுமார் 150 கிலோ' } },
          { text: { en: 'About 270 kg', si: 'කිලෝ 270ක් විතර', ta: 'சுமார் 270 கிலோ' }, best: true },
          { text: { en: 'About 500 kg', si: 'කිලෝ 500ක් විතර', ta: 'சுமார் 500 கிலோ' } },
        ],
        why: {
          en: 'Lorry cost ÷ price difference: 8,000 ÷ 30 = about 267 kg. Load more than that together and the far market wins.',
          si: 'ලොරි වියදම ÷ මිල වෙනස: 8,000 ÷ 30 = කිලෝ 267ක් විතර. දෙන්නාගේම බර ඊට වැඩි නම් දුර පොළ වාසියි.',
          ta: 'லொறிச் செலவு ÷ விலை வித்தியாசம்: 8,000 ÷ 30 = சுமார் 267 கிலோ. இருவரின் சுமையும் அதற்கு மேல் என்றால் தூரச் சந்தை இலாபம்.',
        },
      },
    ],
    todo: [
      { en: 'Check today’s price in both markets in the Prices tab.', si: 'පොළ දෙකේම අද මිල ගණන් මිල පිටුවෙන් බලන්න.', ta: 'இரு சந்தைகளின் இன்றைய விலையையும் விலைப் பக்கத்தில் பாருங்கள்.' },
      { en: 'Divide your extra transport cost by the price difference. That is the load you need.', si: 'වැඩිපුර යන ප්‍රවාහන වියදම මිල වෙනසින් බෙදන්න. ඒ තමයි ඔබට ඕන බර.', ta: 'கூடுதல் போக்குவரத்துச் செலவை விலை வித்தியாசத்தால் வகுங்கள். அதுவே தேவையான எடை.' },
      { en: 'Also count commission, unloading, and what spoils on the way.', si: 'කොමිස්, බෑමේ ගාස්තු, අතරමග නරක් වෙන ප්‍රමාණයත් ගණන් ගන්න.', ta: 'தரகு, இறக்குகூலி, வழியில் பழுதாகும் அளவையும் கணக்கில் எடுங்கள்.' },
    ],
  },
  {
    id: 'case.spray-wind',
    pic: '967e9b00bf',
    title: { en: 'Spraying on a windy morning', si: 'හුළං තියෙන උදේක බෙහෙත් ගහනවා', ta: 'காற்று வீசும் காலையில் மருந்து தெளித்தல்' },
    scene: {
      en: 'The tank is full. A light wind blows across the field from your left.',
      si: 'ටැංකිය පිරෙව්වා. වම් පැත්තෙන් වගාව හරහා හෙමින් හුළඟක් එනවා.',
      ta: 'தாங்கி நிரம்பியுள்ளது. இடப்பக்கமிருந்து வயலின் குறுக்கே மெல்லிய காற்று வீசுகிறது.',
    },
    steps: [
      {
        ask: { en: 'Which way do you walk?', si: 'ඔබ ඇවිදින්නේ කොයි පැත්තටද?', ta: 'எந்தத் திசையில் நடப்பீர்கள்?' },
        options: [
          { text: { en: 'Into the wind', si: 'හුළඟට මූණ දීලා', ta: 'காற்றை எதிர்நோக்கி' } },
          { text: { en: 'Forward, through the part I just sprayed', si: 'දැන් ගහපු තැන මැදින් ඉස්සරහට', ta: 'இப்போது தெளித்த பகுதி வழியாக முன்னோக்கி' } },
          { text: { en: 'Across the wind, stepping backwards', si: 'හුළඟට හරහට, පස්සට යමින්', ta: 'காற்றுக்குக் குறுக்காக, பின்னோக்கி நடந்து' }, best: true },
        ],
        why: {
          en: 'That way the spray drifts away from you, and you never walk through wet plants. Skin is the most common way pesticide enters the body.',
          si: 'එතකොට බෙහෙත ඔබෙන් ඈතට යනවා, තෙත ගස් මැදින් යන්න වෙන්නෙත් නැහැ. පළිබෝධනාශක ඇඟට යන්නේ වැඩිපුරම සම හරහා.',
          ta: 'அப்போது மருந்து உங்களைவிட்டு விலகிச் செல்லும், ஈரச் செடிகள் வழியே நடக்கவும் வேண்டாம். பூச்சிநாசினி பெரும்பாலும் தோல் வழியாகவே உடலுக்குள் செல்கிறது.',
        },
      },
      {
        ask: { en: 'The shop has two products for your pest. Which label colour is less poisonous?', si: 'ඔබේ පළිබෝධයාට කඩේ බෙහෙත් දෙකක් තියෙනවා. විෂ අඩු කොයි පාට ලේබලයද?', ta: 'உங்கள் பூச்சிக்குக் கடையில் இரண்டு மருந்துகள் உள்ளன. எந்த நிற லேபல் நச்சு குறைந்தது?' },
        options: [
          { text: { en: 'Green', si: 'කොළ', ta: 'பச்சை' }, best: true },
          { text: { en: 'Yellow', si: 'කහ', ta: 'மஞ்சள்' } },
          { text: { en: 'Red', si: 'රතු', ta: 'சிவப்பு' } },
        ],
        why: {
          en: 'Poison level goes green, blue, yellow, red. Red is the most poisonous to people. It does not mean it works better on your pest.',
          si: 'විෂ වැඩි වෙන පිළිවෙළ: කොළ, නිල්, කහ, රතු. රතු මිනිස්සුන්ට විෂ වැඩිම එක. ඒකෙන් කියවෙන්නේ පළිබෝධයාට හොඳටම වැඩ කරනවා කියන එක නෙවෙයි.',
          ta: 'நச்சு அதிகரிக்கும் வரிசை: பச்சை, நீலம், மஞ்சள், சிவப்பு. சிவப்பு மனிதருக்கு மிக நச்சானது. பூச்சியை நன்றாகக் கொல்லும் என்று அர்த்தமில்லை.',
        },
      },
    ],
    todo: [
      { en: 'Wear gloves, long sleeves, boots, and eye and mouth cover.', si: 'අත්වැසුම්, අත් දිග ඇඳුම්, බූට්, ඇස් සහ මුඛ ආවරණ පළඳින්න.', ta: 'கையுறை, நீளக் கை ஆடை, காலணி, கண் மற்றும் வாய்க் கவசம் அணியுங்கள்.' },
      { en: 'Do not eat, drink or smoke until you have washed with soap.', si: 'සබන් දාලා හෝදනකම් කන්න, බොන්න, දුම් බොන්න එපා.', ta: 'சோப்பால் கழுவும் வரை உண்ணவோ குடிக்கவோ புகைக்கவோ வேண்டாம்.' },
      { en: 'Write down the date, product, crop and pest. It helps you choose next time.', si: 'දිනය, බෙහෙත, බෝගය, පළිබෝධයා ලියාගන්න. ඊළඟ වතාවේ තෝරගන්න ඒක උදව් වෙනවා.', ta: 'திகதி, மருந்து, பயிர், பூச்சி ஆகியவற்றை எழுதி வையுங்கள். அடுத்த முறை தேர்வு செய்ய உதவும்.' },
    ],
    source: {
      name: { en: 'Department of Agriculture and JICA, safe spraying sheet', si: 'කෘෂිකර්ම දෙපාර්තමේන්තුව සහ JICA, ආරක්ෂිතව පළිබෝධනාශක යෙදීම', ta: 'விவசாயத் திணைக்களம் மற்றும் JICA, பாதுகாப்பான தெளிப்பு' },
      url: 'https://safe.doa.gov.lk/wp-content/uploads/2026/01/safe-spray-of-pesticide-Information.pdf',
    },
  },
];
