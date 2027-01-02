import { axisDates, definedRuns, priceScale, spreadLabels, priceOn, recordedRuns } from './components/charts/chartGeometry';
import { mapOptionERow, startsFromChart, upcomingForecasts } from './forecast/ForecastProvider';
import { reasonSentence } from './forecast/story';
import type { ForecastPredictionRow } from './utils/forecastSource';
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAskPayload } from './ask/payload.js';
import { clipExcerpt, usableTable } from './ask/evidence.js';
import { activityLabelKey, progressPhases, phaseForStep } from './ask/progress.js';
import { isLocalScript, parseAnswer } from './ask/answerParsing.js';
import { uniqueLines } from './ask/answers.js';
import { formatDateRange, formatDay, formatFullDate, formatQuotedPrice, isStalePrice, priceStats } from './utils/format.js';
import { safeHttpUrl } from './utils/links.js';
import { formatDuration, youtubeId } from './ask/youtube.js';
import { cropLabel } from './data/lessons.js';
import { CROP_GUIDES, GUIDES, guideName, STAGES, TOPIC_GUIDES } from './data/guides.js';
import { FIELD_CASES } from './data/fieldCases.js';
import { preferredMarket } from './data/marketPreference.js';
import { TRANSLATIONS } from './i18n/translations.js';
import { resolveBadgeSlug } from './components/icons/badgeSlug.js';
import { mergeSameCrops, SAME_CROP } from './data/sameCrop.js';
import { newestPerCrop, observedSeries, seasonWindows } from './data/observedSeries.js';
import { groupChartSeries } from './components/charts/alignSeries.js';

test('a recorded price trend retains one source, unit and value per day', () => {
  const row = (id: number, date: string, source_id: string, unit: string) => ({ id, date, source_id, unit, price_avg: 250 });
  const rows = [row(1, '2026-12-11', 'CBSL', 'Rs/kg'), row(2, '2026-12-11', 'HARTI', 'Rs/kg'),
    row(3, '2026-12-10', 'HARTI', 'Rs./kg'), row(4, '2026-12-10', 'HARTI', 'Rs/egg'),
    row(5, '2026-12-10', 'HARTI', 'Rs/kg'), row(6, '2026-12-09', 'CBSL', 'Rs/kg')];
  assert.deepEqual(observedSeries(rows).map(({ id }) => id), [5, 2]);
  assert.deepEqual(observedSeries(rows, rows[0]).map(({ id }) => id), [6, 1]);
});

test('season windows use 30 calendar days and the same date last year', () => {
  assert.deepEqual(seasonWindows('2026-12-16'), {
    recent: { start: '2026-11-17', end: '2026-12-16' },
    lastYear: { start: '2025-11-17', end: '2025-12-16' },
    previous: { start: '2026-10-18', end: '2026-11-16' },
  });
  assert.deepEqual(seasonWindows('2024-02-29').lastYear, { start: '2023-01-30', end: '2023-02-28' });
});

test('compare keeps units on separate charts, joins nearby reports and leaves a gap after a long silence', () => {
  const series = [
    { id: 'a', label: 'A', color: '#000', unit: 'Rs./kg', items: [{ date: '2026-12-10', value: 200 }] },
    { id: 'b', label: 'B', color: '#111', unit: 'Rs/kg', items: [{ date: '2026-12-11', value: 250 }] },
    { id: 'c', label: 'C', color: '#222', unit: 'Rs/Nut', items: [{ date: '2026-12-11', value: 120 }] },
  ];
  const groups = groupChartSeries(series);
  assert.deepEqual(groups.map(([unit, entries]) => [unit, entries.map(({ id }) => id)]), [['kg', ['a', 'b']], ['Nut', ['c']]]);
  const points = [
    { date: '2026-12-01', value: 200 }, { date: '2026-12-04', value: undefined }, { date: '2026-12-08', value: 210 }, { date: '2026-12-28', value: 260 },
  ];
  assert.deepEqual(recordedRuns(points).map((run) => run.map(({ value }) => value)), [[200, 210], [260]]);
  assert.equal(priceOn(points, '2026-12-10')?.value, 210);
  assert.equal(priceOn(points, '2026-12-25'), undefined);
  assert.equal(priceOn(points, '2026-11-30'), undefined);
});

