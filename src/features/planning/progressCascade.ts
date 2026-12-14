import type { Goal, GoalLevel, Task } from '../../types/khatwa';

const BOTTOM_UP_LEVELS: GoalLevel[] = ['weekly', 'monthly', 'annual', 'vision'];

/**
 * Recalculates progress for every goal bottom-up (weekly -> monthly -> annual -> vision).
 * Leaf goals compute progress from their completed tasks; parent goals average
 * the progress of their direct child goals.
 */
export function recalculateGoalsProgress(goals: Goal[], tasks: Task[]): Goal[] {
  const goalMap = new Map<string, Goal>();
  for (const goal of goals) {
    goalMap.set(goal.id, { ...goal });
  }

  const childrenByParent = new Map<string, string[]>();
  for (const goal of goals) {
    if (goal.parentId) {
      const list = childrenByParent.get(goal.parentId) ?? [];
      list.push(goal.id);
      childrenByParent.set(goal.parentId, list);
    }
  }

  const tasksByGoal = new Map<string, Task[]>();
  for (const task of tasks) {
    const list = tasksByGoal.get(task.goalId) ?? [];
    list.push(task);
    tasksByGoal.set(task.goalId, list);
  }

  for (const level of BOTTOM_UP_LEVELS) {
    for (const goal of goals) {
      if (goal.level !== level) continue;

      const current = goalMap.get(goal.id)!;
      const childIds = childrenByParent.get(goal.id) ?? [];

      let nextProgress = 0;
      if (childIds.length > 0) {
        const totalChildProgress = childIds.reduce((sum, childId) => {
          const child = goalMap.get(childId);
          return sum + (child ? child.progress : 0);
        }, 0);
        nextProgress = Math.round(totalChildProgress / childIds.length);
      } else {
        const goalTasks = tasksByGoal.get(goal.id) ?? [];
        const total = goalTasks.length;
        if (total > 0) {
          const completed = goalTasks.filter((t) => t.completed).length;
          nextProgress = Math.round((completed / total) * 100);
        } else if (current.targetValue && current.targetValue > 0) {
          const rawPct = Math.round(
            ((current.currentValue ?? 0) / current.targetValue) * 100
          );
          nextProgress = Math.max(0, Math.min(100, rawPct));
        }
      }

      goalMap.set(goal.id, { ...current, progress: nextProgress });
    }
  }

  return goals.map((goal) => goalMap.get(goal.id)!);
}
