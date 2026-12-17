import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../utils/supabase';
import { addDays, FARMER_CROPS } from '../utils/format';
import type { Commodity, Market, Price } from '../types/db';
import { preferredMarket as chooseMarket } from './marketPreference';
import { observedSeries, seasonWindows } from './observedSeries';

const MARKET_KEY = '@lp_selected_market_v1';
export const boardCacheKey = (marketId: number) => `wholesale-board:${marketId}`;

export type Quote = {
  commodity: Commodity;
  price: Price;
  /** Average on the previous day this market actually published. Null when that crop was not traded. */
  previousAvg: number | null;
  previousDate: string | null;
};

export type SeasonCompare = {
  commodityId: number;
  recentAvg: number | null;
  recentLow: number | null;
  recentHigh: number | null;
  recentCount: number;
  lastYearAvg: number | null;
  lastYearCount: number;
  previousAvg: number | null;
  previousCount: number;
  windows: ReturnType<typeof seasonWindows>;
};

async function rowsOf<T>(result: { data: T[] | null; error: { message: string } | null }): Promise<T[]> {
  if (result.error) throw new Error(result.error.message);
  return result.data ?? [];
}

/** Produce categories shown on Home / Prices / Season. Fish-only markets are excluded. */
export const PRODUCE_CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Rice',
  'Pulses & Condiments',
  'Coconuts & Eggs',
  'Other',
] as const;

export async function fetchMarkets(): Promise<Market[]> {
  return rowsOf(await supabase.from('market').select('id, name').order('name'));
}

/**
 * Markets that published at least one produce price recently.
 * Fish-only markets (and empty markets) are omitted so the selector never opens onto "no data".
 */
export async function fetchActiveProduceMarkets(days = 21): Promise<Market[]> {
  const [markets, commodities] = await Promise.all([fetchMarkets(), fetchCommodities()]);
  const produceIds = commodities
    .filter((commodity) => {
      const category = commodity.category?.trim() || 'Other';
      return category !== 'Fish' && (PRODUCE_CATEGORIES as readonly string[]).includes(category);
    })
    .map((commodity) => commodity.id);
  if (produceIds.length === 0 || markets.length === 0) return markets;

  const since = addDays(new Date().toISOString().slice(0, 10), -(days - 1));
  const active = new Set<number>();
  // Query in chunks — PostgREST `in` filters stay under URL limits.
  const chunkSize = 80;
  for (let i = 0; i < produceIds.length; i += chunkSize) {
    const chunk = produceIds.slice(i, i + chunkSize);
    const rows = await rowsOf(
      await supabase
        .from('price')
        .select('market_id')
        .eq('price_type', 'wholesale')
        .gte('date', since)
        .in('commodity_id', chunk)
        .limit(4000)
    );
    for (const row of rows) active.add(row.market_id);
  }
  const filtered = markets.filter((market) => active.has(market.id));
  return filtered.length > 0 ? filtered : markets;
}

/** Markets that have recent observations for one crop (compare-markets picker). */
export async function fetchMarketsForCommodity(commodityId: number, days = 90): Promise<Market[]> {
  const markets = await fetchMarkets();
  const since = addDays(new Date().toISOString().slice(0, 10), -(days - 1));
  const rows = await rowsOf(
    await supabase
      .from('price')
      .select('market_id')
      .eq('price_type', 'wholesale')
      .eq('commodity_id', commodityId)
      .gte('date', since)
      .limit(4000)
  );
  const active = new Set(rows.map((row) => row.market_id));
  return markets.filter((market) => active.has(market.id));
}

let commodityCache: { at: number; rows: Commodity[] } | null = null;

export async function fetchCommodities(): Promise<Commodity[]> {
  if (commodityCache && Date.now() - commodityCache.at < 60_000) return commodityCache.rows;
  const rows = await rowsOf(await supabase.from('commodity').select('id, name, category, unit').order('name'));
  commodityCache = { at: Date.now(), rows };
  return rows;
}

export async function readSavedMarketId(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(MARKET_KEY);
  const id = raw ? Number(raw) : NaN;
  return Number.isFinite(id) ? id : null;
}

export async function saveMarketId(id: number): Promise<void> {
  await AsyncStorage.setItem(MARKET_KEY, String(id));
}

export function preferredMarket(markets: Market[], savedId: number | null): Market | null {
  return chooseMarket(markets, savedId);
}

