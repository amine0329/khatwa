import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { createDefaultLifeAreas } from '../utils/lifeAreaMeta';
import type {
  Goal,
  GoalLevel,
  GoalLog,
  LifeArea,
  LifeAreaColor,
  LifeAreaIconName,
  Project,
  StreakState,
  Task,
  TaskPriority,
  TaskRecurrence,
} from '../types/khatwa';

function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

interface GoalRow {
  id: string;
  user_id: string;
  title: string;
  short_label: string;
  level: GoalLevel;
  parent_id: string | null;
  progress: number;
  timeframe: string;
  status: 'active' | 'locked';
  life_area_id?: string | null;
  target_value?: number | null;
  current_value?: number | null;
  unit?: string | null;
  target_date?: string | null;
  created_at?: string;
}

interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  goal_id: string;
  project_id?: string | null;
  tag: string;
  completed: boolean;
  is_focus: boolean;
  day_key: Task['dayKey'];
  description?: string | null;
  scheduled_date?: string | null;
  scheduled_time?: string | null;
  duration_minutes?: number | null;
  deadline?: string | null;
  priority?: TaskPriority | null;
  tags?: string[] | null;
  reminder?: string | null;
  recurrence?: TaskRecurrence | null;
  created_at?: string;
}

type TaskExtendedMetadata = Pick<
  Task,
  | 'projectId'
  | 'description'
  | 'scheduledDate'
  | 'scheduledTime'
  | 'durationMinutes'
  | 'deadline'
  | 'priority'
  | 'tags'
  | 'reminder'
  | 'recurrence'
>;

function getTaskMetaStorageKey(userId: string): string {
  return `khatwa_task_meta_${userId}`;
}

