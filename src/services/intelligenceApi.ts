import { supabase } from '../utils/supabase';
import type { AskContext, IntelligenceApiResult, QueryResult, StructuredResponse } from '../types/intelligence';

// EXPO_PUBLIC_* vars are inlined by Metro at build time (see .env.example).
// Never hardcode localhost or a production host here — the base URL must come from env so
// development/staging/production can each point at a different backend without a code change.
const INTELLIGENCE_API_URL = (process.env.EXPO_PUBLIC_INTELLIGENCE_API_URL ?? '').replace(/\/$/, '');

/**
 * Phase 1 is intentionally no-login (see docs/public-ai-access.md): price browsing, AI questions,
 * research, and crop investigation must all work without an account. This client calls the AI
 * backend directly, with no Authorization header, by default. If a real logged-in Supabase session
 * already exists (a future phase, or an app build that adds accounts), its token is attached so the
 * backend can associate the request with that user — but no session is ever created just to make
 * an AI call, and the absence of one is never treated as an error.
 */
async function getOptionalAccessToken(): Promise<string | undefined> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? undefined;
  } catch {
    return undefined;
  }
}

function mapErrorStatus(status: number, errorCode?: string): IntelligenceApiResult<never> {
  if (status === 401) return { ok: false, kind: 'UNAUTHENTICATED' };
  if (status === 403) return { ok: false, kind: 'FORBIDDEN' };
  if (status === 429) return { ok: false, kind: 'RATE_LIMITED' };
  if (status === 503) {
    return errorCode === 'AI_CAPACITY_TEMPORARILY_UNAVAILABLE' || errorCode === 'STRUCTURED_OUTPUT_FAILURE'
      ? { ok: false, kind: 'AI_CAPACITY_UNAVAILABLE' }
      : { ok: false, kind: 'SERVICE_UNAVAILABLE' };
  }
  return { ok: false, kind: 'UNKNOWN_ERROR', message: `HTTP ${status}` };
}