test('official badge slugs match common crop names', () => {
  assert.equal(resolveBadgeSlug('Tomato'), 'tomato');
  assert.equal(resolveBadgeSlug('Big Onion'), 'big-onion');
  assert.equal(resolveBadgeSlug('Green Chilli'), 'green-chilli');
  assert.equal(resolveBadgeSlug('Nadu Rice'), 'nadu-rice');
  assert.equal(resolveBadgeSlug('Papaw'), 'papaya');
  assert.equal(resolveBadgeSlug('Manioc'), 'cassava');
  assert.equal(resolveBadgeSlug('Snake Gourd'), 'snake-gourd');
  assert.equal(resolveBadgeSlug('Snakegourd'), 'snake-gourd');
  const shownAs: Record<string, string> = {
    Tomatoes: 'tomato', "Potatoes N'Eliya": 'potato', 'Sweet Potatoes': 'vegetables', 'Green Chillies': 'green-chilli',
    'Big Onions Local': 'big-onion', 'Red Onions Vedalan': 'red-onion', 'Ash Plantains': 'banana', Betti: 'mango',
    Mukunuwenna: 'vegetables', 'Nadu 1': 'nadu-rice', 'Raw (Red)': 'rice', 'Dried Sprats': 'dried-fish',
    'Kelawalla Fish': 'seafood', Thalapath: 'seafood', 'Shrimps(Fresh Fish)': 'prawn', 'Katta (Imported Dried Fish)': 'dried-fish',
  };
  for (const [name, slug] of Object.entries(shownAs)) assert.equal(resolveBadgeSlug(name), slug, name);
  assert.equal(resolveBadgeSlug('Bitter Gourd'), 'bitter-gourd');
  assert.equal(resolveBadgeSlug('Ladies Fingers'), 'ladies-fingers');
  assert.equal(resolveBadgeSlug('Ladies Finger'), 'ladies-fingers');
  assert.equal(resolveBadgeSlug('Okra'), 'ladies-fingers');
  assert.equal(resolveBadgeSlug('Drumstick'), 'drumstick');
  assert.equal(resolveBadgeSlug('Ash Gourd'), 'ash-gourd');
  assert.equal(resolveBadgeSlug('Orange'), 'orange');
  assert.equal(resolveBadgeSlug('Guava'), 'guava');
  assert.equal(resolveBadgeSlug('Avocado'), 'avocado');
  assert.equal(resolveBadgeSlug('Passion Fruit'), 'passion-fruit');
  assert.equal(resolveBadgeSlug('Jackfruit'), 'jackfruit');
  assert.equal(resolveBadgeSlug('Bread Fruit'), 'breadfruit');
  assert.equal(resolveBadgeSlug('Green Gram'), 'green-gram');
  assert.equal(resolveBadgeSlug('Groundnut'), 'groundnut');
  assert.equal(resolveBadgeSlug('Maize'), 'maize');
  assert.equal(resolveBadgeSlug('Eggs'), 'eggs');
  assert.equal(resolveBadgeSlug('Chicken'), 'chicken');
  assert.equal(resolveBadgeSlug('Unknown Crop XYZ'), 'other-products');
});

test('every badge slug resolves to bundled artwork', async () => {
  const { BADGE_XML } = await import('./components/icons/badgeXml.js');
  assert.equal(BADGE_XML['snake-gourd'].includes('<svg'), true);
  assert.equal(BADGE_XML['bitter-gourd'].includes('<svg'), true);
  assert.equal(BADGE_XML['ladies-fingers'].includes('<svg'), true);
});

test('dates use month and day names in the chosen language', () => {
  assert.equal(formatFullDate('2026-12-31'), 'Thu, 31 Dec 2026');
  assert.equal(formatFullDate('2026-12-31', 'si'), 'බ්‍රහස්, 2026 දෙසැ 31');
  assert.equal(formatFullDate('2026-12-31', 'ta'), 'வியாழன், 31 டிச. 2026');
  assert.equal(formatFullDate('not a date', 'si'), '');
  assert.equal(formatDateRange('2025-12-03', '2026-01-01'), '3 Dec – 1 Jan 2026');
  assert.equal(formatDay('2026-01-05', 'en', 'short'), '5 Jan 26');
});

