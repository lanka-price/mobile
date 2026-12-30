/** Build-time flags. Unset or any value other than "true" keeps the feature off. */
export const flags = {
  news: process.env.EXPO_PUBLIC_NEWS_FEED === 'true',
  push: process.env.EXPO_PUBLIC_PUSH === 'true',
  stt: process.env.EXPO_PUBLIC_STT === 'true',
};
