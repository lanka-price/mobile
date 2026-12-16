import type { ChartPoint, ChartSeries } from './PriceAreaChart';
import { displayUnit } from '../../utils/format';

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
    const items: ChartPoint[] = axis.map((date) => ({ date, value: byDate.get(date) }));
    return { ...entry, items };
  });
}

export function groupChartSeries(series: ChartSeries[]): Array<[string | null, ChartSeries[]]> {
  const groups = new Map<string, [string | null, ChartSeries[]]>();
  for (const entry of series) {
    const unit = entry.unit ? displayUnit(entry.unit) : null;
    const key = unit?.toLowerCase() ?? entry.id;
    const group = groups.get(key) ?? [unit, []];
    group[1].push(entry);
    groups.set(key, group);
  }
  return [...groups.values()];
}
