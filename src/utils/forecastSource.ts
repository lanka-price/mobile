import type { ForecastExplanation } from '../forecast/types';

// ForecastScreen and DetailScreen read Supabase through this module.
// 'legacy_supabase' reads the `prediction` table. 'option_e_supabase' reads
// `forecast_predictions`. 'option_e_api' has no server behind it.
// Every returned record names which path produced it.
export type ForecastSource = 'legacy_supabase' | 'option_e_api' | 'option_e_supabase';
export const FORECAST_SOURCE: ForecastSource =
  (process.env.EXPO_PUBLIC_FORECAST_SOURCE as ForecastSource) ?? 'option_e_supabase';

export type OptionEForecastRecord = {
  source: 'option_e_api';
  forecast_id: string | null;
  series_id: string;
  commodity: string;
  market: string;
  strategy: string;
  model_version: string | null;
  deployment_status: string;
  evidence_status: string;
  reliability_class: string | null;
  validation_status: string | null;
  horizon: number;
  as_of_date: string;
  forecast_values: Array<Record<string, unknown>>;
};

export type LegacySupabaseForecastRecord = {
  source: 'legacy_supabase';
  commodity_id: number;
  market_id: number;
  model_date: string;
  horizon_day: number;
  price_low: number | null;
  price_high: number | null;
  price_avg: number | null;
};

export type ForecastRecord = OptionEForecastRecord | LegacySupabaseForecastRecord;

type FetchOptionEForecastArgs = {
  apiBaseUrl: string;
  apiKey: string;
  commodity: string;
  market: string;
  horizon?: number;
};

/**
 * Calls the Phase 30 authenticated Option E mobile endpoint
 * (`GET /v2/mobile/forecast`, src/api/main.py). Never falls back to
 * fabricating a forecast value on failure -- callers must handle a thrown
 * error explicitly (e.g. by showing an error state, NOT by silently
 * substituting a GRU/Supabase value and calling it Option E).
 */
export async function fetchOptionEForecast(
  args: FetchOptionEForecastArgs
): Promise<OptionEForecastRecord> {
  const { apiBaseUrl, apiKey, commodity, market, horizon = 7 } = args;
  const url = `${apiBaseUrl}/v2/mobile/forecast?commodity=${encodeURIComponent(
    commodity
  )}&market=${encodeURIComponent(market)}&horizon=${horizon}`;

  const response = await fetch(url, {
    headers: { 'X-API-Key': apiKey },
  });

  if (!response.ok) {
    throw new Error(`Option E forecast request failed: ${response.status} ${response.statusText}`);
  }

  const body = await response.json();
  return {
    source: 'option_e_api',
    forecast_id: body.forecast_id ?? null,
    series_id: body.series_id,
    commodity: body.commodity,
    market: body.market,
    strategy: body.strategy,
    model_version: body.model_version ?? null,
    deployment_status: body.deployment_status,
    evidence_status: body.evidence_status,
    reliability_class: body.reliability_class ?? null,
    validation_status: body.validation_status ?? null,
    horizon: body.horizon,
    as_of_date: body.as_of_date,
    forecast_values: body.forecast_values ?? [],
  };
}

// --- Phase 37: Supabase-direct Option E read path -----------------------

/** Minimal shape of a `forecast_predictions` row as returned by Supabase (snake_case, matches the live schema exactly). */
export type ForecastPredictionRow = {
  explanation?: ForecastExplanation | null;
  forecast_id: string;
  series_id: string;
  commodity_id: number;
  market_id: number;
  source_id: string;
  forecast_date: string;
  target_date: string;
  horizon_day: number;
  predicted_price_avg: number;
  predicted_low_avg?: number | null;
  predicted_high_avg?: number | null;
  training_run_id?: string | null;
  strategy: string;
  model_version: string | null;
  validation_status: string;
  reliability_class: string | null;
  routing_reason: string | null;
  generated_by: string;
  created_at: string;
  // Phase 38: lineage columns (server/prisma/migrations/20260826_add_forecast_lineage).
  // A corrected forecast's OLD row is never deleted -- it's marked
  // SUPERSEDED and left in place as historical evidence, with a NEW row
  // (different forecast_id, and since series_id is source-prefixed,
  // usually a different series_id) taking over as ACTIVE. Without
  // filtering on `status`, a query by commodity_id/market_id alone can
  // return BOTH the old and new row for the same forecast_date once a
  // correction has happened -- this is exactly what the `.eq('status', 'ACTIVE')`
  // filter below exists to prevent.
  status: 'ACTIVE' | 'SUPERSEDED';
  superseded_by: string | null;
  correction_reason: string | null;
};

/** Minimal Supabase client surface this module needs -- avoids importing the full supabase-js type here. */
type SupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: unknown) => any;
    };
  };
};

/** Columns actually needed for a list/overview screen -- deliberately not `select('*')`. */
const OVERVIEW_COLUMNS =
  'forecast_id,series_id,commodity_id,market_id,source_id,forecast_date,target_date,horizon_day,predicted_price_avg,strategy,model_version,validation_status,reliability_class,routing_reason,generated_by,created_at,status,superseded_by,correction_reason';

