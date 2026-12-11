import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  fetchMarkets,
  preferredMarket,
  readSavedMarketId,
  saveMarketId,
} from './prices';
import type { Market } from '../types/db';

type MarketContextValue = {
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
    try {
      const list = await fetchMarkets();
      const saved = await readSavedMarketId();
      setMarkets(list);
      setMarketId((current) => current ?? preferredMarket(list, saved)?.id ?? null);
      setFailed(list.length === 0);
    } catch {
      setFailed(true);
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
