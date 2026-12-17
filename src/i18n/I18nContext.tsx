import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TRANSLATIONS, Language } from './translations';

const LANGUAGE_STORAGE_KEY = '@lankaprice_app_language_v1';

function deviceLanguage(): Language {
  const language = Intl.DateTimeFormat().resolvedOptions().locale.split('-')[0];
  return language === 'si' || language === 'ta' ? language : 'en';
}

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  t: (key: string, defaultText?: string) => string;
}

const I18nContext = createContext<I18nContextType>({
  language: 'en',
  setLanguage: async () => {},
  t: (key: string, defaultText?: string) => defaultText ?? key,
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(deviceLanguage);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (saved && (saved === 'en' || saved === 'si' || saved === 'ta')) {
          setLanguageState(saved as Language);
        }
      } catch (err) {
        console.warn('Failed to load language preference:', err);
      }
    })();
  }, []);

  const setLanguage = async (newLang: Language) => {
    setLanguageState(newLang);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, newLang);
    } catch (err) {
      console.warn('Failed to save language preference:', err);
    }
  };

  const t = (key: string, defaultText?: string): string => {
    const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
    if (dict[key]) {
      return dict[key];
    }
    // Crop names arrive with varying spacing/casing from the catalog
    // ("Snake Gourd" vs "Snakegourd"); match their translation case-insensitively.
    if (key.startsWith('crop_')) {
      const wanted = key.slice(5).toLowerCase();
      for (const candidate of Object.keys(dict)) {
        if (candidate.startsWith('crop_') && candidate.slice(5).toLowerCase() === wanted) {
          return dict[candidate];
        }
      }
    }
    // Fallback to English if translation missing in current language
    const fallbackDict = TRANSLATIONS.en;
    if (fallbackDict[key]) {
      return fallbackDict[key];
    }
    return defaultText ?? key;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
