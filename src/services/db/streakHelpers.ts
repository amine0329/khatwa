import type {
  Goal,
  GoalLevel,
  LifeAreaColor,
  LifeAreaIconName,
  StreakState,
  Task,
  TaskPriority,
  TaskRecurrence,
} from '../../types/khatwa';

export interface GoalRow {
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

export interface TaskRow {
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

export type TaskExtendedMetadata = Pick<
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

export type GoalExtendedMetadata = Pick<
  Goal,
  'lifeAreaId' | 'targetValue' | 'currentValue' | 'unit' | 'targetDate'
>;

export interface ProfileStreakRow {
  current_streak: number | null;
  longest_streak: number | null;
  last_active_date: string | null;
}

export interface LifeAreaRow {
  id: string;
  user_id: string;
  name: string;
  icon: LifeAreaIconName;
  color: LifeAreaColor;
  created_at?: string;
}

export interface ProjectRow {
  id: string;
  user_id: string;
  life_area_id: string;
  goal_id: string;
  title: string;
  description?: string | null;
  status: 'active' | 'completed';
  created_at?: string;
}

export interface GoalLogRow {
  id: string;
  user_id: string;
  goal_id: string;
  value: number;
  note?: string | null;
  logged_at: string;
}

export function mapGoalFromRow(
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

export function mapCoreGoalToRow(userId: string, goal: Goal): GoalRow {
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

export function mapGoalToRow(userId: string, goal: Goal): GoalRow {
  const row = mapCoreGoalToRow(userId, goal);
  if (goal.lifeAreaId !== undefined) row.life_area_id = goal.lifeAreaId;
  if (goal.targetValue !== undefined) row.target_value = goal.targetValue;
  if (goal.currentValue !== undefined) row.current_value = goal.currentValue;
  if (goal.unit !== undefined) row.unit = goal.unit;
  if (goal.targetDate !== undefined) row.target_date = goal.targetDate;
  return row;
}

export function mapTaskFromRow(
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

export function mapCoreTaskToRow(userId: string, task: Task): TaskRow {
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

export function mapTaskToRow(userId: string, task: Task): TaskRow {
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

export function createStarterFourHorizonThread(): Goal[] {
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