async function callIntelligenceApi<T>(path: string, body: unknown, extraHeaders?: Record<string, string>): Promise<IntelligenceApiResult<T>> {
  if (!INTELLIGENCE_API_URL) {
    return { ok: false, kind: 'SERVICE_UNAVAILABLE' };
  }

  // Optional only — never required, never created on the caller's behalf. See getOptionalAccessToken.
  const token = await getOptionalAccessToken();

  let response: Response;
  try {
    response = await fetch(`${INTELLIGENCE_API_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    return { ok: false, kind: 'NETWORK_ERROR', message: String((err as Error)?.message ?? err) };
  }

  if (response.status === 400) {
    const errorBody = await response.json().catch(() => undefined);
    return { ok: false, kind: 'INVALID_REQUEST', message: errorBody?.error };
  }
  if (!response.ok) {
    const errorBody = await response.json().catch(() => undefined);
    return mapErrorStatus(response.status, errorBody?.error) as IntelligenceApiResult<T>;
  }

  try {
    const data = (await response.json()) as T;
    return { ok: true, data };
  } catch (err) {
    return { ok: false, kind: 'UNKNOWN_ERROR', message: String((err as Error)?.message ?? err) };
  }
}

export interface AskQuestionInput {
  message: string;
  language?: 'en' | 'si' | 'ta';
  sessionId?: string;
  runId?: string;
  context?: AskContext;
}

export type AgentStep = {
  id: string;
  type: string;
  goal: string;
  status: 'pending' | 'running' | 'complete' | 'failed' | 'skipped';
};

type SseEvent = { event: string; data: string };

function parseSseBlocks(buffer: string): SseEvent[] {
  const parts = buffer.split('\n\n');
  if (!buffer.endsWith('\n\n')) parts.pop();
  return parts
    .filter((block) => block.includes('data:'))
    .map((block) => {
      let event = 'message';
      let data = '';
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        if (line.startsWith('data:')) data += line.slice(5).trim();
      }
      return { event, data };
    });
}

/**
 * Watches the agent's task list for one run. Resolves once the stream is open,
 * or after a short wait, so the question is not sent before the first step can be seen.
 */
export function watchAgentTasks(
  runId: string,
  onTasks: (steps: AgentStep[]) => void
): { ready: Promise<void>; stop: () => void } {
  if (!INTELLIGENCE_API_URL) {
    return { ready: Promise.resolve(), stop: () => {} };
  }

  const xhr = new XMLHttpRequest();
  let dispatched = 0;
  let opened = false;
  let resolveReady = () => {};
  const ready = new Promise<void>((resolve) => {
    resolveReady = () => {
      if (opened) return;
      opened = true;
      resolve();
    };
  });

  xhr.open('GET', `${INTELLIGENCE_API_URL}/api/ai/run/${encodeURIComponent(runId)}/stream`);
  xhr.setRequestHeader('Accept', 'text/event-stream');
  xhr.onprogress = () => {
    const events = parseSseBlocks(xhr.responseText);
    const fresh = events.slice(dispatched);
    dispatched = events.length;
    for (const item of fresh) {
      if (item.event === 'connected') resolveReady();
      if (item.event !== 'tasks') continue;
      try {
        const body = JSON.parse(item.data) as { tasks?: AgentStep[] };
        if (Array.isArray(body.tasks)) onTasks(body.tasks);
      } catch {
        // A partial chunk is ignored; the next progress event sends the full list again.
      }
    }
  };
  xhr.onerror = () => resolveReady();
  xhr.onloadend = () => resolveReady();
  xhr.send();
  setTimeout(resolveReady, 1200);

  return {
    ready,
    stop: () => {
      resolveReady();
      xhr.abort();
    },
  };
}

/**
 * Sends a free-text question to the intelligence backend. `context` is only a hint — the backend
 * is the source of truth and re-resolves commodity/market/observation identity itself rather than
 * trusting whatever the client claims (see /api/ai/query's Zod validation and the root graph's own
 * entity resolution). The frontend never fabricates a price, date, or source; it only ever renders
 * what this call returns.
 */
export async function query(input: AskQuestionInput): Promise<IntelligenceApiResult<QueryResult>> {
  return callIntelligenceApi<QueryResult>('/api/ai/query', {
    message: input.message,
    language: input.language,
    sessionId: input.sessionId,
    runId: input.runId,
    // The API resolves these card IDs against the commodity and market catalog.
    context: input.context,
  });
}

export interface CropPhotoAnalysis {
  requestId?: string;
  isPlantPhoto: boolean;
  findings: { name: string; visible_evidence: string[]; category?: string; confidence?: number }[];
  imageQualityNote: string;
  safeImmediateActions: string[];
  clarificationQuestions?: string[];
  officialGuidance: { title?: string; url: string; sourceOrganization?: string; excerpt: string }[];
  guidanceStatus?: 'found' | 'no_relevant_official_guidance';
  disclaimer: string;
  /** The research agent's answer, or its question with tap options, when `research` was asked for. */
  response?: StructuredResponse;
  /** The case the agent opened; send it with the next question so the photo is remembered. */
  sessionId?: string;
  intent?: string;
  /** Said when the fuller answer could not be prepared and only the photo check is available. */
  researchNote?: string;
}

/**
 * Reads one crop or field photo. With `research` the backend then continues into the research agent,
 * which asks for what is still missing and answers from the official crop guide. Without it, or when
 * the photo is not a plant, the response holds the photo check alone.
 */
export function analyzeCropPhoto(input: {
  imageBase64: string;
  mimeType: string;
  crop?: string;
  notes?: string;
  language: 'en' | 'si' | 'ta';
  research?: boolean;
  runId?: string;
  sessionId?: string;
}): Promise<IntelligenceApiResult<CropPhotoAnalysis>> {
  return callIntelligenceApi('/api/ai/vision/crop', input);
}

export interface CropStartInput {
  problemDescription: string;
  crop?: string;
  language?: 'en' | 'si' | 'ta';
}

export interface CropStartResult {
  sessionId: string;
  /** Server-issued, unforgeable — must be presented on every respond()/getCropSession() call for
   *  this session. Store it alongside sessionId; losing it means the session can no longer be
   *  resumed by this client (there is no account to recover it from). Never log or display this. */
  resumeToken: string;
  status?: string;
}

export async function startCropInvestigation(input: CropStartInput): Promise<IntelligenceApiResult<QueryResult & CropStartResult>> {
  return callIntelligenceApi('/api/ai/crop/start', input);
}

export async function respondToCropInvestigation(
  sessionId: string,
  resumeToken: string,
  answer: string,
  stateVersion: number
): Promise<IntelligenceApiResult<QueryResult & { sessionId: string; status?: string; caseUnderstanding?: number }>> {
  return callIntelligenceApi(
    `/api/ai/crop/${encodeURIComponent(sessionId)}/respond`,
    { answer, stateVersion },
    { 'X-Crop-Session-Token': resumeToken }
  );
}

export async function getCropSession(sessionId: string, resumeToken: string): Promise<IntelligenceApiResult<unknown>> {
  if (!INTELLIGENCE_API_URL) return { ok: false, kind: 'SERVICE_UNAVAILABLE' };
  const token = await getOptionalAccessToken();
  try {
    const response = await fetch(`${INTELLIGENCE_API_URL}/api/ai/session/${encodeURIComponent(sessionId)}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'X-Crop-Session-Token': resumeToken,
      },
    });
    if (!response.ok) {
      const errorBody = await response.json().catch(() => undefined);
      return mapErrorStatus(response.status, errorBody?.error);
    }
    return { ok: true, data: await response.json() };
  } catch (err) {
    return { ok: false, kind: 'NETWORK_ERROR', message: String((err as Error)?.message ?? err) };
  }
}

export interface ResearchInput {
  topic: string;
  language?: 'en' | 'si' | 'ta';
}

export async function startResearch(input: ResearchInput): Promise<IntelligenceApiResult<QueryResult & { runId: string; sources?: unknown[] }>> {
  return callIntelligenceApi('/api/ai/research', input);
}

export async function transcribeSpeech(input: { audioBase64: string; mimeType: string; language?: 'en' | 'si' | 'ta' }): Promise<IntelligenceApiResult<{ text: string }>> {
  return callIntelligenceApi('/api/ai/stt', input);
}
