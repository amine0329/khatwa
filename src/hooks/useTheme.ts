import { useCallback, useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'khatwa-theme';

function readInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // storage unavailable: fall back to system preference
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#0b0914' : '#4f46e5');
}

let currentTheme: Theme = readInitialTheme();
applyTheme(currentTheme);

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setThemeValue(next: Theme) {
  if (next === currentTheme) return;
  currentTheme = next;
  applyTheme(next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
      setThemeValue(e.newValue);
    }
  });
}

/** Shared store: every component using this hook stays in sync. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, () => currentTheme, () => 'light' as Theme);
  const setTheme = useCallback((next: Theme) => setThemeValue(next), []);
  const toggleTheme = useCallback(
    () => setThemeValue(currentTheme === 'dark' ? 'light' : 'dark'),
    []
  );
  return { theme, setTheme, toggleTheme };
}
