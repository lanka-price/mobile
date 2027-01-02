export type ChartPoint = { value?: number; date?: string };

export function dayNumber(iso: string) {
  return Date.parse(`${iso}T00:00:00Z`) / 86_400_000;
}

/** The label row has its own width budget and includes the endpoints. */
export function axisDates(dates: string[], width: number) {
  if (dates.length < 3) return dates;
  const count = Math.max(2, Math.min(6, Math.floor(width / 72)));
  const first = dayNumber(dates[0]);
  const last = dayNumber(dates[dates.length - 1]);
  return Array.from({ length: count }, (_, index) => {
    const day = Math.round(first + ((last - first) * index) / (count - 1));
    return new Date(day * 86_400_000).toISOString().slice(0, 10);
  }).filter((date, index, ticks) => index === 0 || date !== ticks[index - 1]);
}

export function priceScale(values: number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, max * 0.08, 4);
  const base = 10 ** Math.floor(Math.log10(span / 4));
  const step = base * ([1, 2, 2.5, 5, 10].find((n) => n * base >= span / 4) ?? 10);
  const low = Math.max(0, Math.floor((min - span * 0.09) / step) * step);
  const high = Math.max(low + step * 3, Math.ceil((max + span * 0.09) / step) * step);
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, index) => low + index * step);
  return { low, high, ticks };
}

/** Middles of labels ordered top to bottom: the centre one stays put, the others move until `gap` apart, all inside the chart. */
export function spreadLabels([upper, middle, lower]: number[], gap: number, min: number, max: number): number[] {
  const centre = Math.max(min + gap, Math.min(max - gap, middle));
  return [Math.max(min, Math.min(upper, centre - gap)), centre, Math.min(max, Math.max(lower, centre + gap))];
}

export function definedRuns<T>(points: T[], defined: (point: T) => boolean) {
  const runs: T[][] = [];
  let current: T[] = [];
  for (const point of points) {
    if (!defined(point)) {
      current = [];
    } else {
      if (!current.length) runs.push(current);
      current.push(point);
    }
  }
  return runs;
}

/** Days without a report a compared line may cross; a longer silence leaves a gap. */
export const COMPARE_GAP_DAYS = 10;

/** Recorded prices of one compared line, split where no price was reported for too long. */
export function recordedRuns<T extends ChartPoint>(points: T[]): T[][] {
  const runs: T[][] = [];
  for (const point of points) {
    if (!point.date || point.value == null) continue;
    const before = runs.at(-1)?.at(-1);
    if (before && dayNumber(point.date) - dayNumber(before.date!) <= COMPARE_GAP_DAYS) runs.at(-1)!.push(point);
    else runs.push([point]);
  }
  return runs;
}

/** The price that held on a day: that day's report, or the last one before it while it is still recent. */
export function priceOn<T extends ChartPoint>(points: T[], date: string): T | undefined {
  const point = points.filter((item) => item.date && item.value != null && item.date <= date).at(-1);
  return point && dayNumber(date) - dayNumber(point.date!) <= COMPARE_GAP_DAYS ? point : undefined;
}
