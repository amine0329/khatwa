import { useCallback, useSyncExternalStore } from 'react';

export type WeekStart = 'monday' | 'sunday' | 'saturday';
export type WeeklyReviewDay = 'friday' | 'sunday';

export interface KhatwaSettings {
  weekStart: WeekStart;
  weeklyReviewDay: WeeklyReviewDay;
  defaultFocusMinutes: 15 | 25 | 45;
  reminderEnabled: boolean;
  reminderTime: string;
}

const STORAGE_KEY = 'khatwa-settings';

const DEFAULT_SETTINGS: KhatwaSettings = {
  weekStart: 'monday',
  weeklyReviewDay: 'sunday',
  defaultFocusMinutes: 25,
  reminderEnabled: false,
  reminderTime: '09:00',
};

function loadSettings(): KhatwaSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<KhatwaSettings>;
    return {
      weekStart:
        parsed.weekStart === 'monday' || parsed.weekStart === 'sunday' || parsed.weekStart === 'saturday'
          ? parsed.weekStart
          : DEFAULT_SETTINGS.weekStart,
      weeklyReviewDay:
        parsed.weeklyReviewDay === 'friday' || parsed.weeklyReviewDay === 'sunday'
          ? parsed.weeklyReviewDay
          : DEFAULT_SETTINGS.weeklyReviewDay,
      defaultFocusMinutes:
        parsed.defaultFocusMinutes === 15 || parsed.defaultFocusMinutes === 25 || parsed.defaultFocusMinutes === 45
          ? parsed.defaultFocusMinutes
          : DEFAULT_SETTINGS.defaultFocusMinutes,
      reminderEnabled: Boolean(parsed.reminderEnabled),
      reminderTime:
        typeof parsed.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.reminderTime)
          ? parsed.reminderTime
          : DEFAULT_SETTINGS.reminderTime,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let currentSettings: KhatwaSettings = loadSettings();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function updateSettings(patch: Partial<KhatwaSettings>) {
  currentSettings = { ...currentSettings, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentSettings));
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}

export function useKhatwaSettings() {
  const settings = useSyncExternalStore(
    subscribe,
    () => currentSettings,
    () => DEFAULT_SETTINGS
  );
  const setSettings = useCallback((patch: Partial<KhatwaSettings>) => {
    updateSettings(patch);
  }, []);

  return { settings, setSettings };
}
