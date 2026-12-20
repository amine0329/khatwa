import { useCallback, useSyncExternalStore } from 'react';
import { LANGUAGES, translations, type BaseKey, type Lang } from './translations';

const STORAGE_KEY = 'khatwa-lang';

function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'fr' || value === 'ar';
}

function detectInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // storage unavailable
  }
  const nav = (navigator.language || 'en').toLowerCase();
  if (nav.startsWith('ar')) return 'ar';
  if (nav.startsWith('fr')) return 'fr';
  return 'en';
}

function applyLang(lang: Lang) {
  const meta = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  const root = document.documentElement;
  root.lang = lang;
  root.dir = meta.dir;
}

let currentLang: Lang = detectInitialLang();
applyLang(currentLang);

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setLangValue(next: Lang) {
  if (next === currentLang) return;
  currentLang = next;
  applyLang(next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}

type Params = Record<string, string | number> & { count?: number };

function interpolate(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
}

/** Translate outside React (e.g. inside callbacks). Uses the current language. */
export function translate(key: BaseKey, params?: Params, lang: Lang = currentLang): string {
  const dict = translations[lang] as Record<string, string>;
  const fallback = translations.en as Record<string, string>;

  let template: string | undefined;
  if (params && typeof params.count === 'number') {
    const category = new Intl.PluralRules(lang).select(params.count);
    template = dict[`${key}_${category}`] ?? dict[`${key}_other`];
    template ??= fallback[`${key}_${category}`] ?? fallback[`${key}_other`];
  }
  template ??= dict[key] ?? fallback[key] ?? key;
  return interpolate(template, params);
}

export function getLang(): Lang {
  return currentLang;
}

export function useI18n() {
  const lang = useSyncExternalStore(subscribe, () => currentLang, () => 'en' as Lang);
  const meta = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  const t = useCallback(
    (key: BaseKey, params?: Params) => translate(key, params, lang),
    [lang]
  );
  const setLang = useCallback((next: Lang) => setLangValue(next), []);

  return { lang, t, setLang, dir: meta.dir, locale: meta.locale };
}
