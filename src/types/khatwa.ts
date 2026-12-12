export type TabId = 'today' | 'roadmap' | 'plan' | 'ai' | 'account';

export type GoalLevel = 'vision' | 'annual' | 'monthly' | 'weekly';

export interface Goal {
  id: string;
  title: string;
  shortLabel: string;
  level: GoalLevel;
  parentId: string | null;
  progress: number;
  timeframe: string;
  status: 'active' | 'locked';
}

export interface Task {
  id: string;
  title: string;
  goalId: string;
  tag: string;
  completed: boolean;
  isFocus: boolean;
  dayKey: 'mon' | 'tue' | 'wed' | 'thu' | 'fri';
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}
