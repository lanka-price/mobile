import type { Language } from '../i18n/translations';
import type { ForecastReason } from './types';

const PLACES: Record<string, Record<Language, string>> = {
  nuwara_eliya: { en: 'Nuwara Eliya', si: 'නුවරඑළිය', ta: 'நுவரெலியா' },
  dambulla: { en: 'Dambulla', si: 'දඹුල්ල', ta: 'தம்புள்ளை' },
  anuradhapura: { en: 'Anuradhapura', si: 'අනුරාධපුරය', ta: 'அனுராதபுரம்' },
  colombo: { en: 'Colombo', si: 'කොළඹ', ta: 'கொழும்பு' },
  welimada: { en: 'Welimada', si: 'වැලිමඩ', ta: 'வெலிமடை' },
  jaffna: { en: 'Jaffna', si: 'යාපනය', ta: 'யாழ்ப்பாணம்' },
  puttalam: { en: 'Puttalam', si: 'පුත්තලම', ta: 'புத்தளம்' },
  hambantota: { en: 'Hambantota', si: 'හම්බන්තොට', ta: 'அம்பாந்தோட்டை' },
};

/** The AI agent says the same sentences: backend/ai-agent/src/graphs/farmer/price-forecast.ts. Change both. */
export function reasonSentence(reason: ForecastReason, language: Language): string {
  const value = reason.value ?? 0;
  const v = `${Math.abs(Math.round(value))}%`;
  const up = value > 0;
  const place = PLACES[reason.place ?? '']?.[language] ?? '';
  const amount = Math.abs(Math.round(value));
  const pick = (en: string, si: string, ta: string) => ({ en, si, ta })[language];
  switch (reason.code) {
    case 'settle': return up
      ? pick(`Today's price is ${v} above its two-week average. After a jump like this, prices often come back down.`, `අද මිල සති දෙකේ සාමාන්‍යයට වඩා ${v}ක් වැඩියි. මෙහෙම නැග්ගම මිල බොහෝ විට ආපහු බහිනවා.`, `இன்றைய விலை இரண்டு வார சராசரியை விட ${v} அதிகம். இப்படி உயர்ந்த பிறகு விலை பெரும்பாலும் மீண்டும் குறையும்.`)
      : pick(`Today's price is ${v} below its two-week average. After a drop like this, prices often recover.`, `අද මිල සති දෙකේ සාමාන්‍යයට වඩා ${v}ක් අඩුයි. මෙහෙම බැස්සම මිල බොහෝ විට ආපහු නගිනවා.`, `இன்றைய விலை இரண்டு வார சராசரியை விட ${v} குறைவு. இப்படி குறைந்த பிறகு விலை பெரும்பாலும் மீண்டும் உயரும்.`);
    case 'trend': return up
      ? pick(`The price is ${v} above its two-week average, and the rise may go on.`, `මිල සති දෙකේ සාමාන්‍යයට වඩා ${v}ක් වැඩියි. ඒ නැගීම තව ටිකක් යන්න පුළුවන්.`, `விலை இரண்டு வார சராசரியை விட ${v} அதிகம்; இந்த உயர்வு தொடரலாம்.`)
      : pick(`The price is ${v} below its two-week average, and the fall may go on.`, `මිල සති දෙකේ සාමාන්‍යයට වඩා ${v}ක් අඩුයි. ඒ බැසීම තව ටිකක් යන්න පුළුවන්.`, `விலை இரண்டு வார சராசரியை விட ${v} குறைவு; இந்த வீழ்ச்சி தொடரலாம்.`);
    case 'steady': return pick('The price is close to its two-week average.', 'මිල සති දෙකේ සාමාන්‍යයට ආසන්නයි.', 'விலை இரண்டு வார சராசரிக்கு அருகில் உள்ளது.');
    case 'other_markets': return up
      ? pick(`Compared with other markets, the price here is ${v} higher than usual.`, `අනිත් වෙළඳපොළවල් එක්ක බලද්දී මෙහි මිල වෙනදාට වඩා ${v}ක් වැඩියි.`, `மற்ற சந்தைகளுடன் ஒப்பிடும்போது இங்கு விலை வழக்கத்தை விட ${v} அதிகம்.`)
      : pick(`Compared with other markets, the price here is ${v} lower than usual.`, `අනිත් වෙළඳපොළවල් එක්ක බලද්දී මෙහි මිල වෙනදාට වඩා ${v}ක් අඩුයි.`, `மற்ற சந்தைகளுடன் ஒப்பிடும்போது இங்கு விலை வழக்கத்தை விட ${v} குறைவு.`);
    case 'shop': return up
      ? pick(`Next to the wholesale price, the shop price is ${v} higher than usual.`, `තොග මිල එක්ක බලද්දී කඩේ මිල වෙනදාට වඩා ${v}ක් වැඩියි.`, `மொத்த விலையுடன் ஒப்பிடும்போது கடை விலை வழக்கத்தை விட ${v} அதிகம்.`)
      : pick(`Next to the wholesale price, the shop price is ${v} lower than usual.`, `තොග මිල එක්ක බලද්දී කඩේ මිල වෙනදාට වඩා ${v}ක් අඩුයි.`, `மொத்த விலையுடன் ஒப்பிடும்போது கடை விலை வழக்கத்தை விட ${v} குறைவு.`);
    case 'market': return up
      ? pick(`Prices of all crops in this market rose about ${v} this week.`, `මේ සතියේ මේ වෙළඳපොළේ සියලු බෝගවල මිල ${v}ක් විතර නැග්ගා.`, `இந்த வாரம் இந்தச் சந்தையில் எல்லாப் பயிர்களின் விலையும் சுமார் ${v} உயர்ந்தது.`)
      : pick(`Prices of all crops in this market fell about ${v} this week.`, `මේ සතියේ මේ වෙළඳපොළේ සියලු බෝගවල මිල ${v}ක් විතර බැස්සා.`, `இந்த வாரம் இந்தச் சந்தையில் எல்லாப் பயிர்களின் விலையும் சுமார் ${v} குறைந்தது.`);
    case 'season':
      if (Math.abs(value) < 1) return pick('The time of year.', 'අවුරුද්දේ මේ කාලය.', 'ஆண்டின் இந்தக் காலம்.');
      return up
        ? pick(`In past years the price usually rose about ${v} at this time.`, `ගිය අවුරුදුවල මේ කාලේ මිල සාමාන්‍යයෙන් ${v}ක් විතර නැග්ගා.`, `கடந்த ஆண்டுகளில் இந்தக் காலத்தில் விலை வழக்கமாக சுமார் ${v} உயர்ந்தது.`)
        : pick(`In past years the price usually fell about ${v} at this time.`, `ගිය අවුරුදුවල මේ කාලේ මිල සාමාන්‍යයෙන් ${v}ක් විතර බැස්සා.`, `கடந்த ஆண்டுகளில் இந்தக் காலத்தில் விலை வழக்கமாக சுமார் ${v} குறைந்தது.`);
    case 'rain': return pick(`Rain in ${place} over the last ${reason.days} days was ${amount} mm.`, `පසුගිය දින ${reason.days} තුළ ${place} වැස්ස මි.මී. ${amount}යි.`, `கடந்த ${reason.days} நாட்களில் ${place} மழை ${amount} மி.மீ.`);
    case 'growing_rain': {
      const [en, si, ta] = reason.days === 60 ? ['two to three months ago', 'මාස දෙකකට තුනකට කලින්', 'இரண்டு முதல் மூன்று மாதங்களுக்கு முன்'] : ['one to two months ago', 'මාසෙකට දෙකකට කලින්', 'ஒன்று முதல் இரண்டு மாதங்களுக்கு முன்'];
      return pick(`Rain in ${place} ${en} was ${amount} mm in 30 days.`, `${si} ${place} දින 30ක වැස්ස මි.මී. ${amount}යි.`, `${ta} ${place} 30 நாட்களில் ${amount} மி.மீ. மழை பெய்தது.`);
    }
    case 'heat': return pick(`Heat and sunshine in ${place}: daytime heat was about ${amount}°C over the last 30 days.`, `${place} රස්නෙයි අව්වයි: පසුගිය දින 30 තුළ දවල් උෂ්ණත්වය සෙල්සියස් අංශක ${amount}ක් විතර.`, `${place} வெப்பமும் வெயிலும்: கடந்த 30 நாட்களில் பகல் வெப்பம் சுமார் ${amount}°C.`);
    case 'rain_last_year': return up
      ? pick(`Rain in ${place} over the last 30 days was ${amount} mm more than a year ago.`, `පසුගිය දින 30 තුළ ${place} වැස්ස ගිය අවුරුද්දේ මේ කාලෙට වඩා මි.මී. ${amount}ක් වැඩියි.`, `கடந்த 30 நாட்களில் ${place} மழை கடந்த ஆண்டு இதே காலத்தை விட ${amount} மி.மீ. அதிகம்.`)
      : pick(`Rain in ${place} over the last 30 days was ${amount} mm less than a year ago.`, `පසුගිය දින 30 තුළ ${place} වැස්ස ගිය අවුරුද්දේ මේ කාලෙට වඩා මි.මී. ${amount}ක් අඩුයි.`, `கடந்த 30 நாட்களில் ${place} மழை கடந்த ஆண்டு இதே காலத்தை விட ${amount} மி.மீ. குறைவு.`);
    case 'heat_last_year': return up
      ? pick(`${place} was ${Math.abs(value)}°C warmer over the last 30 days than a year ago.`, `පසුගිය දින 30 තුළ ${place} උෂ්ණත්වය ගිය අවුරුද්දේ මේ කාලෙට වඩා සෙල්සියස් අංශක ${Math.abs(value)}ක් වැඩියි.`, `கடந்த 30 நாட்களில் ${place} வெப்பம் கடந்த ஆண்டு இதே காலத்தை விட ${Math.abs(value)}°C அதிகம்.`)
      : pick(`${place} was ${Math.abs(value)}°C cooler over the last 30 days than a year ago.`, `පසුගිය දින 30 තුළ ${place} උෂ්ණත්වය ගිය අවුරුද්දේ මේ කාලෙට වඩා සෙල්සියස් අංශක ${Math.abs(value)}ක් අඩුයි.`, `கடந்த 30 நாட்களில் ${place} வெப்பம் கடந்த ஆண்டு இதே காலத்தை விட ${Math.abs(value)}°C குறைவு.`);
    case 'last_year_price': return up
      ? pick(`A year ago the price was ${v} higher than today.`, `ගිය අවුරුද්දේ මේ දවස්වල මිල අදට වඩා ${v}ක් වැඩියි.`, `ஒரு வருடத்திற்கு முன் விலை இன்றையதை விட ${v} அதிகம்.`)
      : pick(`A year ago the price was ${v} lower than today.`, `ගිය අවුරුද්දේ මේ දවස්වල මිල අදට වඩා ${v}ක් අඩුයි.`, `ஒரு வருடத்திற்கு முன் விலை இன்றையதை விட ${v} குறைவு.`);
    case 'holiday': return pick(`Holidays: the next Poya day is ${amount} ${amount === 1 ? 'day' : 'days'} away.`, `නිවාඩු දවස්: ඊළඟ පෝයට තව දවස් ${amount}යි.`, `விடுமுறைகள்: அடுத்த போயா தினத்துக்கு இன்னும் ${amount} நாள்.`);
    case 'fuel': return up
      ? pick(`The world oil price in rupees rose ${v} this month.`, `ලෝක තෙල් මිල රුපියල්වලින් මේ මාසයේ ${v}ක් නැග්ගා.`, `உலக எண்ணெய் விலை ரூபாயில் இந்த மாதம் ${v} உயர்ந்தது.`)
      : pick(`The world oil price in rupees fell ${v} this month.`, `ලෝක තෙල් මිල රුපියල්වලින් මේ මාසයේ ${v}ක් බැස්සා.`, `உலக எண்ணெய் விலை ரூபாயில் இந்த மாதம் ${v} குறைந்தது.`);
    case 'dollar': return up
      ? pick(`The dollar rose ${Math.abs(value)}% against the rupee this month.`, `මේ මාසයේ ඩොලරය රුපියලට එරෙහිව ${Math.abs(value)}%ක් නැග්ගා.`, `இந்த மாதம் ரூபாய்க்கு எதிராக டாலர் ${Math.abs(value)}% உயர்ந்தது.`)
      : pick(`The dollar fell ${Math.abs(value)}% against the rupee this month.`, `මේ මාසයේ ඩොලරය රුපියලට එරෙහිව ${Math.abs(value)}%ක් බැස්සා.`, `இந்த மாதம் ரூபாய்க்கு எதிராக டாலர் ${Math.abs(value)}% குறைந்தது.`);
    default: return pick('How this crop usually moves in this market.', 'මේ බෝගයේ මිල මේ වෙළඳපොළේ සාමාන්‍යයෙන් වෙනස් වන විදිහ.', 'இந்தச் சந்தையில் இந்தப் பயிரின் விலை வழக்கமாக மாறும் விதம்.');
  }
}
