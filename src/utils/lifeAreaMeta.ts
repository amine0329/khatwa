import {
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  Dumbbell,
  Gamepad2,
  GraduationCap,
  Heart,
  Sparkles,
  Sun,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { BaseKey } from '../i18n/translations';
import type {
  LifeArea,
  LifeAreaColor,
  LifeAreaIconName,
} from '../types/khatwa';

export const LIFE_AREA_ICONS: Record<LifeAreaIconName, LucideIcon> = {
  Briefcase,
  Dumbbell,
  Wallet,
  Sparkles,
  Gamepad2,
  GraduationCap,
  Users,
  Heart,
  Sun,
  Compass,
  Code2,
  BookOpen,
};

export const LIFE_AREA_COLOR_CLASSES: Record<
  LifeAreaColor,
  { bg: string; text: string; border: string; swatch: string }
> = {
  indigo: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-600',
    border: 'border-indigo-200',
    swatch: 'bg-indigo-600',
  },
  emerald: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-600',
    border: 'border-emerald-200',
    swatch: 'bg-emerald-600',
  },
  amber: {
    bg: 'bg-amber-50',
    text: 'text-amber-600',
    border: 'border-amber-200',
    swatch: 'bg-amber-500',
  },
  violet: {
    bg: 'bg-violet-50',
    text: 'text-violet-600',
    border: 'border-violet-200',
    swatch: 'bg-violet-600',
  },
  sky: {
    bg: 'bg-sky-50',
    text: 'text-sky-600',
    border: 'border-sky-200',
    swatch: 'bg-sky-500',
  },
  blue: {
    bg: 'bg-blue-50',
    text: 'text-blue-600',
    border: 'border-blue-200',
    swatch: 'bg-blue-600',
  },
  rose: {
    bg: 'bg-rose-50',
    text: 'text-rose-600',
    border: 'border-rose-200',
    swatch: 'bg-rose-600',
  },
  pink: {
    bg: 'bg-pink-50',
    text: 'text-pink-600',
    border: 'border-pink-200',
    swatch: 'bg-pink-600',
  },
  teal: {
    bg: 'bg-teal-50',
    text: 'text-teal-600',
    border: 'border-teal-200',
    swatch: 'bg-teal-600',
  },
};

export const DEFAULT_LIFE_AREAS_TEMPLATE: Array<{
  name: string;
  icon: LifeAreaIconName;
  color: LifeAreaColor;
}> = [
  { name: 'Work & Career', icon: 'Briefcase', color: 'indigo' },
  { name: 'Sport & Health', icon: 'Dumbbell', color: 'emerald' },
  { name: 'Money & Finance', icon: 'Wallet', color: 'amber' },
  { name: 'Personal Development', icon: 'Sparkles', color: 'violet' },
  { name: 'Fun & Relaxation', icon: 'Gamepad2', color: 'sky' },
  { name: 'Education & Learning', icon: 'GraduationCap', color: 'blue' },
  { name: 'Family & Friends', icon: 'Users', color: 'rose' },
  { name: 'Love & Relationships', icon: 'Heart', color: 'pink' },
  { name: 'Spirituality', icon: 'Sun', color: 'teal' },
];

export function createDefaultLifeAreas(): LifeArea[] {
  const now = new Date().toISOString();
  return DEFAULT_LIFE_AREAS_TEMPLATE.map((item) => ({
    id: crypto.randomUUID(),
    name: item.name,
    icon: item.icon,
    color: item.color,
    createdAt: now,
  }));
}

const DEFAULT_LIFE_AREA_NAME_KEYS: Record<string, BaseKey> = {
  'Work & Career': 'lifeAreas.default.workCareer',
  'Sport & Health': 'lifeAreas.default.sportHealth',
  'Money & Finance': 'lifeAreas.default.moneyFinance',
  'Personal Development': 'lifeAreas.default.personalDev',
  'Fun & Relaxation': 'lifeAreas.default.funRelax',
  'Education & Learning': 'lifeAreas.default.educationLearning',
  'Family & Friends': 'lifeAreas.default.familyFriends',
  'Love & Relationships': 'lifeAreas.default.loveRelationships',
  Spirituality: 'lifeAreas.default.spirituality',
};

/**
 * Display-time localization for the 9 default Life Areas.
 * Leaves custom user-created names untouched.
 */
export function getLocalizedLifeAreaName(
  name: string,
  t: (key: BaseKey) => string
): string {
  const key = DEFAULT_LIFE_AREA_NAME_KEYS[name];
  return key ? t(key) : name;
}
