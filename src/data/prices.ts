import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../utils/supabase';
import { addDays, FARMER_CROPS } from '../utils/format';
import type { Commodity, Market, Price } from '../types/db';
import { preferredMarket as chooseMarket } from './marketPreference';
import { mergeSameCrops } from './sameCrop';
import { newestPerCrop, observedSeries, seasonWindows, SOURCE_DAYS } from './observedSeries';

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

export async function fetchMarkets(): Promise<Market[]> {
  return rowsOf(await supabase.from('market').select('id, name').order('name'));
}

const today = () => new Date().toISOString().slice(0, 10);
const SOURCES = Object.keys(SOURCE_DAYS);
const OLDEST_DAYS = Math.max(...Object.values(SOURCE_DAYS));

/** Markets with a recent wholesale price from any source, so the selector never opens onto "no data". */
export async function fetchActiveMarkets(): Promise<Market[]> {
  const rows = await rowsOf(
    await supabase
      .from('market')
      .select('id, name, price_series!inner(series_id, price_point!inner(date))')
      .eq('price_series.price_type', 'wholesale')
      .in('price_series.source_id', SOURCES)
      .gte('price_series.price_point.date', addDays(today(), -OLDEST_DAYS))
      .limit(1, { referencedTable: 'price_series' })
      .limit(1, { referencedTable: 'price_series.price_point' })
      .order('name')
  );
  return rows.map(({ id, name }) => ({ id, name }));
}

/** Markets with a recent price for one crop, newest price first (compare-markets picker). */
export async function fetchMarketsForCommodity(commodityId: number): Promise<Market[]> {
  const [markets, ids] = await Promise.all([fetchMarkets(), idsOf([commodityId])]);
  const rows = await rowsOf(
    await supabase
      .from('price_series')
      .select('market_id, price_point!inner(date)')
      .eq('price_type', 'wholesale')
      .in('source_id', SOURCES)
      .in('commodity_id', ids)
      .gte('price_point.date', addDays(today(), -OLDEST_DAYS))
      .order('date', { referencedTable: 'price_point', ascending: false })
      .limit(1, { referencedTable: 'price_point' })
  );
  const newest = new Map<number, string>();
  for (const { market_id, price_point: [{ date }] } of rows) if (date > (newest.get(market_id) ?? '')) newest.set(market_id, date);
  return markets.filter((market) => newest.has(market.id)).sort((a, b) => newest.get(b.id)!.localeCompare(newest.get(a.id)!));
}

let catalogCache: { at: number; catalog: ReturnType<typeof mergeSameCrops<Commodity>> } | null = null;

async function fetchCatalog() {
  if (catalogCache && Date.now() - catalogCache.at < 60_000) return catalogCache.catalog;
  const catalog = mergeSameCrops(await rowsOf(await supabase.from('commodity').select('id, name, category, unit').order('name')));
  catalogCache = { at: Date.now(), catalog };
  return catalog;
}

export async function fetchCommodities(): Promise<Commodity[]> {
  return (await fetchCatalog()).crops;
}

/** Every database id behind the given crops. */
async function idsOf(commodityIds: number[]): Promise<number[]> {
  const { shownAs } = await fetchCatalog();
  return [...shownAs].filter(([, shown]) => commodityIds.includes(shown)).map(([id]) => id);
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

/** The crops most people look for come first. */
const cropRank = ({ commodity }: Quote) => (FARMER_CROPS.indexOf(commodity.name as never) + 1) || FARMER_CROPS.length + 1;

/** Every crop with a recent wholesale price in this market, from all sources. `date` is the newest of them. */
export async function fetchBoard(marketId: number): Promise<{ date: string | null; quotes: Quote[] }> {
  const [{ crops, shownAs }, series] = await Promise.all([
    fetchCatalog(),
    supabase
      .from('price_series')
      .select('series_id, source_id, commodity_id, unit, price_point!inner(date, avg_cents, low_cents, high_cents)')
      .eq('market_id', marketId)
      .eq('price_type', 'wholesale')
      .in('source_id', SOURCES)
      .gt('price_point.avg_cents', 0)
      .gte('price_point.date', addDays(today(), -OLDEST_DAYS))
      .order('date', { referencedTable: 'price_point', ascending: false })
      .limit(2, { referencedTable: 'price_point' })
      .then((result) => rowsOf(result)),
  ]);
  const byId = new Map(crops.map((crop) => [crop.id, crop]));
  const rupees = (cents: number | null) => (cents == null ? null : cents / 100);
  const newest = newestPerCrop(series.map((row) => ({ ...row, commodity_id: shownAs.get(row.commodity_id) ?? row.commodity_id, date: row.price_point[0].date })), today());

  const quotes = newest.flatMap((row): Quote[] => {
    const commodity = byId.get(row.commodity_id);
    if (!commodity) return [];
    const [latest, before] = row.price_point;
    return [{
      commodity,
      price: {
        id: row.series_id, date: row.date, commodity_id: row.commodity_id, market_id: marketId, source_id: row.source_id,
        price_type: 'wholesale', unit: row.unit, source_pdf: null,
        price_avg: latest.avg_cents / 100, price_low: rupees(latest.low_cents), price_high: rupees(latest.high_cents),
      },
      previousAvg: rupees(before?.avg_cents ?? null),
      previousDate: before?.date ?? null,
    }];
  }).sort((a, b) => cropRank(a) - cropRank(b) || a.commodity.name.localeCompare(b.commodity.name));
  return { date: newest.reduce<string | null>((latest, row) => (latest && latest > row.date ? latest : row.date), null), quotes };
}

/** Recorded rows only, up to the crop's newest price. Calendar days with no report are omitted, never filled. */
export async function fetchHistory(commodityId: number, marketId: number, days: number): Promise<Price[]> {
  const since = addDays(today(), -(days - 1 + OLDEST_DAYS));
  const rows = await rowsOf(
    await supabase
      .from('price')
      .select('*')
      .in('commodity_id', await idsOf([commodityId]))
      .eq('market_id', marketId)
      .eq('price_type', 'wholesale')
      .in('source_id', SOURCES)
      .gte('date', since)
      .order('date', { ascending: false })
      .order('id', { ascending: false })
  );
  const history = observedSeries(rows);
  const last = history.at(-1);
  return last ? history.filter((row) => row.date > addDays(last.date, -days)) : [];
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
  const [{ shownAs }, ids] = await Promise.all([fetchCatalog(), idsOf(commodityIds)]);

  const [recentRows, lastYearRows] = await Promise.all([
    rowsOf(
      await supabase
        .from('price')
        .select('id, date, commodity_id, price_avg, price_low, price_high, unit, source_id')
        .eq('market_id', marketId)
        .eq('price_type', 'wholesale')
        .in('commodity_id', ids)
        .gte('date', windows.previous.start)
        .lte('date', anchor)
    ),
    rowsOf(
      await supabase
        .from('price')
        .select('id, date, commodity_id, price_avg, unit, source_id')
        .eq('market_id', marketId)
        .eq('price_type', 'wholesale')
        .in('commodity_id', ids)
        .gte('date', windows.lastYear.start)
        .lte('date', windows.lastYear.end)
    ),
  ]);

  return commodityIds.map((commodityId) => {
    const currentRows = recentRows.filter((row) => shownAs.get(row.commodity_id) === commodityId);
    const recent = observedSeries(currentRows.filter((row) => row.date >= windows.recent.start), selected);
    const reference = recent.at(-1);
    const lastYear = reference ? observedSeries(lastYearRows.filter((row) => shownAs.get(row.commodity_id) === commodityId), reference) : [];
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
