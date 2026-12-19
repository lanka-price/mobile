export type ProgressPhase = 'understanding' | 'researching' | 'checking' | 'answering';

export type StepLike = {
  type: string;
  status: 'pending' | 'running' | 'complete' | 'failed' | 'skipped';
};

export type PhaseView = {
  phase: ProgressPhase;
  status: 'running' | 'complete' | 'failed';
};

const ORDER: ProgressPhase[] = ['understanding', 'researching', 'checking', 'answering'];

const ACTIVITY_KEY: Record<string, string> = {
  get_current_price: 'askCheckingMarket',
  get_market_statistics: 'askComparingPrices',
  compare_markets: 'askComparingPrices',
  compare_commodities: 'askComparingPrices',
  compare_periods: 'askComparingPrices',
  get_weather_data: 'askCheckingWeather',
  inspect_source: 'askReadingSource',
  inspect_document: 'askReadingSource',
  read_crop_guide: 'askReadingGuide',
  discover_images: 'askFindingPicture',
  analyze_photo: 'askPhotoChecking',
  ask_farmer: 'phaseUnderstanding',
};

const PHASE_KEY = {
  understanding: 'phaseUnderstanding',
  researching: 'phaseResearching',
  checking: 'phaseChecking',
  answering: 'phaseAnswering',
} as const;

/** The translation key that names one step for the farmer. The raw tool name is never shown. */
export function activityLabelKey(type: string): string {
  return ACTIVITY_KEY[type] ?? PHASE_KEY[phaseForStep(type)];
}

/** Maps a backend step onto one farmer-facing stage. The raw tool name is never shown. */
export function phaseForStep(type: string): ProgressPhase {
  const name = type.toLowerCase();
  if (
    name.includes('verify') ||
    name.startsWith('get_price') ||
    name.startsWith('get_current') ||
    name.startsWith('get_market') ||
    name.startsWith('compare') ||
    name.includes('statistic') ||
    name.includes('coverage')
  ) {
    return 'checking';
  }
  if (name.includes('synthes') || name === 'compose' || name.includes('answer')) return 'answering';
  if (name.startsWith('analyze_photo') || name === 'ask_farmer' || name.includes('read_question') || name.includes('understand') || name === 'prepare_request') return 'understanding';
  return 'researching';
}

/** Only phases that already have a real event. Nothing is marked complete before it happens. */
export function progressPhases(steps: StepLike[]): PhaseView[] {
  const grouped = new Map<ProgressPhase, StepLike[]>();
  for (const step of steps) {
    const phase = phaseForStep(step.type);
    const list = grouped.get(phase) ?? [];
    list.push(step);
    grouped.set(phase, list);
  }
  const views: PhaseView[] = [];
  for (const phase of ORDER) {
    const items = grouped.get(phase);
    if (!items?.some((step) => step.status !== 'skipped')) continue;
    const status = items.some((step) => step.status === 'failed')
      ? 'failed'
      : items.some((step) => step.status === 'running' || step.status === 'pending')
        ? 'running'
        : 'complete';
    views.push({ phase, status });
  }
  return views.slice(0, 4);
}
