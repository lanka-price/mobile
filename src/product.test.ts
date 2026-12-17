import { axisDates, definedRuns, priceScale } from './components/charts/chartGeometry';
import { mapOptionERow, upcomingForecasts } from './forecast/ForecastProvider';
import type { ForecastPredictionRow } from './utils/forecastSource';
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAskPayload } from './ask/payload.js';
import { clipExcerpt, usableTable } from './ask/evidence.js';
import { progressPhases, phaseForStep } from './ask/progress.js';
import { uniqueLines } from './ask/answers.js';
import { formatQuotedPrice, isStalePrice } from './utils/format.js';
import { safeHttpUrl } from './utils/links.js';
import { preferredMarket } from './data/marketPreference.js';
import { TRANSLATIONS } from './i18n/translations.js';
import { resolveBadgeSlug } from './components/icons/badgeSlug.js';
import { observedSeries, seasonWindows } from './data/observedSeries.js';
import { alignSeriesByDate, groupChartSeries } from './components/charts/alignSeries.js';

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

test('compare aligns recorded dates without filling a missing quote and keeps units on separate axes', () => {
  const series = [
    { id: 'a', label: 'A', color: '#000', unit: 'Rs./kg', items: [{ date: '2026-12-10', value: 200 }] },
    { id: 'b', label: 'B', color: '#111', unit: 'Rs/kg', items: [{ date: '2026-12-11', value: 250 }] },
    { id: 'c', label: 'C', color: '#222', unit: 'Rs/Nut', items: [{ date: '2026-12-11', value: 120 }] },
  ];
  const groups = groupChartSeries(series);
  assert.deepEqual(groups.map(([unit, entries]) => [unit, entries.map(({ id }) => id)]), [['kg', ['a', 'b']], ['Nut', ['c']]]);
  const aligned = alignSeriesByDate(groups[0][1]);
  assert.deepEqual(aligned.map(({ items }) => items.map(({ value }) => value)), [[200, undefined], [undefined, 250]]);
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
