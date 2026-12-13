/** Map DB market.name → translation key (lowercase, no spaces). */
export function marketTranslationKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '');
}

/** Localize a market for the UI. Falls back to the English DB name. */
export function localizeMarketName(
  name: string,
  t: (key: string, fallback?: string) => string
): string {
  const key = marketTranslationKey(name);
  return t(key, name);
}
