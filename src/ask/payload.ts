export type AskLanguage = 'en' | 'si' | 'ta';

/**
 * The farmer's words stay as typed. Only NUL and other control characters are removed.
 * The open price card is sent as context when it exists. The backend decides whether it applies.
 */
export function buildAskPayload(input: {
  message: string;
  language: AskLanguage;
  sessionId?: string;
  runId: string;
  commodityId?: number;
  marketId?: number;
  observedDate?: string;
  unit?: string;
  screen?: 'home' | 'prices' | 'detail' | 'ask' | 'season';
  candidateCommodityIds?: number[];
  candidateMarketIds?: number[];
}): Record<string, unknown> {
  const message = input.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  const body: Record<string, unknown> = {
    message,
    language: input.language,
    runId: input.runId,
  };
  if (input.sessionId) body.sessionId = input.sessionId;

  const hasContext =
    input.commodityId != null ||
    input.marketId != null ||
    Boolean(input.observedDate) ||
    Boolean(input.unit) ||
    Boolean(input.screen) ||
    (input.candidateCommodityIds?.length ?? 0) > 0 ||
    (input.candidateMarketIds?.length ?? 0) > 0;

  if (hasContext) {
    body.context = {
      ...(input.commodityId != null ? { commodityId: input.commodityId } : {}),
      ...(input.marketId != null ? { marketId: input.marketId } : {}),
      ...(input.observedDate ? { observedDate: input.observedDate } : {}),
      ...(input.unit ? { unit: input.unit } : {}),
      ...(input.screen ? { screen: input.screen } : {}),
      ...(input.candidateCommodityIds?.length
        ? { candidateCommodityIds: input.candidateCommodityIds.slice(0, 8) }
        : {}),
      ...(input.candidateMarketIds?.length
        ? { candidateMarketIds: input.candidateMarketIds.slice(0, 8) }
        : {}),
    };
  }
  return body;
}
