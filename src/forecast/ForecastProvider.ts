// Phase 41 — Forecast source boundary.
//
// Wraps the existing, already-tested query functions in
// ../utils/forecastSource.ts (unmodified logic, not rewritten) and
// normalizes either source's real rows into the canonical `Forecast[]`
// shape. This is the ONLY place in the app that should know two sources
// exist; every screen consumes `Forecast[]` only.

import {
  fetchOptionEForecastFromSupabase,
  computeMobileFreshness,
  FORECAST_SOURCE,
  type ForecastPredictionRow,
} from '../utils/forecastSource';
import type { Prediction } from '../types/db';
import type { Forecast, ForecastFreshnessState } from './types';

type SupabaseLike = Parameters<typeof fetchOptionEForecastFromSupabase>[0];

function mapOptionERow(row: ForecastPredictionRow, product: string, market: string): Forecast {
  const freshness: ForecastFreshnessState = computeMobileFreshness(row.forecast_date, row.source_id);
  const price = Number.isFinite(row.predicted_price_avg) ? row.predicted_price_avg : null;
  const low = row.predicted_low_avg;
  const high = row.predicted_high_avg;
  const hasBounds = price != null && low != null && high != null && Number.isFinite(low) &&
    Number.isFinite(high) && low >= 0 && low <= price && high >= price;
  return {
    forecastId: row.forecast_id,
    seriesId: row.series_id,
    product,
    market,
    forecastDate: row.forecast_date,
    targetDate: row.target_date,
    horizonDays: row.horizon_day,
    predictedPrice: price,
    predictedLow: hasBounds ? low : null,
    predictedHigh: hasBounds ? high : null,
    strategy: row.strategy,
    modelVersion: row.model_version,
    validationStatus: row.validation_status,
    reliabilityClass: row.reliability_class,
    routingReason: row.routing_reason,
    explanation: row.explanation ?? null,
    freshnessStatus: freshness,
    source: 'option_e_supabase',
    createdAt: row.created_at,
    status: row.status,
  };
}

function mapLegacyRow(row: Prediction, product: string, market: string): Forecast {
  // The legacy `prediction` table has no source_id column -- HARTI is the
  // only source the GRU pipeline ever consumed, so that is a real,
  // documented assumption here, not an invented value.
  const freshness: ForecastFreshnessState = computeMobileFreshness(row.model_date, 'HARTI') as ForecastFreshnessState;
  return {
    forecastId: null,
    seriesId: null,
    product,
    market,
    forecastDate: row.model_date,
    targetDate: null,
    horizonDays: row.horizon_day,
    predictedPrice: row.price_avg,
    predictedLow: row.price_low,
    predictedHigh: row.price_high,
    strategy: null, // legacy GRU/ONNX is not part of the certified Option E strategy set
    modelVersion: null,
    validationStatus: null,
    reliabilityClass: null,
    routingReason: null,
    explanation: null,
    freshnessStatus: freshness,
    source: 'legacy_supabase',
    createdAt: row.created_at,
    status: null,
  };
}

/**
 * Fetches the latest forecast for one product/market pair from whichever
 * source `FORECAST_SOURCE` selects, already normalized. Empty array means
 * "no forecast exists" -- never a fabricated/default value.
 */
export async function getForecastForSeries(
  supabase: SupabaseLike,
  args: { commodityId: number; marketId: number; product: string; market: string }
): Promise<Forecast[]> {
  if (FORECAST_SOURCE !== 'legacy_supabase') {
    const rows = await fetchOptionEForecastFromSupabase(supabase, {
      commodityId: args.commodityId,
      marketId: args.marketId,
    });
    return rows.map((r) => mapOptionERow(r, args.product, args.market));
  }

  // legacy_supabase — read the GRU `prediction` table when rows exist.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = supabase as any;
  const { data, error } = await client
    .from('prediction')
    .select('commodity_id, market_id, model_date, horizon_day, price_avg, price_low, price_high, created_at')
    .eq('commodity_id', args.commodityId)
    .eq('market_id', args.marketId)
    .order('model_date', { ascending: false })
    .limit(60);

  if (error) throw error;
  if (!data?.length) return [];
  const rows = data as Prediction[];
  const latest = rows[0].model_date;
  return mapLegacyPredictions(
    rows.filter((row) => row.model_date === latest),
    args.product,
    args.market
  );
}

/** Normalizes an already-fetched batch of legacy `prediction` rows (ForecastScreen's existing query shape). */
export function mapLegacyPredictions(rows: Prediction[], product: string, market: string): Forecast[] {
  return rows.map((r) => mapLegacyRow(r, product, market));
}

/** A forecast continues the drawn line only if it started from the price the chart shows for that day (same source, not corrected since). */
export function startsFromChart(rows: Forecast[], items: { date?: string; value?: number | null }[]): boolean {
  const start = rows[0]?.explanation?.today;
  if (start == null) return true;
  const drawn = items.find((item) => item.date === rows[0].forecastDate)?.value;
  return drawn != null && Math.abs(drawn - start) <= 0.01 * start;
}

export function upcomingForecasts(rows: Forecast[], observedDate?: string, now = new Date()): Forecast[] {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
  return rows.filter((row) => row.status === 'ACTIVE' && row.targetDate != null &&
    row.targetDate >= today && (!observedDate || row.targetDate > observedDate) &&
    row.predictedPrice != null && Number.isFinite(row.predictedPrice) && row.predictedPrice > 0);
}

export { mapOptionERow };
