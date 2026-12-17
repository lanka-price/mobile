import type { Price } from '../types/db';
import { addDays, displayUnit } from '../utils/format';

type Observation = Pick<Price, 'id' | 'date' | 'price_avg' | 'source_id' | 'unit'>;

export function seasonWindows(anchor: string) {
  const [year, month, day] = anchor.split('-').map(Number);
  const previousYearDay = Math.min(day, new Date(Date.UTC(year - 1, month, 0)).getUTCDate());
  const lastYearEnd = `${year - 1}-${anchor.slice(5, 7)}-${String(previousYearDay).padStart(2, '0')}`;
  return {
    recent: { start: addDays(anchor, -29), end: anchor },
    lastYear: { start: addDays(lastYearEnd, -29), end: lastYearEnd },
    previous: { start: addDays(anchor, -59), end: addDays(anchor, -30) },
  };
}

export function samePriceSeries(left: Observation, right: Observation): boolean {
  return left.source_id === right.source_id &&
    (left.unit ? displayUnit(left.unit).toLowerCase() : null) === (right.unit ? displayUnit(right.unit).toLowerCase() : null);
}

/** One observed value per day, anchored to the newest series. Prefer HARTI for a same-day tie. */
export function observedSeries<T extends Observation>(rows: T[], anchor?: Observation): T[] {
  const ordered = rows.filter((row) => Number.isFinite(row.price_avg) && row.price_avg > 0).sort((a, b) =>
    b.date.localeCompare(a.date) || Number(b.source_id === 'HARTI') - Number(a.source_id === 'HARTI') || b.id - a.id,
  );
  const reference = anchor ?? ordered[0];
  if (!reference) return [];
  const byDate = new Map<string, T>();
  for (const row of ordered) {
    if (samePriceSeries(row, reference) && !byDate.has(row.date)) byDate.set(row.date, row);
  }
  return [...byDate.values()].reverse();
}
