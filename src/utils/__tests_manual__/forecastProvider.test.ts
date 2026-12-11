// Phase 41 — manual executable tests for src/forecast/ForecastProvider.ts's
// normalization logic. Compiled with tsc, run with node (no jest in this
// project).

import { mapLegacyPredictions, mapOptionERow } from '../../forecast/ForecastProvider';
import type { Prediction } from '../../types/db';
import type { ForecastPredictionRow } from '../forecastSource';

let failures = 0;
function assert(condition: boolean, message: string) {
  if (!condition) {
    failures += 1;
    console.error(`FAIL: ${message}`);
  } else {
    console.log(`ok: ${message}`);
  }
}

function makeOptionERow(overrides: Partial<ForecastPredictionRow> = {}): ForecastPredictionRow {
  return {
    forecast_id: 'f1', series_id: 's1', commodity_id: 21, market_id: 1, source_id: 'HARTI',
    forecast_date: '2026-08-22', target_date: '2026-08-23', horizon_day: 1, predicted_price_avg: 235,
    strategy: 'naive_persistence', model_version: 'v1.0.0-naive', validation_status: 'UNVALIDATED_7_DAY',
    reliability_class: 'HIGH', routing_reason: 'Default baseline persistence.', generated_by: 'worker',
    created_at: '2026-08-22T21:14:22Z', status: 'ACTIVE', superseded_by: null, correction_reason: null,
    ...overrides,
  };
}

function makeLegacyPrediction(overrides: Partial<Prediction> = {}): Prediction {
  return {
    id: 1, commodity_id: 21, market_id: 1, model_date: '2026-08-20', horizon_day: 1,
    price_low: null, price_high: null, price_avg: 145, created_at: '2026-08-20T00:00:00Z',
    ...overrides,
  };
}

function main() {
  // --- Option E mapping: real fields passed through, nothing invented ---
  {
    const f = mapOptionERow(makeOptionERow(), 'Tomato', 'Dambulla');
    assert(f.source === 'option_e_supabase', 'Option E row maps to source=option_e_supabase');
    assert(f.strategy === 'naive_persistence', 'strategy is a real passthrough field');
    assert(f.predictedPrice === 235, 'predictedPrice is a real passthrough field, not fabricated');
    assert(f.forecastId === 'f1' && f.seriesId === 's1', 'identity fields are passed through');
    assert(f.status === 'ACTIVE', 'status is passed through');
  }

  // --- Legacy mapping: GRU never labeled as a certified strategy ---
  {
    const f = mapLegacyPredictions([makeLegacyPrediction()], 'Tomato', 'Dambulla')[0];
    assert(f.source === 'legacy_supabase', 'legacy row maps to source=legacy_supabase');
    assert(f.strategy === null, 'legacy path never claims a certified Option E strategy name');
    assert(f.forecastId === null && f.seriesId === null, 'legacy prediction has no Option E identity to fabricate');
    assert(f.predictedPrice === 145, 'legacy predictedPrice is the real price_avg value');
  }

  // --- Freshness is always populated, never left undefined ---
  {
    const row = makeOptionERow({ forecast_date: new Date().toISOString().slice(0, 10) });
    const f = mapOptionERow(row, 'Tomato', 'Dambulla');
    assert(['FRESH', 'AGING', 'STALE'].includes(f.freshnessStatus), 'freshnessStatus is always one of the real computed states');
  }

  // --- Never silently defaults predictedPrice to 0 when the row omits a value ---
  {
    const f = mapOptionERow(makeOptionERow({ predicted_price_avg: null as unknown as number }), 'Tomato', 'Dambulla');
    assert(f.predictedPrice === null, 'a missing predicted price stays null, never coerced to 0.00');
  }

  console.log(`\n${failures === 0 ? 'ALL PASSED' : failures + ' FAILED'}`);
  process.exit(failures === 0 ? 0 : 1);
}

main();
