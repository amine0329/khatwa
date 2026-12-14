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

export type TaskPriority = 'none' | 'low' | 'medium' | 'high';
export type TaskRecurrence = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  goalId: string;
  tag: string;
  completed: boolean;
  isFocus: boolean;
  dayKey: 'mon' | 'tue' | 'wed' | 'thu' | 'fri';
  description?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  durationMinutes?: number;
  deadline?: string;
  priority?: TaskPriority;
  tags?: string[];
  reminder?: string;
  recurrence?: TaskRecurrence;
}

export interface NewTaskInput {
  title: string;
  goalId: string;
  isFocus: boolean;
  dayKey: Task['dayKey'];
  description?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  durationMinutes?: number;
  deadline?: string;
  priority?: TaskPriority;
  tags?: string[];
  reminder?: string;
  recurrence?: TaskRecurrence;
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}
