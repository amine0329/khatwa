import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../supabase';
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
  type GoalLogRow,
  type GoalRow,
  type LifeAreaRow,
  type ProfileStreakRow,
  type ProjectRow,
  type TaskRow,
  computeNextStreak,
  createStarterFourHorizonThread,
  mapCoreGoalToRow,
  mapCoreTaskToRow,
  mapGoalFromRow,
  mapGoalToRow,
  mapTaskFromRow,
  mapTaskToRow,
  normalizeActiveStreak,
} from './streakHelpers';
import {
  cacheGoalMetadata,
  cacheTaskMetadata,
  getLocalOnboardingCompleted,
  loadCachedGoalMetaMap,
  loadCachedTaskMetaMap,
  loadGuestStreak,
  loadLocalGoalLogs,
  loadLocalLifeAreas,
  loadLocalProjects,
  removeCachedTaskMetadata,
  saveGuestRoadmap,
  saveGuestStreak,
  saveLocalGoalLogs,
  saveLocalLifeAreas,
  saveLocalProjects,
  setGlobalOnboardingSeen,
  setLocalOnboardingCompleted,
} from './guestDb';

function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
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
