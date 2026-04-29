
import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { loadResortConfig, getDefaultResortConfig, ResortConfig } from '../config/resort.config';
import { loadTranslations, getDefaultTranslations, Translations } from '../config/translations/default';
import { getActiveResortUiConfig, ResortUiConfigRow } from '../services/dataService';
import type { GuestUiConfig } from '../config/guestUi.types';
import type { ServiceMenuConfig } from '../config/serviceVisual.types';

type Language = 'en' | 'vi' | 'ko' | 'ja' | 'zh' | 'fr' | 'ru';

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  resortName: string;
  resortConfig: ResortConfig;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

/**
 * Map một row từ bảng resort_ui_config sang ResortConfig dùng trong app.
 * DB lưu snake_case + JSONB; ResortConfig dùng camelCase.
 */
function dbRowToResortConfig(row: ResortUiConfigRow): ResortConfig {
  return {
    resortName:     row.resort_name,
    resortFullName: row.resort_full_name,
    location:       row.location_name,
    coordinates:    row.coordinates,
    theme:          row.theme,
    logoPath:       row.logo_url   ?? '/logo.png',
    faviconPath:    row.favicon_url ?? '/logo.png',
    appId:          row.app_id  ?? undefined,
    appName:        row.app_name ?? undefined,
    guestUi:        row.guest_ui    as GuestUiConfig,
    serviceMenu:    row.service_menu as ServiceMenuConfig,
  };
}

const VALID_LANGS: Language[] = ['en', 'vi', 'ko', 'ja', 'zh', 'fr', 'ru'];

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('app_language') as Language;
      if (saved && VALID_LANGS.includes(saved)) return saved;
    } catch {}
    return 'vi';
  });
  const [resortConfig, setResortConfig] = useState<ResortConfig>(getDefaultResortConfig());
  const [translations, setTranslations] = useState<Translations>(getDefaultTranslations());

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try { localStorage.setItem('app_language', lang); } catch {}
  };

  // Load config và translations khi component mount
  useEffect(() => {
    const loadConfig = async () => {
      try {
        // ── 1. Thử load từ DB trước (admin có thể đã custom) ──────────────
        let config: ResortConfig | null = null;
        try {
          const dbRow = await getActiveResortUiConfig();
          if (dbRow) {
            config = dbRowToResortConfig(dbRow);
          }
        } catch {
          // API chưa sẵn sàng hoặc network lỗi — tiếp tục dùng static config
        }

        // ── 2. Fallback về file TS tĩnh nếu DB không có dữ liệu ───────────
        if (!config) {
          config = await loadResortConfig();
        }

        setResortConfig(config);
        const loadedTranslations = await loadTranslations(config.resortName);
        setTranslations(loadedTranslations);

        // ── 3. Cập nhật document title, favicon, meta tags ────────────────
        if (typeof document !== 'undefined') {
          document.title = config.appName || `${config.resortName} Digital Concierge`;

          const faviconLink = document.querySelector("link[rel='icon']") as HTMLLinkElement;
          if (faviconLink && config.faviconPath) {
            faviconLink.href = config.faviconPath;
          }

          const appleIcon = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement;
          if (appleIcon && config.faviconPath) {
            appleIcon.href = config.faviconPath;
          }

          const metaAppName = document.querySelector("meta[name='application-name']") as HTMLMetaElement;
          if (metaAppName && config.appName) {
            metaAppName.content = config.appName;
          }

          const metaAppleTitle = document.querySelector("meta[name='apple-mobile-web-app-title']") as HTMLMetaElement;
          if (metaAppleTitle && config.appName) {
            metaAppleTitle.content = config.appName;
          }
        }
      } catch (error) {
        console.error('Failed to load resort config:', error);
        setResortConfig(getDefaultResortConfig());
        setTranslations(getDefaultTranslations());
      }
    };

    loadConfig();
  }, []);

  const t = (key: string): string => {
    const baseDict = translations['en'] || {};
    const langDict = translations[language] || baseDict;
    let text = (langDict[key] ?? baseDict[key]) || key;

    // Replace placeholders
    if (typeof text === 'string') {
      text = text.replace(/{{RESORT_NAME}}/g, resortConfig.resortName);
      text = text.replace(/{{LOCATION}}/g, resortConfig.location);
    }
    
    return text;
  };

  return (
    <LanguageContext.Provider value={{ 
      language, 
      setLanguage, 
      t, 
      resortName: resortConfig.resortName,
      resortConfig 
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useTranslation must be used within a LanguageProvider');
  return context;
};
