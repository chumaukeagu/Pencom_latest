import { useState, useEffect, ReactNode } from 'react';
import { 
  I18nContext, 
  LANGUAGES, 
  TRANSLATIONS, 
  getNestedTranslation, 
  getDefaultLocale,
  Language,
  Country
} from '@/lib/i18n';

interface I18nProviderProps {
  children: ReactNode;
}

export const I18nProvider = ({ children }: I18nProviderProps) => {
  const [language, setLanguageState] = useState<string>('en');
  const [country, setCountryState] = useState<string>('US');

  // Load from localStorage on mount
  useEffect(() => {
    const savedLanguage = localStorage.getItem('pencom_language');
    const savedCountry = localStorage.getItem('pencom_country');
    
    if (savedLanguage && savedCountry) {
      setLanguageState(savedLanguage);
      setCountryState(savedCountry);
    } else {
      // Use browser default
      const defaultLocale = getDefaultLocale();
      setLanguageState(defaultLocale.language);
      setCountryState(defaultLocale.country);
    }
  }, []);

  // Save to localStorage when changed
  const setLanguage = (newLanguage: string) => {
    setLanguageState(newLanguage);
    localStorage.setItem('pencom_language', newLanguage);
    
    // Auto-set country to first available for this language
    const languageConfig = LANGUAGES.find(l => l.code === newLanguage);
    if (languageConfig && languageConfig.countries.length > 0) {
      const newCountry = languageConfig.countries[0].code;
      setCountryState(newCountry);
      localStorage.setItem('pencom_country', newCountry);
    }
  };

  const setCountry = (newCountry: string) => {
    setCountryState(newCountry);
    localStorage.setItem('pencom_country', newCountry);
  };

  // Get current translations
  const translations = TRANSLATIONS[language] || TRANSLATIONS['en'];

  // Translation function
  const t = (key: string, fallback?: string): string => {
    const translation = getNestedTranslation(translations, key);
    return translation !== key ? translation : (fallback || key);
  };

  // Get language configuration
  const getLanguageConfig = (): Language | undefined => {
    return LANGUAGES.find(l => l.code === language);
  };

  // Get country configuration
  const getCountryConfig = (): Country | undefined => {
    const languageConfig = getLanguageConfig();
    return languageConfig?.countries.find(c => c.code === country);
  };

  const contextValue = {
    language,
    country,
    translations,
    t,
    setLanguage,
    setCountry,
    getLanguageConfig,
    getCountryConfig
  };

  return (
    <I18nContext.Provider value={contextValue}>
      {children}
    </I18nContext.Provider>
  );
};