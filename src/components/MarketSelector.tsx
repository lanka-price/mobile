import React, { useMemo } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { localizeMarketName } from '../i18n/marketNames';
import { useMarket } from '../data/MarketContext';
import DropdownSelect from './DropdownSelect';

type Market = { id: number; name: string };

export default function MarketSelector({
  markets,
  marketId,
  onSelect,
}: {
  markets: Market[];
  marketId: number | null;
  onSelect: (id: number) => void;
}) {
  const { t } = useI18n();
  const { recentIds } = useMarket();
  const options = useMemo(
    () =>
      [
        ...recentIds.flatMap((id) => markets.filter((market) => market.id === id)),
        ...markets.filter((market) => !recentIds.includes(market.id)),
      ].map((market) => ({
        value: String(market.id),
        label: localizeMarketName(market.name, t),
        sublabel: recentIds.includes(market.id) ? t('recentMarket') : undefined,
        // Keep English DB name searchable when the UI is in Sinhala/Tamil.
        searchText: `${localizeMarketName(market.name, t)} ${market.name}`,
      })),
    [markets, recentIds, t]
  );

  return (
    <DropdownSelect
      label={t('marketLabel', 'Market')}
      value={marketId != null ? String(marketId) : null}
      options={options}
      searchable={options.length > 6}
      placeholder={t('selectMarket', 'Select a market')}
      searchPlaceholder={t('searchMarkets', 'Search markets')}
      onChange={(value) => onSelect(Number(value))}
      accessibilityLabel={t('marketLabel', 'Market')}
    />
  );
}
