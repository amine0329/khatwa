import type { Task, TaskPriority } from '../types/khatwa';

export function formatDurationMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = minutes / 60;
  return Number.isInteger(hours) ? `${hours}h` : `${Number(hours.toFixed(1))}h`;
}

export function formatShortIsoDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getPriorityMeta(priority?: TaskPriority): {
  label: string;
  badgeClass: string;
  dotClass: string;
} {
  switch (priority) {
    case 'high':
      return {
        label: 'High',
        badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
        dotClass: 'bg-rose-500',
      };
    case 'medium':
      return {
        label: 'Medium',
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
        dotClass: 'bg-amber-500',
      };
    case 'low':
      return {
        label: 'Low',
        badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
        dotClass: 'bg-blue-500',
      };
    default:
      return {
        label: 'None',
        badgeClass: 'border-slate-200 bg-slate-50 text-slate-600',
        dotClass: 'bg-slate-400',
      };
  }
}

export function mapDateToDayKey(isoDate: string): Task['dayKey'] {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 'tue';
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  const day = date.getDay();
  switch (day) {
    case 1:
      return 'mon';
    case 2:
      return 'tue';
    case 3:
      return 'wed';
    case 4:
      return 'thu';
    case 5:
      return 'fri';
    default:
      return 'tue';
  }
}
