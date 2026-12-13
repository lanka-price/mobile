import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  fetchActiveProduceMarkets,
  preferredMarket,
  readSavedMarketId,
  saveMarketId,
} from './prices';
import type { Market } from '../types/db';
import { readCache, writeCache } from './cache';

type MarketContextValue = {
  /** Produce markets with recent data only — fish-only / empty markets excluded. */
  markets: Market[];
  marketId: number | null;
  ready: boolean;
  failed: boolean;
  select: (id: number) => void;
  reload: () => Promise<void>;
};

const MarketContext = createContext<MarketContextValue>({
  markets: [],
  marketId: null,
  ready: false,
  failed: false,
  select: () => {},
  reload: async () => {},
});

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [marketId, setMarketId] = useState<number | null>(null);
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
      const list = await fetchActiveProduceMarkets();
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

  const select = useCallback((id: number) => {
    setMarketId(id);
    saveMarketId(id).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ markets, marketId, ready, failed, select, reload }),
    [markets, marketId, ready, failed, select, reload]
  );

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
}

export function useMarket() {
  return useContext(MarketContext);
}