function loadCachedTaskMetaMap(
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

function cacheTaskMetadata(userId: string, task: Task): void {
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

function removeCachedTaskMetadata(userId: string, taskId: string): void {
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

type GoalExtendedMetadata = Pick<
  Goal,
  'lifeAreaId' | 'targetValue' | 'currentValue' | 'unit' | 'targetDate'
>;

function getGoalMetaStorageKey(userId: string): string {
  return `khatwa_goal_meta_${userId}`;
}

function loadCachedGoalMetaMap(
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

function cacheGoalMetadata(userId: string, goal: Partial<Goal> & { id: string }): void {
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

function mapGoalFromRow(
  row: GoalRow,
  cachedMeta?: GoalExtendedMetadata
): Goal {
  return {
    id: row.id,
    title: row.title,
    shortLabel: row.short_label,
    level: row.level,
    parentId: row.parent_id,
    progress: row.progress ?? 0,
    timeframe: row.timeframe,
    status: row.status,
    lifeAreaId: row.life_area_id ?? cachedMeta?.lifeAreaId,
    targetValue: row.target_value ?? cachedMeta?.targetValue,
    currentValue: row.current_value ?? cachedMeta?.currentValue,
    unit: row.unit ?? cachedMeta?.unit,
    targetDate: row.target_date ?? cachedMeta?.targetDate,
  };
}

function mapCoreGoalToRow(userId: string, goal: Goal): GoalRow {
  return {
    id: goal.id,
    user_id: userId,
    title: goal.title,
    short_label: goal.shortLabel,
    level: goal.level,
    parent_id: goal.parentId,
    progress: goal.progress,
    timeframe: goal.timeframe,
    status: goal.status,
  };
}

function mapGoalToRow(userId: string, goal: Goal): GoalRow {
  const row = mapCoreGoalToRow(userId, goal);
  if (goal.lifeAreaId !== undefined) row.life_area_id = goal.lifeAreaId;
  if (goal.targetValue !== undefined) row.target_value = goal.targetValue;
  if (goal.currentValue !== undefined) row.current_value = goal.currentValue;
  if (goal.unit !== undefined) row.unit = goal.unit;
  if (goal.targetDate !== undefined) row.target_date = goal.targetDate;
  return row;
}

function mapTaskFromRow(
  row: TaskRow,
  cachedMeta?: TaskExtendedMetadata
): Task {
  return {
    id: row.id,
    title: row.title,
    goalId: row.goal_id,
    projectId: row.project_id ?? cachedMeta?.projectId,
    tag: row.tag,
    completed: row.completed,
    isFocus: row.is_focus,
    dayKey: row.day_key,
    description: row.description ?? cachedMeta?.description,
    scheduledDate: row.scheduled_date ?? cachedMeta?.scheduledDate,
    scheduledTime: row.scheduled_time ?? cachedMeta?.scheduledTime,
    durationMinutes: row.duration_minutes ?? cachedMeta?.durationMinutes,
    deadline: row.deadline ?? cachedMeta?.deadline,
    priority: row.priority ?? cachedMeta?.priority,
    tags: row.tags ?? cachedMeta?.tags,
    reminder: row.reminder ?? cachedMeta?.reminder,
    recurrence: row.recurrence ?? cachedMeta?.recurrence,
  };
}

function mapCoreTaskToRow(userId: string, task: Task): TaskRow {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    goal_id: task.goalId,
    tag: task.tag,
    completed: task.completed,
    is_focus: task.isFocus,
    day_key: task.dayKey,
  };
}

function mapTaskToRow(userId: string, task: Task): TaskRow {
  const row: TaskRow = mapCoreTaskToRow(userId, task);
  if (task.projectId !== undefined) row.project_id = task.projectId;
  if (task.description !== undefined) row.description = task.description;
  if (task.scheduledDate !== undefined) row.scheduled_date = task.scheduledDate;
  if (task.scheduledTime !== undefined) row.scheduled_time = task.scheduledTime;
  if (task.durationMinutes !== undefined) row.duration_minutes = task.durationMinutes;
  if (task.deadline !== undefined) row.deadline = task.deadline;
  if (task.priority !== undefined) row.priority = task.priority;
  if (task.tags !== undefined) row.tags = task.tags;
  if (task.reminder !== undefined) row.reminder = task.reminder;
  if (task.recurrence !== undefined) row.recurrence = task.recurrence;
  return row;
}

function createStarterFourHorizonThread(): Goal[] {
  const visionId = crypto.randomUUID();
  const annualId = crypto.randomUUID();
  const monthlyId = crypto.randomUUID();
  const weeklyId = crypto.randomUUID();

  return [
    {
      id: visionId,
      title: 'Build a successful software company',
      shortLabel: '5Y Vision',
      level: 'vision',
      parentId: null,
      progress: 0,
      timeframe: '2026 - 2031',
      status: 'active',
    },
    {
      id: annualId,
      title: '2026 Annual Goal',
      shortLabel: '2026 Goal',
      level: 'annual',
      parentId: visionId,
      progress: 0,
      timeframe: '2026',
      status: 'active',
    },
    {
      id: monthlyId,
      title: 'Dec Monthly Goal',
      shortLabel: 'Dec',
      level: 'monthly',
      parentId: annualId,
      progress: 0,
      timeframe: 'December 2026',
      status: 'active',
    },
    {
      id: weeklyId,
      title: 'Build MVP Prototype',
      shortLabel: 'Week 2',
      level: 'weekly',
      parentId: monthlyId,
      progress: 0,
      timeframe: 'Week 2 Objective',
      status: 'active',
    },
  ];
}

export async function fetchUserGoalsAndTasks(
  userId: string
): Promise<{ goals: Goal[]; tasks: Task[] }> {
  const client = requireSupabase();
  const [goalsRes, tasksRes] = await Promise.all([
    client
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    client
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
  ]);

  if (goalsRes.error) throw goalsRes.error;
  if (tasksRes.error) throw tasksRes.error;

  const cachedMetaMap = loadCachedTaskMetaMap(userId);
  const cachedGoalMetaMap = loadCachedGoalMetaMap(userId);

  return {
    goals: (goalsRes.data as GoalRow[]).map((row) =>
      mapGoalFromRow(row, cachedGoalMetaMap[row.id])
    ),
    tasks: (tasksRes.data as TaskRow[]).map((row) =>
      mapTaskFromRow(row, cachedMetaMap[row.id])
    ),
  };
}

export async function seedStarterGoalsForUser(userId: string): Promise<Goal[]> {
  const client = requireSupabase();
  const starterGoals = createStarterFourHorizonThread();
  const { error: seedError } = await client
    .from('goals')
    .insert(starterGoals.map((goal) => mapGoalToRow(userId, goal)));

  if (seedError) throw seedError;
  return starterGoals;
}

export async function fetchOrSeedUserData(
  userId: string
): Promise<{ goals: Goal[]; tasks: Task[]; seeded: boolean }> {
  const { goals: existingGoals, tasks: existingTasks } =
    await fetchUserGoalsAndTasks(userId);

  if (existingGoals.length === 0) {
    const starterGoals = await seedStarterGoalsForUser(userId);
    return {
      goals: starterGoals,
      tasks: existingTasks,
      seeded: true,
    };
  }

  return {
    goals: existingGoals,
    tasks: existingTasks,
    seeded: false,
  };
}

export async function insertGoal(userId: string, goal: Goal): Promise<void> {
  const client = requireSupabase();
  cacheGoalMetadata(userId, goal);

  const { error } = await client.from('goals').insert(mapGoalToRow(userId, goal));
  if (!error) return;

  const isUnknownColumnError =
    error.code === 'PGRST204' ||
    error.message.toLowerCase().includes('column') ||
    error.message.toLowerCase().includes('schema cache');

  if (isUnknownColumnError) {
    const { error: fallbackError } = await client
      .from('goals')
      .insert(mapCoreGoalToRow(userId, goal));
    if (fallbackError) throw fallbackError;
    return;
  }

  throw error;
}

export async function replaceRoadmapGoals(
  userId: string,
  newGoals: Goal[],
  oldGoalIds: string[],
  fallbackWeeklyGoalId: string
): Promise<void> {
  const client = requireSupabase();
  if (newGoals.length > 0) {
    const { error: insertError } = await client
      .from('goals')
      .insert(newGoals.map((goal) => mapGoalToRow(userId, goal)));

    if (insertError) throw insertError;
  }

  const { error: relinkError } = await client
    .from('tasks')
    .update({ goal_id: fallbackWeeklyGoalId })
    .eq('user_id', userId);

  if (relinkError) throw relinkError;

  if (oldGoalIds.length > 0) {
    const { error: deleteError } = await client
      .from('goals')
      .delete()
      .eq('user_id', userId)
      .in('id', oldGoalIds);

    if (deleteError) throw deleteError;
  }
}

export async function updateGoalStatus(
  userId: string,
  goalId: string,
  status: Goal['status'],
  timeframe?: string
): Promise<void> {
  const client = requireSupabase();
  const payload: { status: Goal['status']; timeframe?: string } = { status };
  if (timeframe !== undefined) {
    payload.timeframe = timeframe;
  }

  const { error } = await client
    .from('goals')
    .update(payload)
    .eq('user_id', userId)
    .eq('id', goalId);

  if (error) throw error;
}

export async function deleteGoalsAndTasks(
  userId: string,
  goalIds: string[]
): Promise<void> {
  if (goalIds.length === 0) return;
  const client = requireSupabase();

  const { error: tasksError } = await client
    .from('tasks')
    .delete()
    .eq('user_id', userId)
    .in('goal_id', goalIds);

  if (tasksError) throw tasksError;

  const { error: goalsError } = await client
    .from('goals')
    .delete()
    .eq('user_id', userId)
    .in('id', goalIds);

  if (goalsError) throw goalsError;
}

export async function insertTask(userId: string, task: Task): Promise<void> {
  const client = requireSupabase();
  cacheTaskMetadata(userId, task);

  const { error } = await client.from('tasks').insert(mapTaskToRow(userId, task));
  if (!error) return;

  const isUnknownColumnError =
    error.code === 'PGRST204' ||
    error.message.toLowerCase().includes('column') ||
    error.message.toLowerCase().includes('schema cache');

  if (isUnknownColumnError) {
    const { error: fallbackError } = await client
      .from('tasks')
      .insert(mapCoreTaskToRow(userId, task));
    if (fallbackError) throw fallbackError;
    return;
  }

  throw error;
}

export async function updateTasksCompleted(
  userId: string,
  taskIds: string[],
  completed: boolean
): Promise<void> {
  if (taskIds.length === 0) return;
  const client = requireSupabase();

  const { error } = await client
    .from('tasks')
    .update({ completed })
    .eq('user_id', userId)
    .in('id', taskIds);

  if (error) throw error;
}

export async function updateTaskDayKey(
  userId: string,
  taskId: string,
  dayKey: Task['dayKey']
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('tasks')
    .update({ day_key: dayKey })
    .eq('user_id', userId)
    .eq('id', taskId);

  if (error) throw error;
}

export async function updateTasksDayKey(
  userId: string,
  taskIds: string[],
  dayKey: Task['dayKey']
): Promise<void> {
  if (taskIds.length === 0) return;
  const client = requireSupabase();

  const { error } = await client
    .from('tasks')
    .update({ day_key: dayKey })
    .eq('user_id', userId)
    .in('id', taskIds);

  if (error) throw error;
}

export async function deleteTaskById(userId: string, taskId: string): Promise<void> {
  const client = requireSupabase();
  removeCachedTaskMetadata(userId, taskId);
  const { error } = await client
    .from('tasks')
    .delete()
    .eq('user_id', userId)
    .eq('id', taskId);

  if (error) throw error;
}

const GUEST_STREAK_STORAGE_KEY = 'khatwa_guest_streak_v1';

interface ProfileStreakRow {
  current_streak: number | null;
  longest_streak: number | null;
  last_active_date: string | null;
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayLocalDateString(date: Date = new Date()): string {
  const yesterday = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - 1
  );
  return getLocalDateString(yesterday);
}

export function normalizeActiveStreak(
  streak: StreakState,
  now: Date = new Date()
): StreakState {
  const today = getLocalDateString(now);
  const yesterday = getYesterdayLocalDateString(now);
  const isStillActive =
    streak.lastActiveDate === today || streak.lastActiveDate === yesterday;

  return {
    currentStreak: isStillActive ? Math.max(0, streak.currentStreak) : 0,
    longestStreak: Math.max(0, streak.longestStreak, isStillActive ? streak.currentStreak : 0),
    lastActiveDate: streak.lastActiveDate,
  };
}

export function computeNextStreak(
  prev: StreakState,
  now: Date = new Date()
): StreakState {
  const today = getLocalDateString(now);
  const yesterday = getYesterdayLocalDateString(now);

  let nextCurrent = 1;
  if (prev.lastActiveDate === today) {
    nextCurrent = Math.max(1, prev.currentStreak);
  } else if (prev.lastActiveDate === yesterday) {
    nextCurrent = Math.max(0, prev.currentStreak) + 1;
  }

  const nextLongest = Math.max(0, prev.longestStreak, nextCurrent);

  return {
    currentStreak: nextCurrent,
    longestStreak: nextLongest,
    lastActiveDate: today,
  };
}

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

export async function fetchUserStreak(
  userId: string,
  now: Date = new Date()
): Promise<StreakState> {
  if (!supabase) {
    return loadGuestStreak(now);
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('current_streak, longest_streak, last_active_date')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      return { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
    }

    const row = data as ProfileStreakRow;
    return normalizeActiveStreak(
      {
        currentStreak: Number(row.current_streak ?? 0),
        longestStreak: Number(row.longest_streak ?? 0),
        lastActiveDate: row.last_active_date ?? null,
      },
      now
    );
  } catch {
    return { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
  }
}

export async function recordDailyStreak(
  userId: string | null | undefined,
  fallbackCurrent?: StreakState
): Promise<StreakState> {
  const now = new Date();

  if (!userId || !supabase) {
    const base = fallbackCurrent ?? loadGuestStreak(now);
    const next = computeNextStreak(base, now);
    saveGuestStreak(next);
    return next;
  }

  let base: StreakState = fallbackCurrent ?? {
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
  };

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('current_streak, longest_streak, last_active_date')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data) {
      const row = data as ProfileStreakRow;
      base = {
        currentStreak: Number(row.current_streak ?? 0),
        longestStreak: Number(row.longest_streak ?? 0),
        lastActiveDate: row.last_active_date ?? null,
      };
    }
  } catch {
    // Fall back to provided state if profile fetch fails
  }

  const next = computeNextStreak(base, now);

  try {
    const { error: upsertError } = await supabase.from('profiles').upsert(
      {
        id: userId,
        current_streak: next.currentStreak,
        longest_streak: next.longestStreak,
        last_active_date: next.lastActiveDate,
      },
      { onConflict: 'id' }
    );

    if (upsertError) {
      console.warn('Could not persist streak to profiles:', upsertError.message);
    }
  } catch (err) {
    console.warn('Failed to persist streak to Supabase profiles:', err);
  }

  return next;
}

/** Writes an exact streak value (used by Undo). */
export async function restoreStreak(
  userId: string | null | undefined,
  streak: StreakState
): Promise<void> {
  if (!userId || !supabase) {
    saveGuestStreak(streak);
    return;
  }

  try {
    const { error } = await supabase.from('profiles').upsert(
      {
        id: userId,
        current_streak: streak.currentStreak,
        longest_streak: streak.longestStreak,
        last_active_date: streak.lastActiveDate,
      },
      { onConflict: 'id' }
    );
    if (error) {
      console.warn('Could not restore streak in profiles:', error.message);
    }
  } catch (err) {
    console.warn('Failed to restore streak in Supabase profiles:', err);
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

export async function fetchOnboardingCompleted(userId: string): Promise<boolean> {
  if (getLocalOnboardingCompleted(userId)) {
    return true;
  }

  if (!supabase) {
    return false;
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('onboarding_completed')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data) {
      const isCompleted =
        (data as { onboarding_completed?: boolean | null }).onboarding_completed === true;
      if (isCompleted) {
        setLocalOnboardingCompleted(userId, true);
        return true;
      }
      return false;
    }

    if (!error && !data) {
      await supabase.from('profiles').upsert(
        {
          id: userId,
          onboarding_completed: false,
        },
        { onConflict: 'id' }
      );
    }
  } catch {
    // Fallback gracefully on missing row, column, or RLS error
  }

  return false;
}

export async function markOnboardingCompleted(
  userId?: string | null
): Promise<void> {
  setGlobalOnboardingSeen(true);
  if (userId) {
    setLocalOnboardingCompleted(userId, true);
  }

  if (!userId || !supabase) {
    return;
  }

  try {
    const { error } = await supabase.from('profiles').upsert(
      {
        id: userId,
        onboarding_completed: true,
      },
      { onConflict: 'id' }
    );

    if (error) {
      console.warn('Could not persist onboarding_completed to profiles:', error.message);
    }
  } catch (err) {
    console.warn('Failed to persist onboarding_completed:', err);
  }
}

export async function saveOnboardingPlan(
  userId: string | null | undefined,
  goals: Goal[],
  tasks: Task[]
): Promise<void> {
  if (userId && supabase) {
    if (goals.length > 0) {
      const { error: goalsError } = await supabase
        .from('goals')
        .insert(goals.map((goal) => mapGoalToRow(userId, goal)));

      if (goalsError) throw goalsError;
    }

    if (tasks.length > 0) {
      const { error: tasksError } = await supabase
        .from('tasks')
        .insert(tasks.map((task) => mapTaskToRow(userId, task)));

      if (tasksError) throw tasksError;
    }
  } else {
    saveGuestRoadmap(goals, tasks);
  }

  await markOnboardingCompleted(userId);
}

interface LifeAreaRow {
  id: string;
  user_id: string;
  name: string;
  icon: LifeAreaIconName;
  color: LifeAreaColor;
  created_at?: string;
}

interface ProjectRow {
  id: string;
  user_id: string;
  life_area_id: string;
  goal_id: string;
  title: string;
  description?: string | null;
  status: 'active' | 'completed';
  created_at?: string;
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

export async function fetchOrSeedLifeAreasAndProjects(
  userId: string
): Promise<{ lifeAreas: LifeArea[]; projects: Project[] }> {
  if (!supabase) {
    return {
      lifeAreas: loadLocalLifeAreas(userId),
      projects: loadLocalProjects(userId),
    };
  }

  try {
    const [areasRes, projectsRes] = await Promise.all([
      supabase
        .from('life_areas')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      supabase
        .from('projects')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
    ]);

    if (areasRes.error || projectsRes.error) {
      return {
        lifeAreas: loadLocalLifeAreas(userId),
        projects: loadLocalProjects(userId),
      };
    }

    let areas: LifeArea[] = (areasRes.data as LifeAreaRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      icon: row.icon,
      color: row.color,
      createdAt: row.created_at ?? new Date().toISOString(),
    }));

    if (areas.length === 0) {
      areas = createDefaultLifeAreas();
      const { error: seedError } = await supabase.from('life_areas').insert(
        areas.map((a) => ({
          id: a.id,
          user_id: userId,
          name: a.name,
          icon: a.icon,
          color: a.color,
          created_at: a.createdAt,
        }))
      );
      if (seedError) {
        console.warn('Could not seed life_areas in Supabase:', seedError.message);
      }
    }

    const projects: Project[] = (projectsRes.data as ProjectRow[]).map((row) => ({
      id: row.id,
      lifeAreaId: row.life_area_id,
      goalId: row.goal_id,
      title: row.title,
      description: row.description ?? undefined,
      status: row.status,
      createdAt: row.created_at ?? new Date().toISOString(),
    }));

    saveLocalLifeAreas(areas, userId);
    saveLocalProjects(projects, userId);
    return { lifeAreas: areas, projects };
  } catch {
    return {
      lifeAreas: loadLocalLifeAreas(userId),
      projects: loadLocalProjects(userId),
    };
  }
}

export async function insertLifeArea(
  userId: string | null | undefined,
  area: LifeArea
): Promise<void> {
  const existing = loadLocalLifeAreas(userId);
  saveLocalLifeAreas([...existing, area], userId);

  if (!userId || !supabase) return;

  try {
    const { error } = await supabase.from('life_areas').insert({
      id: area.id,
      user_id: userId,
      name: area.name,
      icon: area.icon,
      color: area.color,
      created_at: area.createdAt,
    });
    if (error) {
      console.warn('Could not insert life_area to Supabase:', error.message);
    }
  } catch (err) {
    console.warn('Failed to insert life_area:', err);
  }
}

export async function insertProject(
  userId: string | null | undefined,
  project: Project
): Promise<void> {
  const existing = loadLocalProjects(userId);
  saveLocalProjects([...existing, project], userId);

  if (!userId || !supabase) return;

  try {
    const { error } = await supabase.from('projects').insert({
      id: project.id,
      user_id: userId,
      life_area_id: project.lifeAreaId,
      goal_id: project.goalId,
      title: project.title,
      description: project.description ?? null,
      status: project.status,
      created_at: project.createdAt,
    });
    if (error) {
      console.warn('Could not insert project to Supabase:', error.message);
    }
  } catch (err) {
    console.warn('Failed to insert project:', err);
  }
}

export async function updateProjectStatus(
  userId: string | null | undefined,
  projectId: string,
  status: Project['status']
): Promise<void> {
  const existing = loadLocalProjects(userId);
  saveLocalProjects(
    existing.map((p) => (p.id === projectId ? { ...p, status } : p)),
    userId
  );

  if (!userId || !supabase) return;

  try {
    const { error } = await supabase
      .from('projects')
      .update({ status })
      .eq('user_id', userId)
      .eq('id', projectId);
    if (error) {
      console.warn('Could not update project status:', error.message);
    }
  } catch (err) {
    console.warn('Failed to update project status:', err);
  }
}

export async function deleteProjectById(
  userId: string | null | undefined,
  projectId: string
): Promise<void> {
  const existing = loadLocalProjects(userId);
  saveLocalProjects(
    existing.filter((p) => p.id !== projectId),
    userId
  );

  if (!userId || !supabase) return;

  try {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('user_id', userId)
      .eq('id', projectId);
    if (error) {
      console.warn('Could not delete project from Supabase:', error.message);
    }
  } catch (err) {
    console.warn('Failed to delete project:', err);
  }
}

interface GoalLogRow {
  id: string;
  user_id: string;
  goal_id: string;
  value: number;
  note?: string | null;
  logged_at: string;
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

export async function fetchGoalLogs(userId: string): Promise<GoalLog[]> {
  if (!supabase) {
    return loadLocalGoalLogs(userId);
  }

  try {
    const { data, error } = await supabase
      .from('goal_logs')
      .select('*')
      .eq('user_id', userId)
      .order('logged_at', { ascending: true });

    if (error || !data) {
      return loadLocalGoalLogs(userId);
    }

    const logs: GoalLog[] = (data as GoalLogRow[]).map((row) => ({
      id: row.id,
      goalId: row.goal_id,
      value: Number(row.value),
      note: row.note ?? undefined,
      loggedAt: row.logged_at,
    }));

    saveLocalGoalLogs(logs, userId);
    return logs;
  } catch {
    return loadLocalGoalLogs(userId);
  }
}

export async function insertGoalLog(
  userId: string | null | undefined,
  log: GoalLog
): Promise<void> {
  const existing = loadLocalGoalLogs(userId);
  saveLocalGoalLogs([...existing, log], userId);

  if (!userId || !supabase) return;

  try {
    const { error } = await supabase.from('goal_logs').insert({
      id: log.id,
      user_id: userId,
      goal_id: log.goalId,
      value: log.value,
      note: log.note ?? null,
      logged_at: log.loggedAt,
    });
    if (error) {
      console.warn('Could not insert goal_log to Supabase:', error.message);
    }
  } catch (err) {
    console.warn('Failed to insert goal_log:', err);
  }
}

export async function updateGoalQuantitative(
  userId: string | null | undefined,
  goalId: string,
  updates: Partial<Pick<Goal, 'currentValue' | 'targetValue' | 'unit' | 'targetDate'>>
): Promise<void> {
  if (!userId || !supabase) return;

  cacheGoalMetadata(userId, { id: goalId, ...updates });

  const payload: Record<string, unknown> = {};
  if (updates.currentValue !== undefined) payload.current_value = updates.currentValue;
  if (updates.targetValue !== undefined) payload.target_value = updates.targetValue;
  if (updates.unit !== undefined) payload.unit = updates.unit;
  if (updates.targetDate !== undefined) payload.target_date = updates.targetDate;

  if (Object.keys(payload).length === 0) return;

  try {
    const { error } = await supabase
      .from('goals')
      .update(payload)
      .eq('user_id', userId)
      .eq('id', goalId);

    if (error) {
      console.warn('Could not update quantitative goal fields:', error.message);
    }
  } catch (err) {
    console.warn('Failed to update quantitative goal fields:', err);
  }
}
