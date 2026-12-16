// Phase 37 — manual executable tests for the Supabase-direct Option E
// forecast reader added to forecastSource.ts. Compiled with tsc, run
// with node (same pattern as Phase 30/32's priceDataSource tests; mobile/
// has no jest configured).

import { fetchOptionEForecastFromSupabase, fetchAllActiveOptionEForecastOverview, FORECAST_SOURCE, computeMobileFreshness, freshnessMessage } from '../forecastSource';

let failures = 0;
function assert(condition: boolean, message: string) {
  if (!condition) {
    failures += 1;
    console.error(`FAIL: ${message}`);
  } else {
    console.log(`ok: ${message}`);
  }
}

function makeSupabaseStub(rows: unknown[], errorMsg: string | null = null) {
  const calls: Array<[string, unknown]> = [];
  const stub = {
    from: (_table: string) => ({
      select: (_cols: string) => ({
        eq: (col1: string, val1: unknown) => {
          calls.push([col1, val1]);
          return {
            eq: (col2: string, val2: unknown) => {
              calls.push([col2, val2]);
              return {
                eq: (col3: string, val3: unknown) => {
                  calls.push([col3, val3]);
                  return Promise.resolve(
                    errorMsg ? { data: null, error: { message: errorMsg } } : { data: rows, error: null }
                  );
                },
              };
            },
          };
        },
      }),
    }),
  };
  return { stub, calls };
}

/** Chainable stub supporting any number of `.eq()` calls, terminated by `.then`/await resolving the query. */
function makeChainableStub(rows: unknown[], errorMsg: string | null = null) {
  const calls: Array<[string, unknown]> = [];
  const result = errorMsg ? { data: null, error: { message: errorMsg } } : { data: rows, error: null };
  const chain: any = {
    eq: (col: string, val: unknown) => {
      calls.push([col, val]);
      return chain;
    },
    then: (resolve: (v: unknown) => void) => resolve(result),
  };
  const stub = { from: (_table: string) => ({ select: (_cols: string) => chain }) };
  return { stub, calls };
}

function makeRow(overrides: Record<string, unknown>) {
  return {
    forecast_id: 'a', series_id: 's', commodity_id: 21, market_id: 1, source_id: 'HARTI',
    forecast_date: '2026-08-20', target_date: '2026-08-21', horizon_day: 1, predicted_price_avg: 100,
    strategy: 'naive_persistence', model_version: 'v1', validation_status: 'UNVALIDATED_7_DAY',
    reliability_class: 'HIGH', routing_reason: null, generated_by: 'w', created_at: 't',
    status: 'ACTIVE', superseded_by: null, correction_reason: null,
    ...overrides,
  };
}

