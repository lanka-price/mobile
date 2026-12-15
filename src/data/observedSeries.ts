import type { Price } from '../types/db';
import { displayUnit } from '../utils/format';

type Observation = Pick<Price, 'id' | 'date' | 'price_avg' | 'source_id' | 'unit'>;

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