test('weekly prices without a low or high still give a lowest and highest', () => {
  const day = (price_avg: number, price_low: number | null, price_high: number | null) => ({ price_avg, price_low, price_high }) as never;
  assert.deepEqual(priceStats([day(200, null, null), day(300, null, null)]), { low: 200, high: 300, avg: 250 });
  assert.deepEqual(priceStats([day(200, 180, 220), day(300, null, null)]), { low: 180, high: 300, avg: 250 });
});

test('price formatter shows the rupee and the unit once', () => {
  assert.equal(formatQuotedPrice(575, 'Rs./kg'), 'Rs. 575/kg');
  assert.equal(formatQuotedPrice(575, 'Rs/kg'), 'Rs. 575/kg');
  assert.equal(formatQuotedPrice(null, 'kg'), '—');
});

test('a report older than two days is stale and today is not', () => {
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  assert.equal(isStalePrice(iso), false);
  assert.equal(isStalePrice('2020-01-01'), true);
  assert.equal(isStalePrice(null), false);
});

test('saved market wins, otherwise Dambulla', () => {
  const markets = [
    { id: 8, name: 'Keppetipola' },
    { id: 1, name: 'Dambulla' },
  ];
  assert.equal(preferredMarket(markets, 8)?.name, 'Keppetipola');
  assert.equal(preferredMarket(markets, null)?.name, 'Dambulla');
});

test('Singlish is sent unchanged and the card is only context', () => {
  const message = 'Man welimada me kale hadanda hoda monada';
  const body = buildAskPayload({
    message,
    language: 'en',
    sessionId: 'sess_1',
    runId: 'run_1',
    commodityId: 12,
    marketId: 8,
  });
  assert.equal(body.message, message);
  assert.deepEqual(body.context, { commodityId: 12, marketId: 8 });
  const withCard = buildAskPayload({
    message,
    language: 'en',
    runId: 'run_1b',
    commodityId: 12,
    marketId: 8,
    observedDate: '2026-12-11',
    unit: 'kg',
    screen: 'detail',
  });
  assert.deepEqual(withCard.context, {
    commodityId: 12,
    marketId: 8,
    observedDate: '2026-12-11',
    unit: 'kg',
    screen: 'detail',
  });
  const general = buildAskPayload({ message: '  weather eka balala kiyanna  ', language: 'si', runId: 'run_2' });
  assert.equal(general.message, 'weather eka balala kiyanna');
  assert.equal('context' in general, false);
});

test('progress uses real events and never the tool name', () => {
  assert.equal(phaseForStep('resolve_location'), 'researching');
  assert.equal(phaseForStep('search_rag'), 'researching');
  assert.equal(phaseForStep('get_current_price'), 'checking');
  const phases = progressPhases([
    { type: 'resolve_location', status: 'complete' },
    { type: 'search_rag', status: 'running' },
    { type: 'get_weather_data', status: 'pending' },
  ]);
  assert.deepEqual(phases, [{ phase: 'researching', status: 'running' }]);
  assert.equal(JSON.stringify(phases).includes('search_rag'), false);
  assert.deepEqual(progressPhases([]), []);
});

test('malformed evidence and duplicate limitations are dropped', () => {
  assert.equal(clipExcerpt('Column 4 detected'), '');
  assert.equal(usableTable(['Detected table 2']), false);
  assert.equal(usableTable(['Crop', 'Price']), true);
  assert.equal(clipExcerpt('https://agrimin.gov.lk Carrot suits cool conditions and drainage.').startsWith('Carrot'), true);
  assert.deepEqual(uniqueLines(['Weather is unavailable.', 'Weather is unavailable.']), ['Weather is unavailable.']);
});

