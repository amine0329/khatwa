import type { Goal } from '../../types/khatwa';

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/**
 * Determines whether a weekly or monthly goal belongs to a future period
 * relative to the given reference date (defaults to current date).
 */
export function isGoalPeriodInFuture(
  goal: Pick<Goal, 'level' | 'title' | 'shortLabel' | 'timeframe'>,
  referenceDate: Date = new Date()
): boolean {
  if (goal.level === 'vision' || goal.level === 'annual') {
    return false;
  }

  const timeframeLower = goal.timeframe.toLowerCase();
  if (
    timeframeLower.includes('just-in-time') ||
    timeframeLower.includes('unlocks when period starts')
  ) {
    return true;
  }

  // Match explicit ISO start date (YYYY-MM-DD)
  const isoMatch = goal.timeframe.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const start = new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3])
    );
    const today = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    );
    return start > today;
  }

  const combinedText = `${goal.shortLabel} ${goal.title} ${goal.timeframe}`;

  if (goal.level === 'monthly') {
    const monthYearMatch = combinedText.match(
      /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{4})\b/i
    );
    if (monthYearMatch) {
      const targetMonth = MONTHS[monthYearMatch[1].toLowerCase()];
      const targetYear = Number(monthYearMatch[2]);
      if (targetMonth !== undefined) {
        const currentYear = referenceDate.getFullYear();
        const currentMonth = referenceDate.getMonth();
        return (
          targetYear > currentYear ||
          (targetYear === currentYear && targetMonth > currentMonth)
        );
      }
    }
  }

  if (goal.level === 'weekly') {
    const weekMatch = combinedText.match(/\bweek\s+(\d+)\b/i);
    if (weekMatch) {
      const targetWeek = Number(weekMatch[1]);
      const currentWeekOfMonth = Math.ceil(referenceDate.getDate() / 7);
      return targetWeek > currentWeekOfMonth;
    }
  }

  return false;
}

/**
 * Resolves the effective status ('active' | 'locked') for a goal given the
 * user's Just-in-Time Lock preference and any manually unlocked goal IDs.
 */
export function resolveGoalLockStatus(
  goal: Goal,
  justInTimeLockEnabled: boolean,
  unlockedGoalIds?: ReadonlySet<string>,
  referenceDate: Date = new Date()
): Goal['status'] {
  if (goal.level === 'vision' || goal.level === 'annual') {
    return 'active';
  }

  if (!justInTimeLockEnabled) {
    return 'active';
  }

  if (unlockedGoalIds?.has(goal.id)) {
    return 'active';
  }

  if (goal.timeframe.toLowerCase().includes('unlocked')) {
    return 'active';
  }

  if (goal.status === 'locked') {
    return 'locked';
  }

  return isGoalPeriodInFuture(goal, referenceDate) ? 'locked' : 'active';
}

/**
 * Applies Just-in-Time period locking rules across the goal list without mutating input.
 */
export function applyJustInTimeLock(
  goals: Goal[],
  justInTimeLockEnabled: boolean,
  unlockedGoalIds?: ReadonlySet<string>,
  referenceDate: Date = new Date()
): Goal[] {
  return goals.map((goal) => {
    const nextStatus = resolveGoalLockStatus(
      goal,
      justInTimeLockEnabled,
      unlockedGoalIds,
      referenceDate
    );
    return nextStatus === goal.status ? goal : { ...goal, status: nextStatus };
  });
}

/**
 * Unlocks a locked goal early and returns the updated goals array and target goal.
 */
export function unlockGoalEarly(
  goals: Goal[],
  goalId: string
): { goals: Goal[]; unlockedGoal: Goal | null } {
  let unlockedGoal: Goal | null = null;

  const nextGoals = goals.map((goal) => {
    if (goal.id !== goalId) return goal;

    const isPlaceholderTimeframe =
      goal.timeframe.toLowerCase().includes('just-in-time') ||
      goal.timeframe.toLowerCase().includes('unlocks when period starts');

    const nextTimeframe = isPlaceholderTimeframe
      ? 'Unlocked early'
      : goal.timeframe.toLowerCase().includes('unlocked')
        ? goal.timeframe
        : `${goal.timeframe} (Unlocked)`;

    unlockedGoal = {
      ...goal,
      status: 'active',
      timeframe: nextTimeframe,
    };

    return unlockedGoal;
  });

  return { goals: nextGoals, unlockedGoal };
}
