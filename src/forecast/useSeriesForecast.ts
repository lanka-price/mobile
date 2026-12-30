import { useEffect, useState } from 'react';
import type { ChartPoint } from '../components/charts/chartGeometry';
import { getForecastForSeries, startsFromChart, upcomingForecasts } from './ForecastProvider';
import { supabase } from '../utils/supabase';
import { displayUnit } from '../utils/format';
import type { Forecast } from './types';

type State = { status: 'loading' | 'ready' | 'error' | 'unsupported'; rows: Forecast[] };

export function useSeriesForecast(commodityId?: number, marketId?: number, unit?: string | null, items: ChartPoint[] = []) {
  const observedDate = items.at(-1)?.date;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; state: State }>();
  const enabled = commodityId != null && marketId != null && unit != null && displayUnit(unit).toLowerCase() === 'kg';
  const key = `${commodityId}:${marketId}:${observedDate}:${attempt}`;

  useEffect(() => {
    if (!enabled || commodityId == null || marketId == null) return;
    let alive = true;
    getForecastForSeries(supabase as never, { commodityId, marketId, product: '', market: '' })
      .then((rows) => {
        if (alive) setResult({ key, state: { status: 'ready', rows } });
      })
      .catch(() => {
        if (alive) setResult({ key, state: { status: 'error', rows: [] } });
      });
    return () => { alive = false; };
  }, [commodityId, marketId, enabled, key]);

  const state: State = !enabled ? { status: 'unsupported', rows: [] }
    : result?.key === key ? result.state : { status: 'loading', rows: [] };
  // Older rows forecast single days and carry no explanation; only the week forecast is shown.
  const week = state.rows.filter((row) => row.explanation && row.predictedLow != null && row.predictedHigh != null);
  const rows = startsFromChart(week, items) ? upcomingForecasts(week, observedDate) : [];
  return { status: state.status, rows, retry: () => setAttempt((value) => value + 1) };
}