test('youtube addresses become an in-app video id', () => {
  assert.equal(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://doa.gov.lk/guide.pdf'), null);
  assert.equal(formatDuration(75), '1:15');
  assert.equal(cropLabel('chilli', 'si').name, 'මිරිස්');
});

test('only http links open', () => {
  assert.equal(safeHttpUrl('https://www.doa.gov.lk/a'), 'https://www.doa.gov.lk/a');
  assert.equal(safeHttpUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpUrl('not a url'), null);
});

test('visible copy does not offer a 7-day forecast', () => {
  const banned = /7-day|7-Day|දින 7|7 நாள்|GRU|forecast preview/i;
  for (const language of ['en', 'si', 'ta'] as const) {
    for (const [key, value] of Object.entries(TRANSLATIONS[language])) {
      assert.equal(banned.test(value), false, `${language}.${key}`);
    }
  }
  for (const language of ['si', 'ta'] as const) {
    for (const category of ['Vegetables', 'Fruits', 'Rice', 'Pulses & Condiments', 'Coconuts & Eggs', 'Fish', 'Other']) {
      assert.ok(TRANSLATIONS[language][`category_${category}`], `${language} ${category}`);
    }
  }
  assert.match(TRANSLATIONS.en.seasonSubtitle, /not a prediction/);
  assert.match(TRANSLATIONS.en.notAForecast, /does not guess future prices/);
});


test('compact chart keeps both dates and preserves missing recorded points', () => {
  const dates = ['2026-11-19', '2026-11-23', '2026-12-01', '2026-12-11'];
  assert.deepEqual(axisDates(dates, 145), ['2026-11-19', '2026-12-11']);
  assert.deepEqual(definedRuns([8, undefined, 9, 10], (point) => point != null), [[8], [9, 10]]);
  const scale = priceScale([95, 110, 230, 250]);
  assert.ok(scale.low <= 95 && scale.high >= 250);
  assert.ok(scale.ticks.length <= 8);
  assert.deepEqual(spreadLabels([20, 100, 180], 25, 11, 200), [20, 100, 180]);
  assert.deepEqual(spreadLabels([98, 100, 101], 25, 11, 200), [75, 100, 125]);
  assert.deepEqual(spreadLabels([196, 198, 199], 25, 11, 200), [150, 175, 200]);
});

test('published estimates keep actual target dates and bounds and discard obsolete targets', () => {
  const row: ForecastPredictionRow = {
    forecast_id: 'fixture-1', series_id: 'fixture', commodity_id: 21, market_id: 1, source_id: 'HARTI',
    forecast_date: '2026-12-15', target_date: '2026-12-17', horizon_day: 2, predicted_price_avg: 115,
    predicted_low_avg: 100, predicted_high_avg: 140, strategy: 'fixture', model_version: null,
    validation_status: 'fixture', reliability_class: null, routing_reason: null, generated_by: 'test',
    created_at: '2026-12-15T10:00:00Z', status: 'ACTIVE', superseded_by: null, correction_reason: null,
  };
  const point = mapOptionERow(row, 'Pumpkin', 'Dambulla');
  assert.deepEqual([point.targetDate, point.predictedLow, point.predictedPrice, point.predictedHigh],
    ['2026-12-17', 100, 115, 140]);
  assert.equal(mapOptionERow({ ...row, predicted_low_avg: 160 }, '', '').predictedLow, null);
  const expired = { ...point, targetDate: '2026-12-15' };
  const alreadyRecorded = { ...point, targetDate: '2026-12-16' };
  assert.deepEqual(upcomingForecasts([expired, alreadyRecorded, point], '2026-12-16', new Date('2026-12-15T20:00:00Z')), [point]);
});

test('a forecast is drawn only from the price on the chart and gives its reasons in every language', () => {
  const explanation = { today: 200, change: -14.2, advice: 'sell' as const, rose: 0.17, fell: 0.7, cases: 879, error: 14.1, reasons: [] };
  const day = (horizonDays: number) => ({ forecastDate: '2026-12-29', horizonDays, explanation }) as unknown as Parameters<typeof startsFromChart>[0][number];
  const rows = [day(5)];
  assert.equal(startsFromChart(rows, [{ date: '2026-12-29', value: 201 }]), true);
  assert.equal(startsFromChart(rows, [{ date: '2026-12-29', value: 240 }]), false);
  assert.equal(startsFromChart(rows, [{ date: '2026-12-28', value: 200 }]), false);
  for (const language of ['en', 'si', 'ta'] as const) {
    for (const code of ['settle', 'trend', 'steady', 'other_markets', 'shop', 'market', 'season', 'rain', 'dollar', 'usual', 'growing_rain', 'heat', 'rain_last_year', 'heat_last_year', 'last_year_price', 'holiday', 'fuel']) {
      for (const value of [12, -12]) assert.doesNotMatch(reasonSentence({ code, value, effect: value, days: 7, place: 'colombo' }, language), /undefined|NaN|^$/);
    }
    for (const key of ['sell', 'wait', 'none']) assert.ok(TRANSLATIONS[language][`forecastAdvice_${key}`]);
    for (const key of ['forecastHighest', 'forecastAverage', 'forecastLowest', 'forecastUntil', 'forecastZone', 'forecastCoverage']) assert.ok(TRANSLATIONS[language][key]);
  }
});

test('an agent answer is laid out as the direct answer, headed sections, numbered steps and a closing question', () => {
  const answer = [
    'Your photo shows a dark lesion on the stem. Early blight is one possible cause.',
    '',
    'What to check first',
    '1. Cut the stem lengthwise.',
    '2. Look at the base.',
    '',
    'Treatment',
    '• The guide gives no product for this.',
    '• Show the stem to your Agriculture Instructor.',
    '',
    'If you cut the stem open, tell me what you saw inside?',
  ].join('\n');
  assert.deepEqual(parseAnswer(answer), [
    { kind: 'paragraph', text: 'Your photo shows a dark lesion on the stem. Early blight is one possible cause.' },
    {
      kind: 'section', title: 'What to check first', paragraphs: [], items: [
        { kind: 'step', number: 1, text: 'Cut the stem lengthwise.' },
        { kind: 'step', number: 2, text: 'Look at the base.' },
      ],
    },
    {
      kind: 'section', title: 'Treatment', paragraphs: [], items: [
        { kind: 'bullet', text: 'The guide gives no product for this.' },
        { kind: 'bullet', text: 'Show the stem to your Agriculture Instructor.' },
      ],
    },
    { kind: 'followUp', text: 'If you cut the stem open, tell me what you saw inside?' },
  ]);
});

test('a price answer and other plain text stay ordinary paragraphs', () => {
  const price = 'The modal price of Tomato at Dambulla on 2026-12-11 is Rs. 615 per kg.\n\nThis is the last known verified price.';
  assert.deepEqual(parseAnswer(price), [
    { kind: 'paragraph', text: 'The modal price of Tomato at Dambulla on 2026-12-11 is Rs. 615 per kg.' },
    { kind: 'paragraph', text: 'This is the last known verified price.' },
  ]);
  assert.deepEqual(parseAnswer(''), []);
  // A sentence before a list is not turned into a heading, and a dose is not read as a step number.
  assert.deepEqual(parseAnswer('Wilting has several causes. Check the stem first.\n- 2 ml per litre is a dose.\n* Keep rows open.'), [
    { kind: 'paragraph', text: 'Wilting has several causes. Check the stem first.' },
    {
      kind: 'section', title: '', paragraphs: [], items: [
        { kind: 'bullet', text: '2 ml per litre is a dose.' },
        { kind: 'bullet', text: 'Keep rows open.' },
      ],
    },
  ]);
  // A closing line that is not a question is a paragraph, not an offer of a next step.
  assert.deepEqual(parseAnswer('Steps\n• Do this.\nThat is all the guide gives.'), [
    { kind: 'section', title: 'Steps', paragraphs: [], items: [{ kind: 'bullet', text: 'Do this.' }] },
    { kind: 'paragraph', text: 'That is all the guide gives.' },
  ]);
});

test('Sinhala and Tamil answers are read the same way and get more line room', () => {
  assert.equal(isLocalScript('ඔබේ පැළයේ කඳේ අඳුරු ලපයක් තිබේ.'), true);
  assert.equal(isLocalScript('இலைகள் மஞ்சளாகுகின்றன.'), true);
  assert.equal(isLocalScript('Tomato at Dambulla.'), false);
  const parts = parseAnswer('ඔබේ පැළයේ කඳේ අඳුරු ලපයක් තිබේ.\n\nදැන් කළ යුත්තේ\n1. කඳ දිගේ කපන්න.\n• බලපෑ කොළ ඉවත් කරන්න.');
  assert.deepEqual(parts.map((part) => part.kind), ['paragraph', 'section']);
  const section = parts[1];
  assert.equal(section.kind === 'section' && section.title, 'දැන් කළ යුත්තේ');
  assert.deepEqual(section.kind === 'section' && section.items.map((item) => item.kind), ['step', 'bullet']);
});

test('the photo check and the research steps have a farmer-facing label in every language', () => {
  const steps = ['analyze_photo', 'read_crop_guide', 'discover_images', 'ask_farmer', 'present_answer', 'investigate_crop_problem', 'search_rag', 'select_capabilities', 'agent', 'execute_tools', 'verify_claims', 'compose_response'];
  const keys = steps.map(activityLabelKey);
  for (const language of ['en', 'si', 'ta'] as const) {
    for (const key of keys) assert.ok(TRANSLATIONS[language][key], `${language}.${key}`);
  }
  assert.equal(activityLabelKey('analyze_photo'), 'askPhotoChecking');
  assert.equal(activityLabelKey('read_crop_guide'), 'askReadingGuide');
  assert.equal(activityLabelKey('ask_farmer'), 'phaseUnderstanding');
  assert.equal(activityLabelKey('present_answer'), 'phaseAnswering');
  assert.equal(activityLabelKey('inspect_source'), 'askReadingSource');
  assert.equal(JSON.stringify(keys).includes('read_crop_guide'), false);
  assert.equal(phaseForStep('analyze_photo'), 'understanding');
});

test('the strings used for pictures and notes exist in the three languages', () => {
  const keys = ['askNotes', 'askNotesMore', 'askNotesLess', 'askTapToEnlarge', 'askImageUnavailable', 'askOpenInBrowser', 'askClose', 'askFindingPicture', 'askPhotoChecking', 'askCropHelpInstructions', 'learnTab', 'learnTitle', 'learnIntro', 'learnCases', 'learnCrops', 'learnReading', 'learnOpen', 'learnSeen', 'caseBest', 'caseAgreed', 'caseLook', 'caseTodo', 'caseAsk', 'caseSeePrices', 'caseSource', 'caseVideoSinhala', 'agriNewsTitle', 'askVideoUnavailable', 'askMic', 'pushAskBody', 'pushDistrict'];
  for (const language of ['en', 'si', 'ta'] as const) {
    for (const key of keys) assert.ok(TRANSLATIONS[language][key], `${language}.${key}`);
  }
  for (const language of ['en', 'si', 'ta'] as const) {
    assert.match(TRANSLATIONS[language].askNotesMore, /\{count\}/);
    assert.match(TRANSLATIONS[language].askCropHelpInstructions, /photo|ඡායාරූප|பட/);
  }
});

test('field cases are complete in the three languages and have one recommended choice per step', () => {
  assert.equal(new Set(FIELD_CASES.map(({ id }) => id)).size, FIELD_CASES.length);
  for (const item of FIELD_CASES) {
    const words = [item.title, item.scene, ...item.todo, ...(item.source ? [item.source.name] : [])];
    for (const step of item.steps) {
      assert.equal(step.options.filter(({ best }) => best).length, 1, `${item.id}: ${step.ask.en}`);
      words.push(step.ask, step.why, ...step.options.map(({ text }) => text));
    }
    for (const word of words) {
      assert.ok(word.en.trim(), item.id);
      assert.match(word.si, /[\u0D80-\u0DFF]/, `${item.id}: ${word.en}`);
      assert.match(word.ta, /[\u0B80-\u0BFF]/, `${item.id}: ${word.en}`);
      assert.doesNotMatch(word.si, /[\u0B80-\u0BFF]/, `${item.id}: ${word.en}`);
      assert.doesNotMatch(word.ta, /[\u0D80-\u0DFF]/, `${item.id}: ${word.en}`);
    }
    if (item.video) assert.ok(youtubeId(item.video.url), item.id);
  }
});

test('farmers never see school grades or chapters in the farming texts', () => {
  for (const language of ['en', 'si', 'ta'] as const) {
    for (const [key, value] of Object.entries(TRANSLATIONS[language])) {
      if (/^(learn|case)/.test(key)) assert.doesNotMatch(value, /grade|chapter|ශ්‍රේණි|தரம் 1/i, key);
    }
  }
});

test('every guide is complete, readable and has its pictures', () => {
  const pictures = readFileSync(new URL('./data/guidePictures.ts', import.meta.url), 'utf8');
  const digits = (text: string) => (text.replace(/(\d),(\d{3})/g, '$1$2').match(/\d+(?:\.\d+)?/g) ?? []).map(Number).sort().join();
  assert.equal(CROP_GUIDES.length + TOPIC_GUIDES.length, GUIDES.length);
  for (const guide of GUIDES) {
    for (const language of ['en', 'si', 'ta'] as const) assert.doesNotMatch(guideName(guide, language), /^t\d/, guide.id);
    assert.ok(guide.cards.length >= 3 && guide.sources.length, guide.id);
    for (const key of [guide.cover, ...guide.cards.map((card) => card.pic), ...FIELD_CASES.flatMap((item) => [item.pic, ...item.steps.map((step) => step.pic)])]) {
      if (!key) continue;
      assert.ok(pictures.includes(`'${key}'`), key);
      assert.ok(existsSync(new URL(`../assets/guides/${key}.webp`, import.meta.url)), key);
    }
    for (const card of guide.cards) {
      assert.ok(STAGES.includes(card.stage), `${guide.id}: ${card.stage}`);
      for (const words of [card.title, ...card.points, ...(card.look ? [card.look] : [])]) {
        const where = `${guide.id}: ${words.en}`;
        assert.match(words.si, /[\u0D80-\u0DFF]/, where);
        assert.match(words.ta, /[\u0B80-\u0BFF]/, where);
        assert.doesNotMatch(words.en, /[\u0B80-\u0DFF]/, where);
        assert.doesNotMatch(words.si, /[\u0B80-\u0BFF]/, where);
        assert.doesNotMatch(words.ta, /[\u0D80-\u0DFF]/, where);
        // A dose or distance must be the same number in every language.
        assert.equal(digits(words.si), digits(words.en), where);
        assert.equal(digits(words.ta), digits(words.en), where);
      }
    }
  }
});

test('one price per crop: the newest source wins, then HARTI, and old prices drop out', () => {
  const row = (commodity_id: number, source_id: string, date: string) => ({ commodity_id, source_id, date });
  const rows = [
    row(1, 'CBSL', '2026-12-31'), row(1, 'HARTI', '2026-12-22'),
    row(2, 'HARTI_WEEKLY', '2026-12-22'), row(2, 'CBSL', '2026-12-22'), row(2, 'HARTI', '2026-12-22'),
    row(3, 'HARTI_WEEKLY', '2026-11-09'),
    row(4, 'CBSL', '2026-11-09'), row(5, 'HARTI_MONTHLY', '2027-01-01'),
  ];
  assert.deepEqual(newestPerCrop(rows, '2027-01-02').map((item) => item.source_id), ['CBSL', 'HARTI', 'HARTI_WEEKLY']);
});

test('two names for one product become one crop, and varieties stay apart', () => {
  const { crops, shownAs } = mergeSameCrops([{ id: 21, name: 'Tomato' }, { id: 457, name: 'Tomatoes' }, { id: 434, name: 'Samba 1' }, { id: 490, name: 'Brinjals' }]);
  assert.deepEqual(crops.map((crop) => crop.id), [21, 434, 490]);
  assert.equal(shownAs.get(457), 21);
  assert.equal(shownAs.get(490), 490, 'a name whose main crop is missing keeps its own id');
  for (const main of Object.values(SAME_CROP)) assert.ok(!(main in SAME_CROP), main);
});
