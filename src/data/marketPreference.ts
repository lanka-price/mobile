import type { Market } from '../types/db';

export function preferredMarket(markets: Market[], savedId: number | null): Market | null {
  if (markets.length === 0) return null;
  return (
    markets.find((market) => market.id === savedId) ??
    markets.find((market) => market.name.toLowerCase() === 'dambulla') ??
    markets[0]
  );
}
