import type { Price, Prediction } from '../types/db';

/** Commodities with trained GRU forecast models. */
export const KEY_COMMODITIES = ['Tomato', 'Beans', 'Carrot', 'Capsicum'] as const;

export const MODELED_COMMODITIES = ['Tomato', 'Beans', 'Carrot', 'Capsicum'] as const;

export function formatPrice(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return `Rs ${Math.round(value).toLocaleString()}`;
}

export function formatPriceCompact(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return `Rs ${Math.round(value).toLocaleString()}/kg`;
}

export function formatDateLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function formatFullDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** date + horizonDay days, as YYYY-MM-DD. */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatCategory(category: string): string {
  return category.replace(/_/g, ' ');
}

export interface PeriodStats {
  low: number | null;
  high: number | null;
  avg: number | null;
}

export function priceStats(prices: Price[]): PeriodStats {
  if (prices.length === 0) return { low: null, high: null, avg: null };
  let low = Infinity;
  let high = -Infinity;
  let sum = 0;
  let count = 0;
  for (const p of prices) {
    if (p.price_low != null) low = Math.min(low, p.price_low);
    if (p.price_high != null) high = Math.max(high, p.price_high);
    if (p.price_avg != null) {
      sum += p.price_avg;
      count += 1;
    }
  }
  return {
    low: low === Infinity ? null : low,
    high: high === -Infinity ? null : high,
    avg: count === 0 ? null : sum / count,
  };
}

export function predictionStats(predictions: Prediction[]): PeriodStats {
  if (predictions.length === 0) return { low: null, high: null, avg: null };
  let low = Infinity;
  let high = -Infinity;
  let sum = 0;
  let count = 0;
  for (const p of predictions) {
    if (p.price_low != null) low = Math.min(low, p.price_low);
    if (p.price_high != null) high = Math.max(high, p.price_high);
    if (p.price_avg != null) {
      sum += p.price_avg;
      count += 1;
    }
  }
  return {
    low: low === Infinity ? null : low,
    high: high === -Infinity ? null : high,
    avg: count === 0 ? null : sum / count,
  };
}
