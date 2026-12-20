import { useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Download, X } from 'lucide-react';
import { Sidebar } from './components/layout/Sidebar';
import { AmbientBackground } from './components/layout/AmbientBackground';
import { FocusTimerBar } from './components/ui/FocusTimerBar';
import { UndoToast } from './components/ui/UndoToast';
import { QuickAddModal } from './components/ui/QuickAddModal';
import { useFocusTimer } from './hooks/useFocusTimer';
import { useKhatwaSettings } from './hooks/useKhatwaSettings';
import { useI18n } from './i18n/useI18n';
import { OnboardingWizard } from './components/OnboardingWizard';
import { TodayPage } from './pages/Today/TodayPage';
import { LifeAreasPage } from './pages/LifeAreas/LifeAreasPage';
import { RoadmapPage } from './pages/Roadmap/RoadmapPage';
import { PlanPage } from './pages/Plan/PlanPage';
import { InsightsPage } from './pages/Insights/InsightsPage';
import { AIPage } from './pages/AI/AIPage';
import { AccountPage } from './pages/Account/AccountPage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { AuthPage } from './pages/Auth/AuthPage';
import { recalculateGoalsProgress } from './features/planning/progressCascade';
import {
  applyJustInTimeLock,
  isGoalPeriodInFuture,
  unlockGoalEarly,
} from './features/planning/justInTimeEngine';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useTheme } from './hooks/useTheme';
import { INITIAL_GOALS, INITIAL_TASKS } from './utils/mockData';
import { supabase } from './services/supabase';
import {
  computeNextStreak,
  deleteGoalsAndTasks,
  deleteProjectById,
  deleteTaskById,
  fetchGoalLogs,
  fetchOnboardingCompleted,
  fetchOrSeedLifeAreasAndProjects,
  fetchUserGoalsAndTasks,
  fetchUserStreak,
  getLocalOnboardingCompleted,
  insertGoal,
  insertGoalLog,
  insertLifeArea,
  insertProject,
  insertTask,
  loadGuestRoadmap,
  loadGuestStreak,
  loadLocalGoalLogs,
  loadLocalLifeAreas,
  loadLocalProjects,
  markOnboardingCompleted,
  recordDailyStreak,
  replaceRoadmapGoals,
  restoreStreak,
  saveGuestRoadmap,
  saveGuestStreak,
  saveLocalLifeAreas,
  saveOnboardingPlan,
  seedStarterGoalsForUser,
  updateGoalQuantitative,
  updateGoalStatus,
  updateProjectStatus,
  updateTaskDayKey,
  updateTasksCompleted,
  updateTasksDayKey,
} from './services/khatwaDb';
import type { RoadmapHorizonDraft } from './services/khatwaAiService';
import type {
  Goal,
  GoalLevel,
  GoalLog,
  LifeArea,
  LifeAreaColor,
  LifeAreaIconName,
  NewTaskInput,
  Project,
  StreakState,
  TabId,
  Task,
} from './types/khatwa';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const { settings } = useKhatwaSettings();
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(supabase));
  const [isGuest, setIsGuest] = useState(false);
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [tasks, setTasks] = useState<Task[]>(
    () => loadGuestRoadmap()?.tasks ?? INITIAL_TASKS
  );
  const [goals, setGoals] = useState<Goal[]>(
    () => loadGuestRoadmap()?.goals ?? INITIAL_GOALS
  );
  const [lifeAreas, setLifeAreas] = useState<LifeArea[]>(() =>
    loadLocalLifeAreas(null)
  );
  const [projects, setProjects] = useState<Project[]>(() =>
    loadLocalProjects(null)
  );
  const [goalLogs, setGoalLogs] = useState<GoalLog[]>(() =>
    loadLocalGoalLogs(null)
  );
  const [streak, setStreak] = useState<StreakState>(() => loadGuestStreak());
  const [justInTimeLockEnabled, setJustInTimeLockEnabled] = useState(true);
  const [smartRolloverEnabled, setSmartRolloverEnabled] = useState(true);
  const [unlockedGoalIds, setUnlockedGoalIds] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [undoToast, setUndoToast] = useState<{
    id: number;
    message: string;
    onUndo: () => void;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const pendingDeleteTimersRef = useRef<Map<string, number>>(new Map());
  const toastIdRef = useRef(0);

  const {
    canInstall,
    isInstalled,
    bannerDismissed,
    dismissBanner,
    promptInstall,
  } = usePwaInstall();

  const calculatedGoals = useMemo(() => {
    const lockedAdjustedGoals = applyJustInTimeLock(
      goals,
      justInTimeLockEnabled,
      unlockedGoalIds
    );
    return recalculateGoalsProgress(lockedAdjustedGoals, tasks);
  }, [goals, tasks, justInTimeLockEnabled, unlockedGoalIds]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3200);
  };

  const dismissUndoToast = () => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoToast(null);
  };

  const showUndoToast = (message: string, onUndo: () => void) => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    toastIdRef.current += 1;
    setUndoToast({ id: toastIdRef.current, message, onUndo });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
      undoTimerRef.current = null;
    }, 5000);
  };

  const focusTimer = useFocusTimer((finished) => {
    showToast(t('toast.focusDone', { title: finished.title }));
  });

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        if (!data.session) {
          setShowOnboarding(false);
        }
        setAuthLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setShowOnboarding(false);
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        setIsGuest(false);
      } else {
        setShowOnboarding(false);
      }
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;
  const isSyncing = Boolean(userId && !isGuest && syncedUserId !== userId);

  useEffect(() => {
    if (isGuest || !userId) {
      return;
    }

    let cancelled = false;

    Promise.all([
      fetchUserGoalsAndTasks(userId),
      fetchOnboardingCompleted(userId),
      fetchUserStreak(userId),
      fetchOrSeedLifeAreasAndProjects(userId),
      fetchGoalLogs(userId),
    ])
      .then(
        ([
          { goals: loadedGoals, tasks: loadedTasks },
          onboardingDone,
          loadedStreak,
          { lifeAreas: loadedAreas, projects: loadedProjects },
          loadedGoalLogs,
        ]) => {
          if (cancelled) return;

          const completedLocally = getLocalOnboardingCompleted(userId);
          const isOnboardingComplete = completedLocally || onboardingDone;

          setStreak(loadedStreak);
          setGoals(loadedGoals);
          setTasks(loadedTasks);
          setLifeAreas(loadedAreas);
          setProjects(loadedProjects);
          setGoalLogs(loadedGoalLogs);
          setShowOnboarding(!isOnboardingComplete);
        }
      )
      .catch((err) => {
        if (cancelled) return;
        console.error('Supabase sync error:', err);
        showToast(
          err instanceof Error
            ? `Sync error: ${err.message}`
            : 'Could not sync data from Supabase.'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setSyncedUserId(userId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId, isGuest]);

  const handlePreviewAsGuest = () => {
    const savedGuest = loadGuestRoadmap();
    setIsGuest(true);
    setGoals(savedGuest?.goals ?? INITIAL_GOALS);
    setTasks(savedGuest?.tasks ?? INITIAL_TASKS);
    setLifeAreas(loadLocalLifeAreas(null));
    setProjects(loadLocalProjects(null));
    setGoalLogs(loadLocalGoalLogs(null));
    setStreak(loadGuestStreak());
    setUnlockedGoalIds(new Set());
    setShowOnboarding(false);
    setActiveTab('today');
  };

  const handleSignOut = async () => {
    if (session && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        showToast(`Sign out failed: ${error.message}`);
        return;
      }
    }
    setSession(null);
    setIsGuest(false);
    setSyncedUserId(null);
    setUnlockedGoalIds(new Set());
    setShowOnboarding(false);
    setGoals([]);
    setTasks([]);
    setActiveTab('today');
  };

  const triggerStreakUpdate = () => {
    const optimistic = computeNextStreak(streak);
    setStreak(optimistic);

    recordDailyStreak(isGuest ? null : userId, streak)
      .then((persisted) => {
        setStreak(persisted);
      })
      .catch((err) => {
        console.warn('Streak sync warning:', err);
      });
  };

  const handleSkipOnboarding = async () => {
    const activeUserId = session?.user?.id ?? null;
    await markOnboardingCompleted(activeUserId);

    if (activeUserId && !isGuest && goals.length === 0) {
      try {
        const starterGoals = await seedStarterGoalsForUser(activeUserId);
        setGoals(starterGoals);
      } catch (err) {
        console.error('Failed to seed starter goals after skip:', err);
      }
    } else if (!activeUserId) {
      const savedGuest = loadGuestRoadmap();
      setIsGuest(true);
      setGoals(savedGuest?.goals ?? INITIAL_GOALS);
      setTasks(savedGuest?.tasks ?? INITIAL_TASKS);
    }

    setShowOnboarding(false);
    setActiveTab('today');
    showToast('Onboarding skipped — you can launch Goal Setup anytime in Account.');
  };

  const handleCompleteOnboarding = async (
    newGoals: Goal[],
    newTasks: Task[]
  ) => {
    const activeUserId = session?.user?.id ?? null;

    try {
      if (activeUserId && !isGuest && goals.length > 0) {
        await deleteGoalsAndTasks(
          activeUserId,
          goals.map((g) => g.id)
        );
      }

      if (!activeUserId || isGuest) {
        saveGuestRoadmap(newGoals, newTasks);
        setIsGuest(true);
      }

      await saveOnboardingPlan(isGuest ? null : activeUserId, newGoals, newTasks);

      setGoals(newGoals);
      setTasks(newTasks);
      setUnlockedGoalIds(new Set());
      setShowOnboarding(false);
      setActiveTab('today');
      showToast('Your personalized Khatwa roadmap is ready!');
    } catch (err) {
      console.error('Failed to save onboarding plan:', err);
      showToast('Could not save onboarding to Supabase. Applied locally.');
      if (!activeUserId || isGuest) {
        saveGuestRoadmap(newGoals, newTasks);
        setIsGuest(true);
      }
      setGoals(newGoals);
      setTasks(newTasks);
      await markOnboardingCompleted(activeUserId);
      setShowOnboarding(false);
      setActiveTab('today');
    }
  };

  const handleToggleTask = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextCompleted = !target.completed;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, completed: nextCompleted } : task
      )
    );

    if (nextCompleted) {
      triggerStreakUpdate();
    }

    if (userId && !isGuest) {
      updateTasksCompleted(userId, [taskId], nextCompleted).catch((err) => {
        console.error('Failed to update task:', err);
        showToast('Failed to sync task update.');
      });
    }
  };

  const handleCompleteDay = (taskIds: string[]) => {
    if (taskIds.length === 0) return;
    const idSet = new Set(taskIds);
    const previousStreak = streak;

    setTasks((prev) =>
      prev.map((task) =>
        idSet.has(task.id) ? { ...task, completed: true } : task
      )
    );

    triggerStreakUpdate();

    if (userId && !isGuest) {
      updateTasksCompleted(userId, taskIds, true).catch((err) => {
        console.error('Failed to complete day tasks:', err);
        showToast('Failed to sync completed tasks.');
      });
    }

    showUndoToast(
      t('toast.dayCompleted', { count: taskIds.length }),
      () => {
        setTasks((prev) =>
          prev.map((task) =>
            idSet.has(task.id) ? { ...task, completed: false } : task
          )
        );
        setStreak(previousStreak);
        void restoreStreak(isGuest ? null : userId, previousStreak);
        if (userId && !isGuest) {
          updateTasksCompleted(userId, taskIds, false).catch((err) => {
            console.error('Failed to undo completed tasks:', err);
            showToast(t('toast.undoSyncFailed'));
          });
        }
        showToast(t('toast.dayUndone'));
      }
    );
  };

  const handleRolloverTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, dayKey: 'wed' } : task
      )
    );
    showToast('Task moved to tomorrow (Wed, Dec 9).');

    if (userId && !isGuest) {
      updateTaskDayKey(userId, taskId, 'wed').catch((err) => {
        console.error('Failed to rollover task:', err);
        showToast('Failed to sync task rollover.');
      });
    }
  };

  const handleRolloverRemaining = (taskIds: string[]) => {
    if (taskIds.length === 0) return;
    const idSet = new Set(taskIds);

    setTasks((prev) =>
      prev.map((task) =>
        idSet.has(task.id) ? { ...task, dayKey: 'wed' } : task
      )
    );
    showToast(
      `Moved ${taskIds.length} remaining ${taskIds.length === 1 ? 'task' : 'tasks'} to tomorrow (Wed, Dec 9).`
    );

    if (userId && !isGuest) {
      updateTasksDayKey(userId, taskIds, 'wed').catch((err) => {
        console.error('Failed to rollover remaining tasks:', err);
        showToast('Failed to sync task rollover.');
      });
    }
  };

  const handleDeleteTask = (taskId: string) => {
    const targetIndex = tasks.findIndex((task) => task.id === taskId);
    const targetTask = targetIndex >= 0 ? tasks[targetIndex] : undefined;
    if (!targetTask) return;

    setTasks((prev) => prev.filter((task) => task.id !== taskId));

    const existingTimer = pendingDeleteTimersRef.current.get(taskId);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
    }

    const deleteTimer = window.setTimeout(() => {
      pendingDeleteTimersRef.current.delete(taskId);
      if (userId && !isGuest) {
        deleteTaskById(userId, taskId).catch((err) => {
          console.error('Failed to delete task:', err);
          showToast('Failed to sync task deletion.');
        });
      }
    }, 5000);
    pendingDeleteTimersRef.current.set(taskId, deleteTimer);

    showUndoToast(`Deleted "${targetTask.title}".`, () => {
      const pending = pendingDeleteTimersRef.current.get(taskId);
      if (pending !== undefined) {
        window.clearTimeout(pending);
        pendingDeleteTimersRef.current.delete(taskId);
      }
      setTasks((prev) => {
        if (prev.some((t) => t.id === targetTask.id)) return prev;
        const next = [...prev];
        const insertAt = Math.min(targetIndex, next.length);
        next.splice(insertAt, 0, targetTask);
        return next;
      });
    });
  };

  const handleAddTask = (input: NewTaskInput) => {
    const linkedProject = input.projectId
      ? projects.find((p) => p.id === input.projectId)
      : undefined;
    const effectiveGoalId = input.goalId || linkedProject?.goalId || '';
    const linkedGoal = goals.find((g) => g.id === effectiveGoalId);
    const primaryLabel =
      linkedGoal?.shortLabel ??
      linkedProject?.title ??
      (input.tags && input.tags.length > 0 ? input.tags[0] : 'General');

    const newTask: Task = {
      id: crypto.randomUUID(),
      title: input.title,
      goalId: effectiveGoalId,
      projectId: input.projectId,
      tag: linkedGoal ? `${primaryLabel} - Focus` : primaryLabel,
      completed: false,
      isFocus: input.isFocus,
      dayKey: input.dayKey,
      description: input.description,
      scheduledDate: input.scheduledDate,
      scheduledTime: input.scheduledTime,
      durationMinutes: input.durationMinutes,
      deadline: input.deadline,
      priority: input.priority,
      tags: input.tags,
      reminder: input.reminder,
      recurrence: input.recurrence,
    };

    setTasks((prev) => {
      const next = [newTask, ...prev];
      if (!userId || isGuest) {
        saveGuestRoadmap(goals, next);
      }
      return next;
    });
    showToast('New task added to your thread.');

    if (userId && !isGuest) {
      insertTask(userId, newTask).catch((err) => {
        console.error('Failed to add task:', err);
        showToast('Failed to save new task to Supabase.');
      });
    }
  };

  const handleAddGoal = (input: {
    title: string;
    shortLabel: string;
    level: GoalLevel;
    parentId: string | null;
    timeframe: string;
    lifeAreaId?: string;
    targetValue?: number;
    currentValue?: number;
    unit?: string;
    targetDate?: string;
  }) => {
    const shouldLock =
      justInTimeLockEnabled &&
      isGoalPeriodInFuture({
        level: input.level,
        title: input.title,
        shortLabel: input.shortLabel,
        timeframe: input.timeframe,
      });

    const newGoal: Goal = {
      id: crypto.randomUUID(),
      title: input.title,
      shortLabel: input.shortLabel,
      level: input.level,
      parentId: input.parentId,
      progress: 0,
      timeframe: input.timeframe,
      status: shouldLock ? 'locked' : 'active',
      lifeAreaId: input.lifeAreaId,
      targetValue: input.targetValue,
      currentValue: input.currentValue,
      unit: input.unit,
      targetDate: input.targetDate,
    };
    setGoals((prev) => {
      const next = [...prev, newGoal];
      if (!userId || isGuest) {
        saveGuestRoadmap(next, tasks);
      }
      return next;
    });

    if (
      typeof newGoal.targetValue === 'number' &&
      newGoal.targetValue > 0 &&
      (newGoal.currentValue ?? 0) > 0
    ) {
      const initialLog: GoalLog = {
        id: crypto.randomUUID(),
        goalId: newGoal.id,
        value: newGoal.currentValue ?? 0,
        note: 'Initial baseline',
        loggedAt: new Date().toISOString(),
      };
      setGoalLogs((prev) => [...prev, initialLog]);
      void insertGoalLog(isGuest ? null : userId, initialLog);
    }

    showToast(
      shouldLock
        ? 'Future goal added and locked until its period starts.'
        : 'New goal added to your roadmap.'
    );

    if (userId && !isGuest) {
      insertGoal(userId, newGoal).catch((err) => {
        console.error('Failed to add goal:', err);
        showToast('Failed to save new goal to Supabase.');
      });
    }
  };

  const handleLogGoalMetric = (input: {
    goalId: string;
    nextTotalValue: number;
    deltaOrValue: number;
    note?: string;
  }) => {
    setGoals((prev) => {
      const next = prev.map((g) =>
        g.id === input.goalId ? { ...g, currentValue: input.nextTotalValue } : g
      );
      if (!userId || isGuest) {
        saveGuestRoadmap(next, tasks);
      }
      return next;
    });

    const newLog: GoalLog = {
      id: crypto.randomUUID(),
      goalId: input.goalId,
      value: input.nextTotalValue,
      note: input.note,
      loggedAt: new Date().toISOString(),
    };
    setGoalLogs((prev) => [...prev, newLog]);
    showToast('Progress metric logged.');

    void updateGoalQuantitative(isGuest ? null : userId, input.goalId, {
      currentValue: input.nextTotalValue,
    });
    void insertGoalLog(isGuest ? null : userId, newLog);
  };

  const handleAddLifeArea = (input: {
    name: string;
    icon: LifeAreaIconName;
    color: LifeAreaColor;
  }) => {
    const newArea: LifeArea = {
      id: crypto.randomUUID(),
      name: input.name,
      icon: input.icon,
      color: input.color,
      createdAt: new Date().toISOString(),
    };
    setLifeAreas((prev) => [...prev, newArea]);
    showToast(`Life Area "${input.name}" created.`);

    void insertLifeArea(isGuest ? null : userId, newArea);
  };

  const handleAddProject = (input: {
    lifeAreaId: string;
    goalId: string;
    title: string;
    description?: string;
  }) => {
    const newProject: Project = {
      id: crypto.randomUUID(),
      lifeAreaId: input.lifeAreaId,
      goalId: input.goalId,
      title: input.title,
      description: input.description,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    setProjects((prev) => [...prev, newProject]);
    showToast(`Project "${input.title}" created.`);

    void insertProject(isGuest ? null : userId, newProject);
  };

  const handleToggleProjectStatus = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    const nextStatus: Project['status'] =
      target.status === 'active' ? 'completed' : 'active';

    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, status: nextStatus } : p))
    );
    void updateProjectStatus(isGuest ? null : userId, projectId, nextStatus);
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setTasks((prev) =>
      prev.map((t) => (t.projectId === projectId ? { ...t, projectId: undefined } : t))
    );
    showToast('Project deleted.');
    void deleteProjectById(isGuest ? null : userId, projectId);
  };

  const handleUnlockGoal = (goalId: string) => {
    const { goals: nextGoals, unlockedGoal } = unlockGoalEarly(goals, goalId);
    if (!unlockedGoal) return;

    setGoals(nextGoals);
    setUnlockedGoalIds((prev) => {
      const next = new Set(prev);
      next.add(goalId);
      return next;
    });
    showToast(`${unlockedGoal.title} unlocked early!`);

    if (userId && !isGuest) {
      updateGoalStatus(
        userId,
        goalId,
        'active',
        unlockedGoal.timeframe
      ).catch((err) => {
        console.error('Failed to unlock goal in Supabase:', err);
        showToast('Failed to sync unlocked goal status.');
      });
    }
  };

  const handleDeleteGoal = (goalId: string) => {
    const target = goals.find((g) => g.id === goalId);
    if (!target || target.parentId === null) return;

    const toDelete = new Set<string>([goalId]);
    let added = true;
    while (added) {
      added = false;
      for (const goal of goals) {
        if (goal.parentId && toDelete.has(goal.parentId) && !toDelete.has(goal.id)) {
          toDelete.add(goal.id);
          added = true;
        }
      }
    }

    setGoals((prev) => prev.filter((goal) => !toDelete.has(goal.id)));
    setTasks((prev) => prev.filter((task) => !toDelete.has(task.goalId)));
    showToast('Goal deleted from roadmap.');

    if (userId && !isGuest) {
      deleteGoalsAndTasks(userId, Array.from(toDelete)).catch((err) => {
        console.error('Failed to delete goal:', err);
        showToast('Failed to delete goal from Supabase.');
      });
    }
  };

  const handleAcceptRoadmap = (horizons: RoadmapHorizonDraft[]) => {
    const orderedLevels: GoalLevel[] = ['vision', 'annual', 'monthly', 'weekly'];
    const byLevel = new Map(horizons.map((h) => [h.level, h]));
    const newGoals: Goal[] = [];
    let parentId: string | null = null;

    for (const level of orderedLevels) {
      const draftItem = byLevel.get(level);
      if (!draftItem) continue;
      const id = crypto.randomUUID();
      newGoals.push({
        id,
        title: draftItem.title,
        shortLabel: draftItem.shortLabel,
        level,
        parentId,
        progress: 0,
        timeframe: draftItem.timeframe,
        status: 'active',
      });
      parentId = id;
    }

    if (newGoals.length === 0) return;

    const weeklyGoal =
      newGoals.find((g) => g.level === 'weekly') ?? newGoals[newGoals.length - 1];
    const oldGoalIds = goals.map((g) => g.id);

    setGoals(newGoals);
    setTasks((prev) =>
      prev.map((task) => ({ ...task, goalId: weeklyGoal.id }))
    );
    setUnlockedGoalIds(new Set());
    setActiveTab('roadmap');
    showToast('AI 4-Horizon Roadmap accepted and synced to your Roadmap!');

    if (userId && !isGuest) {
      replaceRoadmapGoals(userId, newGoals, oldGoalIds, weeklyGoal.id).catch(
        (err) => {
          console.error('Failed to save accepted roadmap:', err);
          showToast('Failed to save AI roadmap to Supabase.');
        }
      );
    }
  };

  const handleAutoSplit = () => {
    const activeWeek = calculatedGoals.find(
      (g) => g.level === 'weekly' && g.status === 'active'
    );
    const suggested: Task = {
      id: crypto.randomUUID(),
      title: 'Test interactive prototype with 2 users',
      goalId: activeWeek?.id ?? 'w-2',
      tag: `${activeWeek?.shortLabel ?? 'W2'} - AI Split`,
      completed: false,
      isFocus: true,
      dayKey: 'thu',
    };
    setTasks((prev) => [...prev, suggested]);
    showToast('AI Auto-Split added a step to Thu (Dec 10).');

    if (userId && !isGuest) {
      insertTask(userId, suggested).catch((err) => {
        console.error('Failed to save auto-split task:', err);
        showToast('Failed to save AI step to Supabase.');
      });
    }
  };

  const handleImportBackup = (backup: {
    goals: Goal[];
    tasks: Task[];
    lifeAreas?: LifeArea[];
    preferences?: {
      justInTimeLockEnabled?: boolean;
      smartRolloverEnabled?: boolean;
    };
  }) => {
    const mergeById = <T extends { id: string }>(existing: T[], incoming: T[]): T[] => {
      const map = new Map(existing.map((item) => [item.id, item]));
      for (const item of incoming) {
        map.set(item.id, item);
      }
      return Array.from(map.values());
    };

    const existingGoalIds = new Set(goals.map((g) => g.id));
    const existingTaskIds = new Set(tasks.map((t) => t.id));
    const existingAreaIds = new Set(lifeAreas.map((a) => a.id));

    const nextGoals = mergeById(goals, backup.goals);
    const nextTasks = mergeById(tasks, backup.tasks);
    const nextAreas = backup.lifeAreas
      ? mergeById(lifeAreas, backup.lifeAreas)
      : lifeAreas;

    setGoals(nextGoals);
    setTasks(nextTasks);
    if (backup.lifeAreas) {
      setLifeAreas(nextAreas);
    }

    if (typeof backup.preferences?.justInTimeLockEnabled === 'boolean') {
      setJustInTimeLockEnabled(backup.preferences.justInTimeLockEnabled);
    }
    if (typeof backup.preferences?.smartRolloverEnabled === 'boolean') {
      setSmartRolloverEnabled(backup.preferences.smartRolloverEnabled);
    }

    if (!userId || isGuest) {
      saveGuestRoadmap(nextGoals, nextTasks);
      if (backup.lifeAreas) {
        saveLocalLifeAreas(nextAreas, null);
      }
    } else {
      const newGoals = backup.goals.filter((g) => !existingGoalIds.has(g.id));
      const newTasks = backup.tasks.filter((t) => !existingTaskIds.has(t.id));
      const newAreas = (backup.lifeAreas ?? []).filter(
        (a) => !existingAreaIds.has(a.id)
      );
      Promise.all([
        ...newAreas.map((a) => insertLifeArea(userId, a)),
        ...newGoals.map((g) => insertGoal(userId, g)),
        ...newTasks.map((t) => insertTask(userId, t)),
      ]).catch((err) => {
        console.error('Failed to sync imported backup:', err);
        showToast('Imported locally; some items could not sync to Supabase.');
      });
    }

    showToast(
      `Imported ${backup.goals.length} goals and ${backup.tasks.length} tasks.`
    );
  };

  const handleResetGuestData = () => {
    if (!isGuest && userId) return;
    const emptyStreak: StreakState = { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
    setGoals(INITIAL_GOALS);
    setTasks(INITIAL_TASKS);
    const defaultAreas = loadLocalLifeAreas(null);
    setLifeAreas(defaultAreas);
    setStreak(emptyStreak);
    saveGuestRoadmap(INITIAL_GOALS, INITIAL_TASKS);
    saveGuestStreak(emptyStreak);
    showToast(t('toast.guestReset'));
  };

  const handleInstallPwa = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      showToast('Khatwa installed on your device!');
    } else if (outcome === 'unavailable') {
      showToast(
        'Open your browser menu and select "Install app" or "Add to Home Screen".'
      );
    }
  };

  if (authLoading || (Boolean(userId) && !isGuest && isSyncing)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50/70 text-slate-600">
        <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-4 text-sm font-medium shadow-2xs">
          Loading Khatwa...
        </div>
      </div>
    );
  }

  if (!session && !isGuest) {
    return <AuthPage onPreviewAsGuest={handlePreviewAsGuest} />;
  }

  const metadataName = session?.user?.user_metadata?.full_name as string | undefined;
  const emailName = session?.user?.email?.split('@')[0];
  const displayName = isGuest
    ? t('sidebar.guest')
    : metadataName?.trim() || emailName || 'Amine';
  const displaySubtitle = isSyncing
    ? t('sidebar.syncing')
    : t('streak.label', { count: streak.currentStreak });

  if (showOnboarding) {
    return (
      <OnboardingWizard
        userName={displayName}
        onSkip={handleSkipOnboarding}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  return (
    <div className="relative min-h-screen md:h-screen md:overflow-hidden text-slate-900">
      <AmbientBackground />
      <div className="relative z-10 flex min-h-screen md:h-full">
        <Sidebar
          activeTab={activeTab}
          userName={displayName}
          userSubtitle={displaySubtitle}
          theme={theme}
          onToggleTheme={toggleTheme}
          onSelectTab={setActiveTab}
          onOpenQuickAdd={() => setIsQuickAddOpen(true)}
          onSignOut={handleSignOut}
        />

        <main className="flex-1 min-w-0 md:h-full overflow-y-auto p-5 pb-24 md:p-8">
          <div className="mx-auto max-w-3xl">
          {canInstall && !bannerDismissed && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <Download className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>
                  <strong>Install Khatwa:</strong> Add Khatwa to your home screen for fast daily access.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleInstallPwa()}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
                >
                  Install
                </button>
                <button
                  type="button"
                  onClick={dismissBanner}
                  aria-label="Dismiss install banner"
                  className="rounded-lg p-1 text-indigo-500 hover:bg-indigo-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {toast && (
            <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 shadow-2xs">
              {toast}
            </div>
          )}

          {activeTab === 'today' && (
            <TodayPage
              tasks={tasks}
              goals={calculatedGoals}
              projects={projects}
              lifeAreas={lifeAreas}
              streak={streak}
              smartRolloverEnabled={smartRolloverEnabled}
              onToggleTask={handleToggleTask}
              onCompleteDay={handleCompleteDay}
              onRolloverTask={handleRolloverTask}
              onRolloverRemaining={handleRolloverRemaining}
              onDeleteTask={handleDeleteTask}
              onAddTask={handleAddTask}
              onOpenQuickAdd={() => setIsQuickAddOpen(true)}
              onNavigateToRoadmap={() => setActiveTab('roadmap')}
              onStartFocus={(task) =>
                focusTimer.start(
                  task.id,
                  task.title,
                  task.durationMinutes ?? settings.defaultFocusMinutes
                )
              }
              focusTaskId={focusTimer.session?.taskId ?? null}
            />
          )}
          {activeTab === 'lifeAreas' && (
            <LifeAreasPage
              lifeAreas={lifeAreas}
              goals={calculatedGoals}
              projects={projects}
              tasks={tasks}
              onAddLifeArea={handleAddLifeArea}
              onAddGoal={handleAddGoal}
              onAddProject={handleAddProject}
              onToggleProjectStatus={handleToggleProjectStatus}
              onDeleteProject={handleDeleteProject}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
            />
          )}
          {activeTab === 'roadmap' && (
            <RoadmapPage
              goals={calculatedGoals}
              onAddGoal={handleAddGoal}
              onDeleteGoal={handleDeleteGoal}
              onUnlockGoal={handleUnlockGoal}
            />
          )}
          {activeTab === 'plan' && (
            <PlanPage
              goals={calculatedGoals}
              tasks={tasks}
              onOpenQuickAdd={() => setIsQuickAddOpen(true)}
              onAutoSplit={handleAutoSplit}
            />
          )}
          {activeTab === 'insights' && (
            <InsightsPage
              goals={calculatedGoals}
              goalLogs={goalLogs}
              tasks={tasks}
              lifeAreas={lifeAreas}
              streak={streak}
              onLogGoalMetric={handleLogGoalMetric}
              onAddMetricGoal={handleAddGoal}
              onOpenQuickAdd={() => setIsQuickAddOpen(true)}
            />
          )}
          {activeTab === 'ai' && (
            <AIPage
              goals={calculatedGoals}
              tasks={tasks}
              onAcceptRoadmap={handleAcceptRoadmap}
              onApplyWeeklyAdjustments={handleRolloverRemaining}
              onNotify={showToast}
            />
          )}
          {activeTab === 'account' && (
            <AccountPage
              userName={displayName}
              userEmail={session?.user?.email}
              isGuest={isGuest || !userId}
              goals={calculatedGoals}
              tasks={tasks}
              streak={streak}
              onOpenSettings={() => setActiveTab('settings')}
              onSignOut={handleSignOut}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsPage
              isGuest={isGuest || !userId}
              goals={calculatedGoals}
              tasks={tasks}
              lifeAreas={lifeAreas}
              justInTimeLockEnabled={justInTimeLockEnabled}
              smartRolloverEnabled={smartRolloverEnabled}
              canInstallPwa={canInstall}
              isPwaInstalled={isInstalled}
              onToggleJustInTimeLock={() => {
                setJustInTimeLockEnabled((prev) => {
                  const next = !prev;
                  showToast(next ? t('toast.lockOn') : t('toast.lockOff'));
                  return next;
                });
              }}
              onToggleSmartRollover={() => {
                setSmartRolloverEnabled((prev) => {
                  const next = !prev;
                  showToast(next ? t('toast.rolloverOn') : t('toast.rolloverOff'));
                  return next;
                });
              }}
              onInstallPwa={() => void handleInstallPwa()}
              onLaunchOnboarding={() => setShowOnboarding(true)}
              onImportBackup={handleImportBackup}
              onResetGuestData={handleResetGuestData}
            />
          )}
        </div>
      </main>

      <QuickAddModal
        isOpen={isQuickAddOpen}
        goals={calculatedGoals.filter((g) => g.status === 'active')}
        projects={projects}
        lifeAreas={lifeAreas}
        onClose={() => setIsQuickAddOpen(false)}
        onAddTask={handleAddTask}
      />

      {focusTimer.session && (
        <FocusTimerBar
          session={focusTimer.session}
          remainingSec={focusTimer.remainingSec}
          onPause={focusTimer.pause}
          onResume={focusTimer.resume}
          onAddFive={focusTimer.addFiveMinutes}
          onStop={focusTimer.stop}
          onMarkDone={() => {
            const s = focusTimer.session;
            if (!s) return;
            const target = tasks.find((tk) => tk.id === s.taskId);
            if (target && !target.completed) {
              handleToggleTask(target.id);
            }
            focusTimer.stop();
          }}
        />
      )}

      {undoToast && (
        <UndoToast
          toastId={undoToast.id}
          message={undoToast.message}
          durationMs={5000}
          onUndo={() => {
            undoToast.onUndo();
            dismissUndoToast();
          }}
          onDismiss={dismissUndoToast}
        />
      )}
      </div>
    </div>
  );
}

export default App;
