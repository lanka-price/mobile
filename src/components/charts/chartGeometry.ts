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
