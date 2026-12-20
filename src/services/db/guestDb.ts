import { createDefaultLifeAreas } from '../../utils/lifeAreaMeta';
import type {
  Goal,
  GoalLog,
  LifeArea,
  Project,
  StreakState,
  Task,
} from '../../types/khatwa';
import {
  type GoalExtendedMetadata,
  type TaskExtendedMetadata,
  normalizeActiveStreak,
} from './streakHelpers';

function getTaskMetaStorageKey(userId: string): string {
  return `khatwa_task_meta_${userId}`;
}

export function loadCachedTaskMetaMap(
  userId: string
): Record<string, TaskExtendedMetadata> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(getTaskMetaStorageKey(userId));
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TaskExtendedMetadata>;
  } catch {
    return {};
  }
}

export function cacheTaskMetadata(userId: string, task: Task): void {
  if (typeof window === 'undefined') return;
  const meta: TaskExtendedMetadata = {
    projectId: task.projectId,
    description: task.description,
    scheduledDate: task.scheduledDate,
    scheduledTime: task.scheduledTime,
    durationMinutes: task.durationMinutes,
    deadline: task.deadline,
    priority: task.priority,
    tags: task.tags,
    reminder: task.reminder,
    recurrence: task.recurrence,
  };
  const hasAny = Object.values(meta).some(
    (v) => v !== undefined && (!Array.isArray(v) || v.length > 0)
  );
  if (!hasAny) return;

  try {
    const map = loadCachedTaskMetaMap(userId);
    map[task.id] = meta;
    window.localStorage.setItem(getTaskMetaStorageKey(userId), JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function removeCachedTaskMetadata(userId: string, taskId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const map = loadCachedTaskMetaMap(userId);
    if (taskId in map) {
      delete map[taskId];
      window.localStorage.setItem(getTaskMetaStorageKey(userId), JSON.stringify(map));
    }
  } catch {
    // Ignore storage errors
  }
}

function getGoalMetaStorageKey(userId: string): string {
  return `khatwa_goal_meta_${userId}`;
}

export function loadCachedGoalMetaMap(
  userId: string
): Record<string, GoalExtendedMetadata> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(getGoalMetaStorageKey(userId));
    return raw ? (JSON.parse(raw) as Record<string, GoalExtendedMetadata>) : {};
  } catch {
    return {};
  }
}

export function cacheGoalMetadata(
  userId: string,
  goal: Partial<Goal> & { id: string }
): void {
  if (typeof window === 'undefined') return;
  try {
    const map = loadCachedGoalMetaMap(userId);
    const prev = map[goal.id] ?? {};
    const merged: GoalExtendedMetadata = {
      lifeAreaId: goal.lifeAreaId ?? prev.lifeAreaId,
      targetValue: goal.targetValue ?? prev.targetValue,
      currentValue: goal.currentValue ?? prev.currentValue,
      unit: goal.unit ?? prev.unit,
      targetDate: goal.targetDate ?? prev.targetDate,
    };
    if (Object.values(merged).some((v) => v !== undefined)) {
      map[goal.id] = merged;
      window.localStorage.setItem(getGoalMetaStorageKey(userId), JSON.stringify(map));
    }
  } catch {
    // Ignore storage errors
  }
}

const GUEST_STREAK_STORAGE_KEY = 'khatwa_guest_streak_v1';

