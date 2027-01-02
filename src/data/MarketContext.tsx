import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  fetchActiveMarkets,
  preferredMarket,
  readSavedMarketId,
  saveMarketId,
} from './prices';
import type { Market } from '../types/db';
import { readCache, writeCache } from './cache';

type MarketContextValue = {
  /** Markets with a recent wholesale price. */
  markets: Market[];
  marketId: number | null;
  /** Markets this person chose before, newest first. */
  recentIds: number[];
  ready: boolean;
  failed: boolean;
  select: (id: number) => void;
  reload: () => Promise<void>;
};

const MarketContext = createContext<MarketContextValue>({
  markets: [],
  marketId: null,
  recentIds: [],
  ready: false,
  failed: false,
  select: () => {},
  reload: async () => {},
});

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [marketId, setMarketId] = useState<number | null>(null);
  const [recentIds, setRecentIds] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    const [cached, saved] = await Promise.all([
      readCache<Market[]>('markets'),
      readSavedMarketId().catch(() => null),
    ]);
    if (Array.isArray(cached) && cached.length > 0) {
      setMarkets((current) => current.length ? current : cached);
      setMarketId((current) => current ?? preferredMarket(cached, saved)?.id ?? null);
      setReady(true);
    }
    try {
      const list = await fetchActiveMarkets();
      if (list.length === 0 && cached?.length) return;
      setMarkets(list);
      setMarketId((current) => list.some((market) => market.id === current) ? current : preferredMarket(list, saved)?.id ?? null);
      setFailed(list.length === 0);
      if (list.length > 0) await writeCache('markets', list);
    } catch {
      setFailed(!cached?.length);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    readCache<number[]>('recent-markets').then((ids) => { if (ids) setRecentIds(ids); });
  }, []);

  const select = useCallback((id: number) => {
    setMarketId(id);
    saveMarketId(id).catch(() => {});
    const recent = [...new Set([id, marketId ?? id, ...recentIds])].slice(0, 3);
    setRecentIds(recent);
    writeCache('recent-markets', recent);
  }, [marketId, recentIds]);

  const value = useMemo(
    () => ({ markets, marketId, recentIds, ready, failed, select, reload }),
    [markets, marketId, recentIds, ready, failed, select, reload]
  );

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
}

export function useMarket() {
  return useContext(MarketContext);
}
