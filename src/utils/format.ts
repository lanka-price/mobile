import type { Price, Prediction } from '../types/db';

/** Crops a Sri Lankan vegetable farmer checks first. Names match the commodity table. */
export const FARMER_CROPS = [
  'Tomato',
  'Beans',
  'Carrot',
  'Cabbage',
  'Potato',
  'Big Onion',
  'Brinjal',
  'Green Chilli',
  'Capsicum',
  'Pumpkin',
] as const;

/** Commodities with trained GRU forecast models. */
export const KEY_COMMODITIES = ['Tomato', 'Beans', 'Carrot', 'Capsicum'] as const;

export const MODELED_COMMODITIES = ['Tomato', 'Beans', 'Carrot', 'Capsicum'] as const;

const LOCALE = { en: 'en-GB', si: 'si-LK', ta: 'ta-LK' } as const;

/** Storage may say `Rs/kg` or `Rs./kg`. The screen shows the measure once. */
export function displayUnit(unit?: string | null): string {
  if (!unit) return 'kg';
  const cleaned = unit.trim().replace(/^rs\.?\s*/i, '').replace(/^\//, '').trim();
  if (!cleaned || /^kg$/i.test(cleaned)) return 'kg';
  if (/egg/i.test(cleaned)) return 'egg';
  if (/^l(itre|iter)?$/i.test(cleaned)) return 'L';
  if (/^g(ram)?s?$/i.test(cleaned)) return 'g';
  return cleaned;
}

export function formatQuotedPrice(value: number | null | undefined, unit?: string | null, maximumFractionDigits = 0): string {
  if (value == null || Number.isNaN(value)) return '—';
  return `Rs. ${value.toLocaleString(undefined, { maximumFractionDigits })}/${displayUnit(unit)}`;
}

export function formatPrice(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return `Rs. ${Math.round(value).toLocaleString()}`;
}

export function formatPriceCompact(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return `Rs ${Math.round(value).toLocaleString()}/kg`;
}

/** "1 Dec – 30 Dec 2026" in the farmer's language. */
export function formatDateRange(start: string, end: string, language: 'en' | 'si' | 'ta' = 'en'): string {
  const locale = LOCALE[language];
  const from = new Date(`${start}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const to = new Date(`${end}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  return `${from} – ${to}`;
}

export function formatFullDate(iso: string, language: 'en' | 'si' | 'ta' = 'en'): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(LOCALE[language], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** A market report older than two days is shown as waiting for the next publication. */
export function isStalePrice(iso: string | null | undefined): boolean {
  if (!iso) return false;
  return daysSince(iso) > 2;
}

/** Whole days from a recorded market date to today. Positive means the price is in the past. */
export function daysSince(iso: string): number {
  const recorded = new Date(`${iso}T00:00:00`);
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((start.getTime() - recorded.getTime()) / 86_400_000);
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
