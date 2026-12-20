import type { WeeklyReviewDay, WeekStart } from '../../hooks/useKhatwaSettings';
import type { Goal, LifeArea, Task } from '../../types/khatwa';

export interface TopLifeAreaSummary {
  id: string;
  name: string;
  completedCount: number;
}

export interface WeeklyReviewInput {
  tasks: Task[];
  goals: Goal[];
  lifeAreas: LifeArea[];
  weeklyReviewDay: WeeklyReviewDay;
  weekStart?: WeekStart;
  now?: Date;
}

export interface WeeklyReviewSummary {
  completedTasks: number;
  totalTasks: number;
  remainingTasks: number;
  completionRate: number;
  plannedMinutes: number;
  completedMinutes: number;
  hasDurationData: boolean;
  topLifeArea: TopLifeAreaSummary | null;
  activeGoalsAvgProgress: number | null;
  isReviewDay: boolean;
  nextReviewDate: Date;
  weekStart: WeekStart;
  isEmpty: boolean;
}

const REVIEW_DAY_INDEX: Record<WeeklyReviewDay, number> = {
  sunday: 0,
  friday: 5,
};

/**
 * Computes a deterministic weekly review snapshot strictly from existing
 * Task, Goal, LifeArea, and KhatwaSettings fields.
 */
export function calculateWeeklyReview({
  tasks,
  goals,
  lifeAreas,
  weeklyReviewDay,
  weekStart = 'monday',
  now = new Date(),
}: WeeklyReviewInput): WeeklyReviewSummary {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.completed).length;
  const remainingTasks = Math.max(0, totalTasks - completedTasks);
  const completionRate =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  let plannedMinutes = 0;
  let completedMinutes = 0;
  for (const task of tasks) {
    if (
      typeof task.durationMinutes === 'number' &&
      Number.isFinite(task.durationMinutes) &&
      task.durationMinutes > 0
    ) {
      plannedMinutes += task.durationMinutes;
      if (task.completed) {
        completedMinutes += task.durationMinutes;
      }
    }
  }
  const hasDurationData = plannedMinutes > 0;

  const activeWeeklyGoals = goals.filter(
    (goal) => goal.level === 'weekly' && goal.status === 'active'
  );
  const activeGoalsAvgProgress =
    activeWeeklyGoals.length === 0
      ? null
      : Math.round(
          activeWeeklyGoals.reduce((sum, goal) => sum + goal.progress, 0) /
            activeWeeklyGoals.length
        );

  const areaById = new Map(lifeAreas.map((area) => [area.id, area]));
  const goalById = new Map(goals.map((goal) => [goal.id, goal]));

  const completedCountsByArea = new Map<string, number>();
  for (const task of tasks) {
    if (!task.completed) continue;
    const goal = goalById.get(task.goalId);
    const areaId = goal?.lifeAreaId;
    if (!areaId || !areaById.has(areaId)) continue;
    completedCountsByArea.set(
      areaId,
      (completedCountsByArea.get(areaId) ?? 0) + 1
    );
  }

  let topLifeArea: TopLifeAreaSummary | null = null;
  for (const [areaId, count] of completedCountsByArea.entries()) {
    const area = areaById.get(areaId);
    if (!area) continue;
    if (!topLifeArea || count > topLifeArea.completedCount) {
      topLifeArea = { id: area.id, name: area.name, completedCount: count };
    }
  }

  if (!topLifeArea && lifeAreas.length > 0) {
    let bestProgress = -1;
    for (const goal of goals) {
      if (goal.status !== 'active' || !goal.lifeAreaId) continue;
      const area = areaById.get(goal.lifeAreaId);
      if (!area) continue;
      if (goal.progress > bestProgress) {
        bestProgress = goal.progress;
        topLifeArea = { id: area.id, name: area.name, completedCount: 0 };
      }
    }
  }

  const targetDow = REVIEW_DAY_INDEX[weeklyReviewDay];
  const currentDow = now.getDay();
  const isReviewDay = currentDow === targetDow;
  const daysUntilReview = (targetDow - currentDow + 7) % 7;
  const nextReviewDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilReview
  );

  return {
    completedTasks,
    totalTasks,
    remainingTasks,
    completionRate,
    plannedMinutes,
    completedMinutes,
    hasDurationData,
    topLifeArea,
    activeGoalsAvgProgress,
    isReviewDay,
    nextReviewDate,
    weekStart,
    isEmpty: tasks.length === 0 && goals.length === 0,
  };
}
