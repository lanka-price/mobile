import type { ChartPoint, ChartSeries } from './PriceAreaChart';

/** Align several irregular recorded series onto one date axis without inventing prices. */
export function alignSeriesByDate(series: ChartSeries[]): ChartSeries[] {
  const dates = new Set<string>();
  for (const entry of series) {
    for (const point of entry.items) {
      if (point.date) dates.add(point.date);
    }
  }
  const axis = [...dates].sort();
  if (axis.length === 0) return series;

  return series.map((entry) => {
    const byDate = new Map(entry.items.filter((p) => p.date).map((p) => [p.date as string, p.value]));
    const items: ChartPoint[] = axis.map((date) => {
      const value = byDate.get(date);
      return value == null ? { date, value: Number.NaN } : { date, value };
    });
    // gifted-charts skips NaN better if we drop leading/trailing-only holes kept as NaN —
    // replace NaN with a tiny sentinel then hide via chart? Simpler: keep last known visually
    // is wrong. Use 0 with hide — no. Filter: LineChart needs continuous arrays.
    // Use previous approach from legacy: leave undefined by casting.
    return {
      ...entry,
      items: items.map((point) =>
        Number.isFinite(point.value) ? point : ({ date: point.date } as ChartPoint)
      ),
    };
  });
}

export function forecastGuideLevels(
  predictions: Array<{ predictedPrice?: number | null; price_avg?: number | null; price_low?: number | null; price_high?: number | null }>
): { min: number; avg: number; max: number } | null {
  const avgs = predictions
    .map((row) => row.predictedPrice ?? row.price_avg)
    .filter((value): value is number => value != null && Number.isFinite(value));
  if (avgs.length === 0) return null;
  const lows = predictions
    .map((row) => row.price_low)
    .filter((value): value is number => value != null && Number.isFinite(value));
  const highs = predictions
    .map((row) => row.price_high)
    .filter((value): value is number => value != null && Number.isFinite(value));
  const avg = avgs.reduce((sum, value) => sum + value, 0) / avgs.length;
  const min = lows.length ? Math.min(...lows) : Math.min(...avgs);
  const max = highs.length ? Math.max(...highs) : Math.max(...avgs);
  if (!(Number.isFinite(min) && Number.isFinite(avg) && Number.isFinite(max))) return null;
  if (min === max) return null;
  return { min, avg, max };
}
