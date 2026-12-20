export type TabId =
  | 'today'
  | 'lifeAreas'
  | 'roadmap'
  | 'plan'
  | 'insights'
  | 'ai'
  | 'account'
  | 'settings';

export type GoalLevel = 'vision' | 'annual' | 'monthly' | 'weekly';

export type LifeAreaColor =
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'sky'
  | 'blue'
  | 'rose'
  | 'pink'
  | 'teal';

export type LifeAreaIconName =
  | 'Briefcase'
  | 'Dumbbell'
  | 'Wallet'
  | 'Sparkles'
  | 'Gamepad2'
  | 'GraduationCap'
  | 'Users'
  | 'Heart'
  | 'Sun'
  | 'Compass'
  | 'Code2'
  | 'BookOpen';

export interface LifeArea {
  id: string;
  name: string;
  icon: LifeAreaIconName;
  color: LifeAreaColor;
  createdAt: string;
}

export interface Project {
  id: string;
  lifeAreaId: string;
  goalId: string;
  title: string;
  description?: string;
  status: 'active' | 'completed';
  createdAt: string;
}

export interface Goal {
  id: string;
  title: string;
  shortLabel: string;
  level: GoalLevel;
  parentId: string | null;
  progress: number;
  timeframe: string;
  status: 'active' | 'locked';
  lifeAreaId?: string;
  targetValue?: number;
  currentValue?: number;
  unit?: string;
  targetDate?: string;
}

export interface GoalLog {
  id: string;
  goalId: string;
  value: number;
  note?: string;
  loggedAt: string;
}

export type TaskPriority = 'none' | 'low' | 'medium' | 'high';
export type TaskRecurrence = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  goalId: string;
  projectId?: string;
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
  projectId?: string;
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