export async function fetchBoard(marketId: number): Promise<{ date: string | null; quotes: Quote[] }> {
  const commodities = await fetchCommodities();
  const byId = new Map(commodities.map((commodity) => [commodity.id, commodity]));

  const latestRows = await rowsOf(
    await supabase
      .from('price')
      .select('date')
      .eq('market_id', marketId)
      .eq('price_type', 'wholesale')
      .order('date', { ascending: false })
      .limit(1)
  );
  const date = latestRows[0]?.date ?? null;
  if (!date) return { date: null, quotes: [] };

  const rows = await rowsOf(await supabase.from('price').select('*').eq('market_id', marketId).eq('price_type', 'wholesale').eq('date', date));

  const previousDayRows = await rowsOf(
    await supabase
      .from('price')
      .select('date')
      .eq('market_id', marketId)
      .eq('price_type', 'wholesale')
      .lt('date', date)
      .order('date', { ascending: false })
      .limit(1)
  );
  const previousDay = previousDayRows[0] ?? null;

  const previousRows = previousDay?.date
    ? await rowsOf(
      await supabase
        .from('price')
        .select('*')
        .eq('market_id', marketId)
        .eq('price_type', 'wholesale')
        .eq('date', previousDay.date)
    ) : [];

  const quotes: Quote[] = [];
  const seenIds = new Set<number>();
  const seenNames = new Set<string>();
  const candidates = [...rows].sort((a, b) => Number(b.source_id === 'HARTI') - Number(a.source_id === 'HARTI') || b.id - a.id);
  for (const row of candidates) {
    const commodity = byId.get(row.commodity_id);
    if (!commodity || row.price_avg == null) continue;
    // Farmer produce board — skip Fish so empty fish rows never mix into vegetable markets.
    if ((commodity.category?.trim() || '') === 'Fish') continue;
    const name = commodity.name.trim().toLowerCase();
    if (seenIds.has(row.commodity_id) || seenNames.has(name)) continue;
    seenIds.add(row.commodity_id);
    seenNames.add(name);
    const previous = observedSeries(previousRows.filter((item) => item.commodity_id === row.commodity_id), row)[0];
    quotes.push({
      commodity,
      price: row,
      previousAvg: previous?.price_avg ?? null,
      previousDate: previous?.date ?? null,
    });
  }

  return { date, quotes };
}

/** Recorded rows only. Calendar days with no report are omitted, never filled. */
export async function fetchHistory(commodityId: number, marketId: number, days: number): Promise<Price[]> {
  const since = addDays(new Date().toISOString().slice(0, 10), -(days - 1));
  const rows = await rowsOf(
    await supabase
      .from('price')
      .select('*')
      .eq('commodity_id', commodityId)
      .eq('market_id', marketId)
      .eq('price_type', 'wholesale')
      .gte('date', since)
      .order('date', { ascending: false })
      .order('id', { ascending: false })
  );
  return observedSeries(rows);
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export async function fetchSeasonCompare(
  marketId: number,
  commodityIds: number[],
  anchor: string,
  selected?: Price
): Promise<SeasonCompare[]> {
  if (commodityIds.length === 0) return [];
  const windows = seasonWindows(anchor);

  const [recentRows, lastYearRows] = await Promise.all([
    rowsOf(
      await supabase
        .from('price')
        .select('id, date, commodity_id, price_avg, price_low, price_high, unit, source_id')
        .eq('market_id', marketId)
        .eq('price_type', 'wholesale')
        .in('commodity_id', commodityIds)
        .gte('date', windows.previous.start)
        .lte('date', anchor)
    ),
    rowsOf(
      await supabase
        .from('price')
        .select('id, date, commodity_id, price_avg, unit, source_id')
        .eq('market_id', marketId)
        .eq('price_type', 'wholesale')
        .in('commodity_id', commodityIds)
        .gte('date', windows.lastYear.start)
        .lte('date', windows.lastYear.end)
    ),
  ]);

  return commodityIds.map((commodityId) => {
    const currentRows = recentRows.filter((row) => row.commodity_id === commodityId);
    const recent = observedSeries(currentRows.filter((row) => row.date >= windows.recent.start), selected);
    const reference = recent.at(-1);
    const lastYear = reference ? observedSeries(lastYearRows.filter((row) => row.commodity_id === commodityId), reference) : [];
    const previous = reference && !lastYear.length
      ? observedSeries(currentRows.filter((row) => row.date <= windows.previous.end), reference) : [];
    const lows = recent.map((row) => row.price_low).filter((value): value is number => value != null);
    const highs = recent.map((row) => row.price_high).filter((value): value is number => value != null);
    return {
      commodityId,
      recentAvg: mean(recent.map((row) => row.price_avg)),
      recentLow: lows.length ? Math.min(...lows) : null,
      recentHigh: highs.length ? Math.max(...highs) : null,
      recentCount: recent.length,
      lastYearAvg: mean(lastYear.map((row) => row.price_avg as number)),
      lastYearCount: lastYear.length,
      previousAvg: mean(previous.map((row) => row.price_avg)),
      previousCount: previous.length,
      windows,
    };
  });
}

export function orderFarmerQuotes(quotes: Quote[]): Quote[] {
  const byName = new Map(quotes.map((quote) => [quote.commodity.name, quote]));
  const featured = FARMER_CROPS.map((name) => byName.get(name)).filter((quote): quote is Quote => Boolean(quote));
  return featured.length > 0 ? featured : quotes.slice(0, 8);
}

export function quoteChange(quote: Quote): number | null {
  if (quote.previousAvg == null) return null;
  return quote.price.price_avg - quote.previousAvg;
}
