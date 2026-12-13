// Typed client-side contracts for the backend/ai-agent structured
// responses (src/schemas/response.ts on the backend). Hand-written to match the backend's Zod
// schemas rather than shared via a package — kept intentionally
// narrow to only the fields this app actually renders.

export type FreshnessStatus = 'CURRENT_VERIFIED' | 'LAST_KNOWN' | 'STALE' | 'fresh' | 'aging' | 'stale' | 'unknown';

export interface PriceResponse {
  type: 'price';
  language: 'en' | 'si' | 'ta';
  product: { id: string; name: string };
  market: { id: string; name: string };
  date: string;
  modalPrice: number;
  minPrice?: number | null;
  maxPrice?: number | null;
  unit: string;
  freshnessStatus?: FreshnessStatus;
  formattedSummary: string;
  isAvailable: boolean;
  sourceOrganization: string;
  sourceType?: string;
  dataQuality?: string;
}

export interface ComparisonResponse {
  type: 'comparison';
  language: 'en' | 'si' | 'ta';
  markets: { marketId: string; marketName: string; modalPrice: number; minPrice: number; maxPrice: number; unit: string }[];
  spreadPercentage: number;
  highestMarket: string;
  lowestMarket: string;
  summary: string;
}

export interface TrendResponse {
  type: 'trend';
  language: 'en' | 'si' | 'ta';
  period: string;
  percentageChange: number;
  direction: 'up' | 'down' | 'stable';
  explanation?: string;
}

export interface SourceCard {
  id: string;
  organization: string;
  title: string;
  publishedDate?: string;
  sourceType: string;
  whyRelevant: string;
  url: string;
  authorityScore?: number;
}

export interface ResearchResponse {
  type: 'research';
  language: 'en' | 'si' | 'ta';
  plan?: string[];
  summary: string;
  keyFindings: string[];
  sourceCards?: SourceCard[];
  unresolvedQuestions: string[];
  researchMeta?: { iterations: number; sourcesReviewed: number; stopReason?: string };
}

export interface AnswerResponse {
  type: 'answer';
  language: 'en' | 'si' | 'ta';
  content: string;
}

export interface ErrorResponse {
  type: 'error';
  language: 'en' | 'si' | 'ta';
  code: string;
  message: string;
  details?: string;
}

export interface CompositeAnswerResponse {
  type: 'composite_answer';
  language: 'en' | 'si' | 'ta';
  summary: string;
  sections: { id: string; type: string; title: string; content: string }[];
}

export type StructuredResponse =
  | PriceResponse
  | ComparisonResponse
  | TrendResponse
  | ResearchResponse
  | AnswerResponse
  | ErrorResponse
  | CompositeAnswerResponse
  | { type: string; language?: string; [key: string]: unknown };

export interface QueryResult {
  requestId?: string;
  sessionId?: string;
  intent?: string;
  language?: string;
  response: StructuredResponse;
  evidenceCount?: number;
  sourceCount?: number;
}

/**
 * Discriminates the outcome of a call to the intelligence API without ever using `any`.
 * Phase 1 has no login (see docs/public-ai-access.md), so `UNAUTHENTICATED` here means only
 * "you supplied a token and it was invalid" — it is never returned for an ordinary anonymous
 * call, since none is required. `AI_CAPACITY_UNAVAILABLE` is distinct from `SERVICE_UNAVAILABLE`:
 * it means the AI provider's own budget/quota is temporarily exhausted (see
 * src/models/provider-budget.ts on the backend), not that Lanka Price itself is down.
 */
export type IntelligenceApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; kind: 'UNAUTHENTICATED' }
  | { ok: false; kind: 'FORBIDDEN' }
  | { ok: false; kind: 'RATE_LIMITED' }
  | { ok: false; kind: 'AI_CAPACITY_UNAVAILABLE' }
  | { ok: false; kind: 'SERVICE_UNAVAILABLE' }
  | { ok: false; kind: 'INVALID_REQUEST'; message?: string }
  | { ok: false; kind: 'NETWORK_ERROR'; message: string }
  | { ok: false; kind: 'UNKNOWN_ERROR'; message: string };

export interface AskContext {
  commodityId?: number;
  marketId?: number;
  observationId?: string;
  observedDate?: string;
  unit?: string;
  screen?: 'home' | 'prices' | 'detail' | 'ask' | 'season';
  candidateCommodityIds?: number[];
  candidateMarketIds?: number[];
}
