import type { ChartSeries } from './PriceAreaChart';
import { displayUnit } from '../../utils/format';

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
