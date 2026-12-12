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
}): Record<string, unknown> {
  const message = input.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  const body: Record<string, unknown> = {
    message,
    language: input.language,
    runId: input.runId,
  };
  if (input.sessionId) body.sessionId = input.sessionId;
  if (input.commodityId != null) {
    body.context = {
      commodityId: input.commodityId,
      ...(input.marketId != null ? { marketId: input.marketId } : {}),
    };
  }
  return body;
}