/**
 * Reads Option E forecasts directly from Supabase's `forecast_predictions`
 * table for one commodity_id/market_id pair -- no FastAPI dependency, no
 * new credential (uses the same publishable-key client already injected
 * by the caller for price history). Returns every horizon-day row for the
 * most recent `forecast_date` among ACTIVE rows only, or `[]` if none
 * exist yet for this pair (never fabricated, never a fallback to
 * GRU/`prediction`, and never a superseded/corrected-away row).
 */
export async function fetchOptionEForecastFromSupabase(
  supabase: SupabaseLike,
  args: { commodityId: number; marketId: number }
): Promise<ForecastPredictionRow[]> {
  const { data, error } = await supabase
    .from('forecast_predictions')
    .select('*')
    .eq('commodity_id', args.commodityId)
    .eq('market_id', args.marketId)
    .eq('status', 'ACTIVE');

  if (error) {
    throw new Error(`Option E Supabase forecast query failed: ${String((error as { message?: string }).message ?? error)}`);
  }

  const rows = (data ?? []) as ForecastPredictionRow[];
  if (rows.length === 0) return [];

  const latestForecastDate = rows.reduce(
    (max, r) => (r.forecast_date > max ? r.forecast_date : max),
    rows[0].forecast_date
  );
  const latest = rows.filter((row) => row.forecast_date === latestForecastDate)
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.forecast_id.localeCompare(a.forecast_id));
  const batch = latest[0];
  const byDate = new Map<string, ForecastPredictionRow>();
  for (const row of latest) {
    if (row.series_id !== batch.series_id || row.model_version !== batch.model_version ||
        row.training_run_id !== batch.training_run_id || byDate.has(row.target_date)) continue;
    byDate.set(row.target_date, row);
  }
  return [...byDate.values()].sort((a, b) => a.target_date.localeCompare(b.target_date));
}

/**
 * Phase 41: an overview/list screen (e.g. ForecastScreen) needs every
 * horizon of every currently-ACTIVE series (to draw each card's 7-day
 * sparkline), but never the SUPERSEDED lineage history and never a
 * `select('*')` over unused columns. Server-side filtering on
 * `status = 'ACTIVE'` alone already excludes 441 SUPERSEDED rows (2,793
 * total -> 2,352 fetched), which is the real, measurable difference
 * between this and "download the entire forecast table."
 */
export async function fetchAllActiveOptionEForecastOverview(
  supabase: SupabaseLike
): Promise<ForecastPredictionRow[]> {
  const { data, error } = await supabase
    .from('forecast_predictions')
    .select(OVERVIEW_COLUMNS)
    .eq('status', 'ACTIVE');

  if (error) {
    throw new Error(`Option E Supabase overview query failed: ${String((error as { message?: string }).message ?? error)}`);
  }
  return (data ?? []) as ForecastPredictionRow[];
}

// --- Phase 40: mobile-side freshness contract ----------------------------
//
// Mirrors src/forecasting/intelligence/data_freshness_intelligence.py's
// FreshnessAnalyzer thresholds exactly (HARTI daily: FRESH <=2d, AGING
// <=5d, else STALE; CBSL weekly: FRESH <=8d, AGING <=14d, else STALE).
// Phase 39 proved `forecast_date` always equals the underlying actual
// data's latest date, so `forecast_date`'s own age is an exact, sufficient
// proxy for source-data freshness -- mobile needs no separate canonical-DB
// access to compute this correctly.
export type MobileFreshness = 'FRESH' | 'AGING' | 'STALE';

export function computeMobileFreshness(
  forecastDate: string,
  sourceId: string,
  now: Date = new Date()
): MobileFreshness {
  const forecast = new Date(`${forecastDate.slice(0, 10)}T00:00:00Z`);
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const ageDays = Math.max(0, Math.round((today.getTime() - forecast.getTime()) / 86400000));

  const isCbsl = sourceId.toUpperCase() === 'CBSL';
  if (isCbsl) {
    if (ageDays <= 8) return 'FRESH';
    if (ageDays <= 14) return 'AGING';
    return 'STALE';
  }
  if (ageDays <= 2) return 'FRESH';
  if (ageDays <= 5) return 'AGING';
  return 'STALE';
}

// Phase 41: product-facing wording for each freshness state. AGING is
// worded as "waiting for source" -- the Phase 39/40 backend root-cause
// finding is that every AGING/STALE case traces to the underlying source
// feed lagging or stopping, never a forecasting/worker failure -- so the
// mobile copy must not imply "forecasting failed" for either state, and
// must not imply "current" for STALE. No date is hardcoded; the caller
// always derives the state from the real `forecast_date`/`source_id`.
export function freshnessMessage(state: MobileFreshness | 'MISSING_FORECAST'): string {
  switch (state) {
    case 'FRESH':
      return 'Source data is current.';
    case 'AGING':
      return 'Latest source data is not currently arriving. Forecast freshness may be limited.';
    case 'STALE':
      return 'Forecast data may be outdated.';
    case 'MISSING_FORECAST':
      return 'No forecast is currently available for this product.';
  }
}
