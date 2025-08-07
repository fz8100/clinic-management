'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { ChevronDownIcon, GlobeAltIcon } from '@heroicons/react/24/outline';
import { useState, useEffect, useCallback } from 'react';

interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
}

const languages: Language[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
];

interface LanguageSwitcherProps {
  variant?: 'dropdown' | 'inline';
  showFlags?: boolean;
  className?: string;
}

export function LanguageSwitcher({ 
  variant = 'dropdown', 
  showFlags = true, 
  className = '' 
}: LanguageSwitcherProps) {
  const { locale, changeLocale, isRTL } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLanguageChange = useCallback((langCode: string) => {
    // Store user preference in localStorage
    localStorage.setItem('preferred-language', langCode);
    changeLocale(langCode);
    setIsOpen(false);
  }, [changeLocale]);

  // Auto-detect user's preferred language on first visit
  useEffect(() => {
    if (!mounted) return;
    
    const storedLanguage = localStorage.getItem('preferred-language');
    if (!storedLanguage) {
      // Try to detect from browser language
      const browserLang = navigator.language.split('-')[0];
      const supportedLang = languages.find(lang => lang.code === browserLang);
      if (supportedLang && supportedLang.code !== locale) {
        handleLanguageChange(supportedLang.code);
      }
    }
  }, [locale, mounted, handleLanguageChange]);

  if (!mounted) {
    return <div className="w-6 h-6 animate-pulse bg-gray-200 rounded" />;
  }

  const currentLanguage = languages.find(lang => lang.code === locale) || languages[0];

  if (variant === 'inline') {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <GlobeAltIcon className="w-4 h-4 text-gray-500" />
        <select
          value={locale}
          onChange={(e) => handleLanguageChange(e.target.value)}
          className="text-sm border-none bg-transparent focus:outline-none focus:ring-0"
        >
          {languages.map((language) => (
            <option key={language.code} value={language.code}>
              {showFlags && `${language.flag} `}{language.nativeName}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <button
        type="button"
        className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        {showFlags && <span className="text-lg">{currentLanguage.flag}</span>}
        <span>{currentLanguage.nativeName}</span>
        <ChevronDownIcon className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown */}
          <div className="absolute right-0 z-20 w-56 mt-2 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
            <div className="py-1" role="listbox">
              {languages.map((language) => (
                <button
                  key={language.code}
                  type="button"
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 focus:outline-none focus:bg-gray-100 flex items-center space-x-3 ${
                    locale === language.code ? 'bg-blue-50 text-blue-900' : 'text-gray-900'
                  }`}
                  onClick={() => handleLanguageChange(language.code)}
                  role="option"
                  aria-selected={locale === language.code}
                >
                  {showFlags && <span className="text-lg">{language.flag}</span>}
                  <div>
                    <div className="font-medium">{language.nativeName}</div>
                    <div className="text-xs text-gray-500">{language.name}</div>
                  </div>
                  {locale === language.code && (
                    <div className="ml-auto">
                      <div className="w-2 h-2 bg-blue-600 rounded-full" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// Geolocation-based language detection hook
export function useGeolocationLanguage() {
  const { changeLocale } = useTranslation();

  const detectLanguageByLocation = async () => {
    try {
      // First try to get location from browser geolocation API
      if ('geolocation' in navigator) {
        return new Promise<void>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            async (position) => {
              try {
                // Use a geolocation API to get country from coordinates
                const response = await fetch(
                  `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${position.coords.latitude}&longitude=${position.coords.longitude}&localityLanguage=en`
                );
                const data = await response.json();
                
                // Map country codes to languages
                const countryLanguageMap: { [key: string]: string } = {
                  'ES': 'es', 'MX': 'es', 'AR': 'es', 'CO': 'es', 'PE': 'es',
                  'FR': 'fr', 'CA': 'fr', 'BE': 'fr', 'CH': 'fr',
                  'DE': 'de', 'AT': 'de',
                  'SA': 'ar', 'AE': 'ar', 'EG': 'ar', 'JO': 'ar',
                  'CN': 'zh', 'TW': 'zh',
                  'JP': 'ja',
                  'PT': 'pt', 'BR': 'pt',
                  'IT': 'it',
                  'RU': 'ru',
                };

                const detectedLanguage = countryLanguageMap[data.countryCode] || 'en';
                const storedLanguage = localStorage.getItem('preferred-language');
                
                if (!storedLanguage && detectedLanguage !== 'en') {
                  changeLocale(detectedLanguage);
                }
                resolve();
              } catch (error) {
                reject(error);
              }
            },
            (error) => reject(error),
            { timeout: 5000 }
          );
        });
      }
    } catch (error) {
      console.log('Could not detect location for language preference:', error);
      // Fallback to browser language detection
      const browserLang = navigator.language.split('-')[0];
      const supportedLanguages = ['en', 'es', 'fr', 'de', 'ar', 'zh', 'ja', 'pt', 'it', 'ru'];
      if (supportedLanguages.includes(browserLang)) {
        const storedLanguage = localStorage.getItem('preferred-language');
        if (!storedLanguage) {
          changeLocale(browserLang);
        }
      }
    }
  };

  return { detectLanguageByLocation };
}