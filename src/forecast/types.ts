// Phase 41 — Canonical mobile forecast domain contract.
//
// The UI must never know whether a forecast came from Option E or the
// legacy GRU/Supabase `prediction` table -- it consumes this normalized
// shape only. Every field here is a real, already-existing production
// field (from `forecast_predictions` for Option E, or a null/defaulted
// equivalent for the legacy path) -- nothing here is invented.

export type ForecastSourceKind = 'option_e_supabase' | 'legacy_supabase';

export type ForecastFreshnessState = 'FRESH' | 'AGING' | 'STALE' | 'MISSING_FORECAST';

/** One fact the model used; `effect` is how many percent it moved the forecast. Written by backend/ml/forecasting/explain.py. */
export type ForecastReason = { code: string; effect: number; value?: number; days?: number; place?: string };
export type ForecastExplanation = {
  today: number;
  change: number;
  advice: 'sell' | 'wait' | 'none';
  /** Share of past forecasts of this size after which the price rose or fell by more than 2%. */
  rose: number;
  fell: number;
  cases: number;
  /** Mean test error in percent for this crop and market. */
  error: number | null;
  reasons: ForecastReason[];
};

/** Canonical, source-agnostic forecast point the UI renders. */
export type Forecast = {
  forecastId: string | null;
  seriesId: string | null;
  product: string;
  market: string;
  forecastDate: string;
  targetDate: string | null;
  horizonDays: number;
  predictedPrice: number | null;
  predictedLow: number | null;
  predictedHigh: number | null;
  strategy: string | null;
  modelVersion: string | null;
  validationStatus: string | null;
  reliabilityClass: string | null;
  routingReason: string | null;
  explanation: ForecastExplanation | null;
  freshnessStatus: ForecastFreshnessState;
  source: ForecastSourceKind;
  createdAt: string | null;
  status: 'ACTIVE' | 'SUPERSEDED' | null;
};
