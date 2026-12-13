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

test('official badge slugs match common crop names', () => {
  assert.equal(resolveBadgeSlug('Tomato'), 'tomato');
  assert.equal(resolveBadgeSlug('Big Onion'), 'big-onion');
  assert.equal(resolveBadgeSlug('Green Chilli'), 'green-chilli');
  assert.equal(resolveBadgeSlug('Nadu Rice'), 'nadu-rice');
  assert.equal(resolveBadgeSlug('Papaw'), 'papaya');
  assert.equal(resolveBadgeSlug('Manioc'), 'cassava');
  assert.equal(resolveBadgeSlug('Unknown Crop XYZ'), 'other-products');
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
