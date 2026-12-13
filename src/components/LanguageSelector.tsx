import React, { useMemo } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { Language } from '../i18n/translations';
import DropdownSelect from './DropdownSelect';

const OPTIONS: { code: Language; label: string; short: string }[] = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'si', label: 'සිංහල', short: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்', short: 'தமிழ்' },
];

/** Compact language dropdown for the app top bar (mockup-style control). */
export default function LanguageSelector() {
  const { language, setLanguage, t } = useI18n();
  const options = useMemo(
    () => OPTIONS.map((opt) => ({ value: opt.code, label: opt.label })),
    []
  );
  const shortLabel = OPTIONS.find((opt) => opt.code === language)?.short ?? 'EN';

  return (
    <DropdownSelect
      compact
      value={language}
      options={options}
      triggerLabel={shortLabel}
      onChange={(value) => setLanguage(value as Language)}
      accessibilityLabel={t('language', 'Language')}
    />
  );
}