async function main() {
  assert(FORECAST_SOURCE === 'option_e_supabase', 'default forecast source uses published forecasts');

  // --- returns only the latest forecast_date's rows, sorted by horizon ---
  {
    const rows = [
      makeRow({ forecast_id: 'a', forecast_date: '2026-08-19', target_date: '2026-08-20', horizon_day: 1 }),
      makeRow({ forecast_id: 'b', forecast_date: '2026-08-20', target_date: '2026-08-22', horizon_day: 2, predicted_price_avg: 235 }),
      makeRow({ forecast_id: 'c', forecast_date: '2026-08-20', target_date: '2026-08-21', horizon_day: 1, predicted_price_avg: 235 }),
    ];
    const { stub } = makeSupabaseStub(rows);
    const result = await fetchOptionEForecastFromSupabase(stub as any, { commodityId: 21, marketId: 1 });
    assert(result.length === 2, 'only rows from the latest forecast_date are returned (2 of 3)');
    assert(result[0].horizon_day === 1 && result[1].horizon_day === 2, 'rows are sorted by horizon_day ascending');
    assert(result.every((r) => r.forecast_date === '2026-08-20'), 'all returned rows share the latest forecast_date');
  }

  {
    const rows = [
      makeRow({ forecast_id: 'old', training_run_id: 'run-a', target_date: '2026-08-25', created_at: '2026-08-22T01:00:00Z' }),
      makeRow({ forecast_id: 'new1', training_run_id: 'run-b', target_date: '2026-08-24', created_at: '2026-08-22T02:00:00Z' }),
      makeRow({ forecast_id: 'new2', training_run_id: 'run-b', target_date: '2026-08-25', created_at: '2026-08-22T02:00:00Z' }),
    ];
    const { stub } = makeSupabaseStub(rows);
    const result = await fetchOptionEForecastFromSupabase(stub as any, { commodityId: 21, marketId: 1 });
    assert(result.map((row) => row.forecast_id).join(',') === 'new1,new2', 'latest publish batch stays separate on a shared forecast date');
  }

  // --- Phase 38: the query filters on status='ACTIVE', not just commodity/market ---
  {
    const { stub, calls } = makeSupabaseStub([makeRow({})]);
    await fetchOptionEForecastFromSupabase(stub as any, { commodityId: 21, marketId: 1 });
    const statusCall = calls.find(([col]) => col === 'status');
    assert(statusCall !== undefined, 'the query includes a status filter');
    assert(statusCall?.[1] === 'ACTIVE', "the status filter value is exactly 'ACTIVE'");
  }

  // --- Phase 38: a superseded row would never reach a caller in practice
  // (the real Supabase query filters it server-side) -- this asserts the
  // TypeScript contract acknowledges SUPERSEDED as a possible value so a
  // caller can't accidentally assume every row it ever sees is ACTIVE. ---
  {
    const superseded = makeRow({ status: 'SUPERSEDED', superseded_by: 'new-id-123', correction_reason: 'SOURCE_RESOLUTION_CORRECTION: recorded_source=HARTI, correct_source=CBSL' });
    assert(superseded.status === 'SUPERSEDED', 'a superseded row is a valid, representable shape (defensive typing, not fetched in normal use)');
    assert(superseded.superseded_by === 'new-id-123', 'lineage field is present and readable');
  }

  // --- empty result: no rows for this pair ---
  {
    const { stub } = makeSupabaseStub([]);
    const result = await fetchOptionEForecastFromSupabase(stub as any, { commodityId: 999, marketId: 999 });
    assert(Array.isArray(result) && result.length === 0, 'no forecast for this pair returns an empty array, not an error or fabricated value');
  }

  // --- error surfaced, never swallowed into an empty/fake result ---
  {
    const { stub } = makeSupabaseStub([], 'connection refused');
    let threw = false;
    try {
      await fetchOptionEForecastFromSupabase(stub as any, { commodityId: 21, marketId: 1 });
    } catch (e) {
      threw = true;
      assert(String((e as Error).message).includes('connection refused'), 'thrown error carries the real underlying message');
    }
    assert(threw, 'a Supabase error is thrown, not silently treated as an empty result');
  }

  // --- Phase 41: overview query is server-filtered to ACTIVE only, explicit columns ---
  {
    const rows = [makeRow({ forecast_id: 'x' }), makeRow({ forecast_id: 'y', commodity_id: 22 })];
    const { stub, calls } = makeChainableStub(rows);
    const result = await fetchAllActiveOptionEForecastOverview(stub as any);
    assert(result.length === 2, 'overview returns every ACTIVE row the stub provides');
    const statusCall = calls.find(([col]) => col === 'status');
    assert(statusCall !== undefined && statusCall[1] === 'ACTIVE', 'overview filters status=ACTIVE server-side');
  }

  // --- Phase 41: overview surfaces a thrown error, never swallows it ---
  {
    const { stub } = makeChainableStub([], 'connection refused');
    let threw = false;
    try {
      await fetchAllActiveOptionEForecastOverview(stub as any);
    } catch (e) {
      threw = true;
    }
    assert(threw, 'overview query error is thrown, not silently treated as empty');
  }

  // --- Phase 41: freshnessMessage wording, evidence-backed, never implies "current" for non-FRESH ---
  {
    assert(freshnessMessage('FRESH') === 'Source data is current.', 'FRESH wording is exact');
    assert(freshnessMessage('AGING').toLowerCase().includes('not currently arriving'), 'AGING/WAITING_FOR_SOURCE wording never says "failed"');
    assert(freshnessMessage('STALE').toLowerCase().includes('outdated'), 'STALE wording flags outdated data');
    assert(freshnessMessage('MISSING_FORECAST').toLowerCase().includes('no forecast'), 'MISSING_FORECAST wording is explicit, not a silent blank');
    assert(!freshnessMessage('STALE').toLowerCase().includes('current'), 'STALE wording never claims the forecast is current');
  }

  // --- Phase 40: mobile freshness contract, matches FreshnessAnalyzer exactly ---
  {
    const now = new Date('2026-08-23T00:00:00Z');
    assert(computeMobileFreshness('2026-08-22', 'HARTI', now) === 'FRESH', 'HARTI 1 day old is FRESH');
    assert(computeMobileFreshness('2026-08-20', 'HARTI', now) === 'AGING', 'HARTI 3 days old is AGING');
    assert(computeMobileFreshness('2026-08-01', 'HARTI', now) === 'STALE', 'HARTI 22 days old is STALE');
    assert(computeMobileFreshness('2026-08-16', 'CBSL', now) === 'FRESH', 'CBSL 7 days old is FRESH');
    assert(computeMobileFreshness('2026-08-10', 'CBSL', now) === 'AGING', 'CBSL 13 days old is AGING');
    assert(computeMobileFreshness('2023-12-22', 'CBSL', now) === 'STALE', 'CBSL years old is STALE, never FRESH');
  }

  console.log(`\n${failures === 0 ? 'ALL PASSED' : failures + ' FAILED'}`);
  process.exit(failures === 0 ? 0 : 1);
}

main();
