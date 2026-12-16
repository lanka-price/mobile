/** Remote Config payload shapes (admin writes these JSON strings). */
export type HomeBannerConfig = {
  enabled: boolean;
  title: string;
  body: string;
  /** Public Supabase Storage URL — never Firebase Storage. */
  imageUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  dismissible?: boolean;
};

export type HomePopupConfig = {
  enabled: boolean;
  /** Stable id so “once_per_id” dismissal works across updates. */
  id: string;
  title: string;
  body: string;
  imageUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  frequency?: 'always' | 'once_per_id' | 'once_per_day';
};

export const EMPTY_BANNER: HomeBannerConfig = {
  enabled: false,
  title: '',
  body: '',
  imageUrl: '',
  ctaLabel: '',
  ctaUrl: '',
  dismissible: true,
};

export const EMPTY_POPUP: HomePopupConfig = {
  enabled: false,
  id: '',
  title: '',
  body: '',
  imageUrl: '',
  ctaLabel: '',
  ctaUrl: '',
  frequency: 'once_per_id',
};