export function loadGuestStreak(now: Date = new Date()): StreakState {
  if (typeof window === 'undefined') {
    return { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
  }

  try {
    const raw = window.localStorage.getItem(GUEST_STREAK_STORAGE_KEY);
    if (!raw) {
      return { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
    }
    const parsed = JSON.parse(raw) as Partial<StreakState>;
    return normalizeActiveStreak(
      {
        currentStreak: Number(parsed.currentStreak ?? 0),
        longestStreak: Number(parsed.longestStreak ?? 0),
        lastActiveDate:
          typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
      },
      now
    );
  } catch {
    return { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
  }
}

export function saveGuestStreak(streak: StreakState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_STREAK_STORAGE_KEY, JSON.stringify(streak));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

const ONBOARDING_SEEN_KEY = 'khatwa_onboarding_seen';
const GUEST_GOALS_STORAGE_KEY = 'khatwa_guest_goals_v1';
const GUEST_TASKS_STORAGE_KEY = 'khatwa_guest_tasks_v1';

function getOnboardingStorageKey(userId?: string | null): string {
  return `khatwa_onboarding_${userId || 'guest'}`;
}

export function hasSeenGlobalOnboarding(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ONBOARDING_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setGlobalOnboardingSeen(seen: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (seen) {
      window.localStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
    } else {
      window.localStorage.removeItem(ONBOARDING_SEEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function loadGuestRoadmap(): { goals: Goal[]; tasks: Task[] } | null {
  if (typeof window === 'undefined') return null;
  try {
    const rawGoals = window.localStorage.getItem(GUEST_GOALS_STORAGE_KEY);
    const rawTasks = window.localStorage.getItem(GUEST_TASKS_STORAGE_KEY);
    if (!rawGoals) return null;
    const parsedGoals = JSON.parse(rawGoals) as Goal[];
    const parsedTasks = rawTasks ? (JSON.parse(rawTasks) as Task[]) : [];
    if (!Array.isArray(parsedGoals) || parsedGoals.length === 0) return null;
    return {
      goals: parsedGoals,
      tasks: Array.isArray(parsedTasks) ? parsedTasks : [],
    };
  } catch {
    return null;
  }
}

export function saveGuestRoadmap(goals: Goal[], tasks: Task[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_GOALS_STORAGE_KEY, JSON.stringify(goals));
    window.localStorage.setItem(GUEST_TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getLocalOnboardingCompleted(userId?: string | null): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(getOnboardingStorageKey(userId)) === 'true';
  } catch {
    return false;
  }
}

export function setLocalOnboardingCompleted(
  userId: string | null | undefined,
  completed: boolean
): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getOnboardingStorageKey(userId);
    if (completed) {
      window.localStorage.setItem(key, 'true');
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function getLifeAreasStorageKey(userId?: string | null): string {
  return userId ? `khatwa_life_areas_${userId}` : 'khatwa_guest_life_areas_v1';
}

function getProjectsStorageKey(userId?: string | null): string {
  return userId ? `khatwa_projects_${userId}` : 'khatwa_guest_projects_v1';
}

export function loadLocalLifeAreas(userId?: string | null): LifeArea[] {
  if (typeof window === 'undefined') return createDefaultLifeAreas();
  try {
    const raw = window.localStorage.getItem(getLifeAreasStorageKey(userId));
    if (!raw) {
      const defaults = createDefaultLifeAreas();
      window.localStorage.setItem(
        getLifeAreasStorageKey(userId),
        JSON.stringify(defaults)
      );
      return defaults;
    }
    const parsed = JSON.parse(raw) as LifeArea[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    const defaults = createDefaultLifeAreas();
    window.localStorage.setItem(
      getLifeAreasStorageKey(userId),
      JSON.stringify(defaults)
    );
    return defaults;
  } catch {
    return createDefaultLifeAreas();
  }
}

export function saveLocalLifeAreas(
  areas: LifeArea[],
  userId?: string | null
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getLifeAreasStorageKey(userId),
      JSON.stringify(areas)
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadLocalProjects(userId?: string | null): Project[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getProjectsStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Project[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalProjects(
  projects: Project[],
  userId?: string | null
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getProjectsStorageKey(userId),
      JSON.stringify(projects)
    );
  } catch {
    // Ignore storage errors
  }
}

function getGoalLogsStorageKey(userId?: string | null): string {
  return userId ? `khatwa_goal_logs_${userId}` : 'khatwa_guest_goal_logs_v1';
}

export function loadLocalGoalLogs(userId?: string | null): GoalLog[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getGoalLogsStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GoalLog[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalGoalLogs(
  logs: GoalLog[],
  userId?: string | null
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getGoalLogsStorageKey(userId),
      JSON.stringify(logs)
    );
  } catch {
    // Ignore storage errors
  }
}
