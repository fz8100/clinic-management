import { useRouter, usePathname } from 'next/navigation';
import { useCallback, useMemo, useEffect, useState } from 'react';

interface TranslationObject {
  [key: string]: string | TranslationObject;
}

// Translation cache to store loaded translations
const translationCache: { [locale: string]: TranslationObject } = {};

// Function to get nested translation value
function getNestedValue(obj: TranslationObject, path: string): string {
  const result = path.split('.').reduce((current: any, key) => {
    if (current && typeof current === 'object' && key in current) {
      return current[key];
    }
    return undefined;
  }, obj);
  
  // Return the string value if found, otherwise return the path as fallback
  return typeof result === 'string' ? result : path;
}

// Load translation file for a specific locale
async function loadTranslation(locale: string): Promise<TranslationObject> {
  if (translationCache[locale]) {
    return translationCache[locale];
  }

  try {
    // Use fetch for dynamic loading to avoid import issues
    const response = await fetch(`/locales/${locale}.json`);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${locale}.json`);
    }
    const translation = await response.json();
    translationCache[locale] = translation;
    return translation;
  } catch (error) {
    console.warn(`Translation file for locale ${locale} not found, falling back to English`);
    if (locale !== 'en') {
      return loadTranslation('en');
    }
    return {};
  }
}

export function useTranslation() {
  const router = useRouter();
  const pathname = usePathname();
  const [locale, setLocale] = useState('en');
  const [mounted, setMounted] = useState(false);
  const [translationsLoaded, setTranslationsLoaded] = useState(false);

  // Get locale from cookie or default
  useEffect(() => {
    setMounted(true);
    
    const supportedLocales = ['en', 'es', 'fr', 'de', 'ar', 'zh', 'ja', 'pt', 'it', 'ru'];
    
    // Get locale from cookie (set by middleware)
    const cookieLocale = document.cookie
      .split('; ')
      .find(row => row.startsWith('preferred-language='))
      ?.split('=')[1];
    
    const detectedLocale = cookieLocale && supportedLocales.includes(cookieLocale) ? cookieLocale : 'en';
    setLocale(detectedLocale);
  }, []);

  // Load translations when locale changes
  useEffect(() => {
    if (mounted && locale) {
      setTranslationsLoaded(false);
      loadTranslation(locale).then(() => {
        setTranslationsLoaded(true);
      }).catch((error) => {
        console.error(`Failed to load translations for ${locale}:`, error);
        setTranslationsLoaded(true); // Still set to true to prevent infinite loading
      });
    }
  }, [locale, mounted]);

  // Memoize the translation object
  const translations = useMemo(() => {
    return translationCache[locale] || {};
  }, [locale]);

  // Translation function with support for nested keys
  const t = useCallback(
    (key: string, variables?: Record<string, string | number>) => {
      // Always try to get translation from cache, even if loading
      const currentTranslations = translationCache[locale] || {};
      let translation = getNestedValue(currentTranslations, key);
      
      // Replace variables in translation
      if (variables && typeof translation === 'string') {
        Object.entries(variables).forEach(([variable, value]) => {
          translation = translation.replace(`{{${variable}}}`, String(value));
        });
      }

      return typeof translation === 'string' ? translation : key;
    },
    [locale] // Remove translationsLoaded dependency to prevent re-renders
  );

  // Function to change locale
  const changeLocale = useCallback(
    (newLocale: string) => {
      // Store user preference
      document.cookie = `preferred-language=${newLocale}; max-age=31536000; path=/`;
      
      // Update locale state immediately
      setLocale(newLocale);
      
      // Get the current URL pathname (including locale) from browser
      const currentPath = typeof window !== 'undefined' ? window.location.pathname : pathname;
      const supportedLocales = ['en', 'es', 'fr', 'de', 'ar', 'zh', 'ja', 'pt', 'it', 'ru'];
      let pathWithoutLocale = currentPath;
      
      // Check if currentPath starts with a locale and remove it
      const pathSegments = currentPath.split('/');
      if (pathSegments[1] && supportedLocales.includes(pathSegments[1])) {
        pathWithoutLocale = '/' + pathSegments.slice(2).join('/');
        if (pathWithoutLocale === '/') pathWithoutLocale = '';
      }
      
      // Navigate to the same page with new locale prefix
      const newPath = `/${newLocale}${pathWithoutLocale}`;
      router.push(newPath);
    },
    [router, pathname]
  );

  // Format date according to locale
  const formatDate = useCallback(
    (date: Date, options?: Intl.DateTimeFormatOptions) => {
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        ...options,
      }).format(date);
    },
    [locale]
  );

  // Format number according to locale
  const formatNumber = useCallback(
    (number: number, options?: Intl.NumberFormatOptions) => {
      return new Intl.NumberFormat(locale, options).format(number);
    },
    [locale]
  );

  // Format currency according to locale
  const formatCurrency = useCallback(
    (amount: number, currency = 'USD') => {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
      }).format(amount);
    },
    [locale]
  );

  // Check if current locale is RTL
  const isRTL = useMemo(() => {
    return ['ar', 'he', 'fa', 'ur'].includes(locale);
  }, [locale]);

  return {
    t,
    locale,
    changeLocale,
    formatDate,
    formatNumber,
    formatCurrency,
    isRTL,
    translations,
    mounted, // Export mounted state to prevent hydration issues
    translationsLoaded, // Export loading state
  };
}

// Server-side translation utility
export function getServerSideTranslation(locale: string) {
  return {
    t: (key: string) => {
      const translations = translationCache[locale] || {};
      return getNestedValue(translations, key);
    },
    locale,
  };
}

// Initialize translations for a locale (useful for server-side rendering)
export async function initializeTranslations(locale: string) {
  if (!translationCache[locale]) {
    await loadTranslation(locale);
  }
  return translationCache[locale];
}