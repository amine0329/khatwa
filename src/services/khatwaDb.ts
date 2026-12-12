import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Goal, GoalLevel, Task } from '../types/khatwa';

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
  created_at?: string;
}

interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  goal_id: string;
  tag: string;
  completed: boolean;
  is_focus: boolean;
  day_key: Task['dayKey'];
  created_at?: string;
}

function mapGoalFromRow(row: GoalRow): Goal {
  return {
    id: row.id,
    title: row.title,
    shortLabel: row.short_label,
    level: row.level,
    parentId: row.parent_id,
    progress: row.progress ?? 0,
    timeframe: row.timeframe,
    status: row.status,
  };
}

function mapGoalToRow(userId: string, goal: Goal): GoalRow {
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

function mapTaskFromRow(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    goalId: row.goal_id,
    tag: row.tag,
    completed: row.completed,
    isFocus: row.is_focus,
    dayKey: row.day_key,
  };
}

function mapTaskToRow(userId: string, task: Task): TaskRow {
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

export async function fetchOrSeedUserData(
  userId: string
): Promise<{ goals: Goal[]; tasks: Task[]; seeded: boolean }> {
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

  const existingGoals = (goalsRes.data as GoalRow[]).map(mapGoalFromRow);
  const existingTasks = (tasksRes.data as TaskRow[]).map(mapTaskFromRow);

  if (existingGoals.length === 0) {
    const starterGoals = createStarterFourHorizonThread();
    const { error: seedError } = await client
      .from('goals')
      .insert(starterGoals.map((goal) => mapGoalToRow(userId, goal)));

    if (seedError) throw seedError;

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
  const { error } = await client.from('goals').insert(mapGoalToRow(userId, goal));
  if (error) throw error;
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
  const { error } = await client.from('tasks').insert(mapTaskToRow(userId, task));
  if (error) throw error;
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
  const { error } = await client
    .from('tasks')
    .delete()
    .eq('user_id', userId)
    .eq('id', taskId);

  if (error) throw error;
}
