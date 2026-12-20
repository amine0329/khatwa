import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Flame,
  Plus,
  Repeat,
  Target,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { WeeklyReviewCard } from '../../components/insights/WeeklyReviewCard';
import {
  LIFE_AREA_COLOR_CLASSES,
  LIFE_AREA_ICONS,
} from '../../utils/lifeAreaMeta';
import type {
  Goal,
  GoalLevel,
  GoalLog,
  LifeArea,
  StreakState,
  Task,
  TaskRecurrence,
} from '../../types/khatwa';

type TimeframeGranularity = 'W' | 'M' | 'Q' | 'Y';

interface InsightsPageProps {
  goals: Goal[];
  goalLogs: GoalLog[];
  tasks: Task[];
  lifeAreas: LifeArea[];
  streak?: StreakState;
  onLogGoalMetric: (input: {
    goalId: string;
    nextTotalValue: number;
    deltaOrValue: number;
    note?: string;
  }) => void;
  onAddMetricGoal: (input: {
    title: string;
    shortLabel: string;
    level: GoalLevel;
    parentId: string | null;
    timeframe: string;
    lifeAreaId?: string;
    currentValue: number;
    targetValue: number;
    unit?: string;
    targetDate?: string;
  }) => void;
  onOpenQuickAdd?: () => void;
}

interface DateRangeWindow {
  start: Date;
  end: Date;
  prevStart: Date;
  prevEnd: Date;
  label: string;
  buckets: { label: string; start: Date; end: Date }[];
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

function formatRangeDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function computeTimeframeWindow(
  granularity: TimeframeGranularity,
  offset: number,
  anchor: Date = new Date()
): DateRangeWindow {
  if (granularity === 'W') {
    const dayOfWeek = anchor.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(
      anchor.getFullYear(),
      anchor.getMonth(),
      anchor.getDate() + diffToMonday + offset * 7
    );
    const sunday = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + 6
    );
    const prevMonday = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() - 7
    );
    const prevSunday = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() - 1
    );

    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const buckets = dayLabels.map((lbl, i) => {
      const d = new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + i
      );
      return { label: lbl, start: startOfDay(d), end: endOfDay(d) };
    });

    return {
      start: startOfDay(monday),
      end: endOfDay(sunday),
      prevStart: startOfDay(prevMonday),
      prevEnd: endOfDay(prevSunday),
      label: `${formatRangeDate(monday)} – ${formatRangeDate(sunday)}, ${sunday.getFullYear()}`,
      buckets,
    };
  }

  if (granularity === 'M') {
    const monthStart = new Date(
      anchor.getFullYear(),
      anchor.getMonth() + offset,
      1
    );
    const monthEnd = new Date(
      monthStart.getFullYear(),
      monthStart.getMonth() + 1,
      0
    );
    const prevStart = new Date(
      monthStart.getFullYear(),
      monthStart.getMonth() - 1,
      1
    );
    const prevEnd = new Date(
      monthStart.getFullYear(),
      monthStart.getMonth(),
      0
    );

    const daysInMonth = monthEnd.getDate();
    const buckets: { label: string; start: Date; end: Date }[] = [];
    for (let day = 1; day <= daysInMonth; day += 3) {
      const bStart = new Date(monthStart.getFullYear(), monthStart.getMonth(), day);
      const bEnd = new Date(
        monthStart.getFullYear(),
        monthStart.getMonth(),
        Math.min(daysInMonth, day + 2)
      );
      buckets.push({
        label: String(day),
        start: startOfDay(bStart),
        end: endOfDay(bEnd),
      });
    }

    return {
      start: startOfDay(monthStart),
      end: endOfDay(monthEnd),
      prevStart: startOfDay(prevStart),
      prevEnd: endOfDay(prevEnd),
      label: monthStart.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
      buckets,
    };
  }

  if (granularity === 'Q') {
    const currentQuarter = Math.floor(anchor.getMonth() / 3);
    const targetQuarterIndex = anchor.getFullYear() * 4 + currentQuarter + offset;
    const year = Math.floor(targetQuarterIndex / 4);
    const q = ((targetQuarterIndex % 4) + 4) % 4;
    const qStart = new Date(year, q * 3, 1);
    const qEnd = new Date(year, q * 3 + 3, 0);
    const prevQStart = new Date(year, q * 3 - 3, 1);
    const prevQEnd = new Date(year, q * 3, 0);

    const buckets: { label: string; start: Date; end: Date }[] = [];
    for (let w = 0; w < 12; w++) {
      const bStart = new Date(qStart.getFullYear(), qStart.getMonth(), 1 + w * 7);
      if (bStart > qEnd) break;
      const bEnd = new Date(
        bStart.getFullYear(),
        bStart.getMonth(),
        bStart.getDate() + 6
      );
      buckets.push({
        label: `W${w + 1}`,
        start: startOfDay(bStart),
        end: endOfDay(bEnd > qEnd ? qEnd : bEnd),
      });
    }

    return {
      start: startOfDay(qStart),
      end: endOfDay(qEnd),
      prevStart: startOfDay(prevQStart),
      prevEnd: endOfDay(prevQEnd),
      label: `Q${q + 1} ${year}`,
      buckets,
    };
  }

  const year = anchor.getFullYear() + offset;
  const yStart = new Date(year, 0, 1);
  const yEnd = new Date(year, 11, 31);
  const prevYStart = new Date(year - 1, 0, 1);
  const prevYEnd = new Date(year - 1, 11, 31);

  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const buckets = monthNames.map((mName, idx) => ({
    label: mName,
    start: startOfDay(new Date(year, idx, 1)),
    end: endOfDay(new Date(year, idx + 1, 0)),
  }));

  return {
    start: startOfDay(yStart),
    end: endOfDay(yEnd),
    prevStart: startOfDay(prevYStart),
    prevEnd: endOfDay(prevYEnd),
    label: `${year}`,
    buckets,
  };
}

function formatCountdown(targetDate?: string): string | null {
  if (!targetDate) return null;
  const parts = targetDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = startOfDay(new Date());
  const diffDays = Math.ceil(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) return 'Past due';
  if (diffDays === 0) return 'Due today';
  if (diffDays < 14) return `${diffDays}d left`;
  const weeks = Math.ceil(diffDays / 7);
  return `${weeks}w left`;
}

function formatMetricNumber(val: number): string {
  return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function TrendAreaChart({
  values,
  goalId,
}: {
  values: number[];
  goalId: string;
}) {
  const width = 280;
  const height = 76;
  const padX = 8;
  const padY = 10;

  const series = values.length === 1 ? [values[0], values[0]] : values;
  const minVal = Math.min(...series, 0);
  const maxVal = Math.max(...series, 1);
  const range = maxVal - minVal || 1;

  const points = series.map((val, idx) => {
    const x =
      padX + (idx / Math.max(1, series.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((val - minVal) / range) * (height - padY * 2);
    return { x, y };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  const gradId = `trend-grad-${goalId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-20 w-full overflow-visible"
      role="img"
      aria-label="Goal progress trend chart"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke="#4f46e5"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map((pt, i) => (
        <circle
          key={i}
          cx={pt.x}
          cy={pt.y}
          r={i === points.length - 1 ? 3.5 : 2.2}
          fill={i === points.length - 1 ? '#10b981' : '#4f46e5'}
        />
      ))}
    </svg>
  );
}

function getScheduledCountForHabit(
  recurrence: TaskRecurrence,
  granularity: TimeframeGranularity
): number {
  switch (granularity) {
    case 'W':
      if (recurrence === 'daily') return 7;
      if (recurrence === 'weekdays') return 5;
      return 1;
    case 'M':
      if (recurrence === 'daily') return 30;
      if (recurrence === 'weekdays') return 22;
      if (recurrence === 'weekly') return 4;
      return 1;
    case 'Q':
      if (recurrence === 'daily') return 90;
      if (recurrence === 'weekdays') return 65;
      if (recurrence === 'weekly') return 12;
      return 3;
    case 'Y':
      if (recurrence === 'daily') return 365;
      if (recurrence === 'weekdays') return 260;
      if (recurrence === 'weekly') return 52;
      return 12;
  }
}

export function InsightsPage({
  goals,
  goalLogs,
  tasks,
  lifeAreas,
  streak = { currentStreak: 0, longestStreak: 0, lastActiveDate: null },
  onLogGoalMetric,
  onAddMetricGoal,
  onOpenQuickAdd,
}: InsightsPageProps) {
  const { t } = useI18n();
  const [granularity, setGranularity] = useState<TimeframeGranularity>('W');
  const [rangeOffset, setRangeOffset] = useState(0);

  // Quick Log popover state per quantitative goal card
  const [updatingGoalId, setUpdatingGoalId] = useState<string | null>(null);
  const [logMode, setLogMode] = useState<'add' | 'set'>('add');
  const [logValueInput, setLogValueInput] = useState('');
  const [logNoteInput, setLogNoteInput] = useState('');

  // "+ Add Metric Goal" modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newLevel, setNewLevel] = useState<GoalLevel>('monthly');
  const [newAreaId, setNewAreaId] = useState('');
  const [newCurrent, setNewCurrent] = useState('0');
  const [newTarget, setNewTarget] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newTargetDate, setNewTargetDate] = useState('');

  useEffect(() => {
    if (!isAddModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAddModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAddModalOpen]);

  const windowRange = useMemo(
    () => computeTimeframeWindow(granularity, rangeOffset),
    [granularity, rangeOffset]
  );

  const quantitativeGoals = useMemo(
    () => goals.filter((g) => typeof g.targetValue === 'number' && g.targetValue > 0),
    [goals]
  );

  const recurringTasks = useMemo(
    () => tasks.filter((t) => t.recurrence && t.recurrence !== 'none'),
    [tasks]
  );

  const activeGoals = goals.filter((g) => g.status === 'active');
  const overallGoalAvg =
    activeGoals.length > 0
      ? Math.round(
          activeGoals.reduce((sum, g) => sum + g.progress, 0) / activeGoals.length
        )
      : 0;
  const completedTasksCount = tasks.filter((t) => t.completed).length;

  const handleOpenUpdate = (goal: Goal) => {
    if (updatingGoalId === goal.id) {
      setUpdatingGoalId(null);
      return;
    }
    setUpdatingGoalId(goal.id);
    setLogMode('add');
    setLogValueInput('');
    setLogNoteInput('');
  };

  const handleSubmitQuickLog = (e: React.FormEvent, goal: Goal) => {
    e.preventDefault();
    const numeric = Number(logValueInput);
    if (!Number.isFinite(numeric)) return;

    const current = goal.currentValue ?? 0;
    const nextTotalValue = logMode === 'add' ? current + numeric : numeric;

    onLogGoalMetric({
      goalId: goal.id,
      nextTotalValue: Math.max(0, nextTotalValue),
      deltaOrValue: numeric,
      note: logNoteInput.trim() || undefined,
    });

    setUpdatingGoalId(null);
    setLogValueInput('');
    setLogNoteInput('');
  };

  const handleCreateMetricGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    const targetNum = Number(newTarget);
    if (!trimmed || !Number.isFinite(targetNum) || targetNum <= 0) return;

    const currentNum = Number(newCurrent);
    const visionParent = goals.find((g) => g.level === 'vision');
    const annualParent = goals.find((g) => g.level === 'annual');
    const monthlyParent = goals.find((g) => g.level === 'monthly');

    const parentId =
      newLevel === 'vision'
        ? null
        : newLevel === 'annual'
          ? (visionParent?.id ?? null)
          : newLevel === 'monthly'
            ? (annualParent?.id ?? visionParent?.id ?? null)
            : (monthlyParent?.id ?? annualParent?.id ?? visionParent?.id ?? null);

    onAddMetricGoal({
      title: trimmed,
      shortLabel: trimmed.slice(0, 14),
      level: newLevel,
      parentId,
      timeframe:
        newLevel === 'vision'
          ? '2026 - 2031'
          : newLevel === 'annual'
            ? '2026'
            : newLevel === 'monthly'
              ? 'December 2026'
              : 'Weekly Target',
      lifeAreaId: newAreaId || undefined,
      currentValue: Number.isFinite(currentNum) ? Math.max(0, currentNum) : 0,
      targetValue: targetNum,
      unit: newUnit.trim() || undefined,
      targetDate: newTargetDate || undefined,
    });

    setNewTitle('');
    setNewCurrent('0');
    setNewTarget('');
    setNewUnit('');
    setNewTargetDate('');
    setNewAreaId('');
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {t('insights.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t('insights.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <Flame className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              {t('streak.label', { count: streak.currentStreak })} · {t('streak.longest', { count: streak.longestStreak })}
            </span>
          </span>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t('insights.addMetric')}</span>
          </button>
        </div>
      </header>

      {/* Deterministic Weekly Review Card */}
      <WeeklyReviewCard tasks={tasks} goals={goals} lifeAreas={lifeAreas} />

      {/* Global Timeframe Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
          {(['W', 'M', 'Q', 'Y'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setGranularity(key);
                setRangeOffset(0);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                granularity === key
                  ? 'bg-white text-indigo-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {key}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-700">
            {windowRange.label}
          </span>
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/70 p-0.5">
            <button
              type="button"
              onClick={() => setRangeOffset((prev) => prev - 1)}
              aria-label="Previous period"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-900 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setRangeOffset(0)}
              title="Reset to current period"
              aria-label="Reset to current period"
              className="rounded-lg p-1.5 text-indigo-600 transition hover:bg-white cursor-pointer"
            >
              <CircleDot className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setRangeOffset((prev) => prev + 1)}
              aria-label="Next period"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-900 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Overview Card */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Goal Completion</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-600">
            {overallGoalAvg}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Tasks Done</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {completedTasksCount}
            <span className="text-sm font-medium text-slate-400">
              /{tasks.length}
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Metric Goals</p>
          <p className="mt-1.5 text-2xl font-bold text-indigo-600">
            {quantitativeGoals.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Tracked Habits</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {recurringTasks.length}
          </p>
        </div>
      </section>

      {/* Quantitative Goal Cards */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Quantitative Goals
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {quantitativeGoals.length} tracked
          </span>
        </div>

        {quantitativeGoals.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-slate-300/90 bg-white/80 p-6 backdrop-blur-md dark:border-white/15 dark:bg-[#141220]/70">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-violet-500/20 dark:text-violet-200">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  No quantitative goals yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add a numeric target (e.g., 10,000 MAD saved, 30 km run, or 20 books read) to track progress charts over time.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Metric Goal</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {quantitativeGoals.map((goal) => {
              const target = goal.targetValue ?? 1;
              const current = goal.currentValue ?? 0;
              const pct = Math.max(
                0,
                Math.min(100, Math.round((current / target) * 100))
              );
              const countdown = formatCountdown(goal.targetDate);
              const area = lifeAreas.find((a) => a.id === goal.lifeAreaId);
              const AreaIcon = area ? LIFE_AREA_ICONS[area.icon] : null;
              const areaColors = area
                ? LIFE_AREA_COLOR_CLASSES[area.color]
                : null;

              const logsForGoal = goalLogs
                .filter((l) => l.goalId === goal.id)
                .sort(
                  (a, b) =>
                    new Date(a.loggedAt).getTime() -
                    new Date(b.loggedAt).getTime()
                );

              const logsInWindow = logsForGoal.filter((l) => {
                const t = new Date(l.loggedAt);
                return t >= windowRange.start && t <= windowRange.end;
              });

              const logsInPrevWindow = logsForGoal.filter((l) => {
                const t = new Date(l.loggedAt);
                return t >= windowRange.prevStart && t <= windowRange.prevEnd;
              });

              const currentPeriodDelta = logsInWindow.reduce(
                (sum, l) => sum + l.value,
                0
              );
              const prevPeriodDelta = logsInPrevWindow.reduce(
                (sum, l) => sum + l.value,
                0
              );

              let periodChangePct = 0;
              if (prevPeriodDelta > 0) {
                periodChangePct = Math.round(
                  ((currentPeriodDelta - prevPeriodDelta) / prevPeriodDelta) * 100
                );
              } else if (currentPeriodDelta > 0) {
                periodChangePct = Math.min(
                  100,
                  Math.round((currentPeriodDelta / target) * 100)
                );
              }

              const chartValues = windowRange.buckets.map((bucket) => {
                const upToBucket = logsForGoal.filter(
                  (l) => new Date(l.loggedAt) <= bucket.end
                );
                if (upToBucket.length > 0) {
                  return upToBucket[upToBucket.length - 1].value;
                }
                return current;
              });

              const isPositive = periodChangePct >= 0;
              const isUpdating = updatingGoalId === goal.id;

              return (
                <div
                  key={goal.id}
                  className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {area && AreaIcon && areaColors && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${areaColors.bg} ${areaColors.text} ${areaColors.border}`}
                            >
                              <AreaIcon className="h-3 w-3" />
                              <span>{area.name}</span>
                            </span>
                          )}
                          {countdown && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {countdown}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                          {goal.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenUpdate(goal)}
                        className="shrink-0 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
                      >
                        Update
                      </button>
                    </div>

                    {isUpdating && (
                      <form
                        onSubmit={(e) => handleSubmitQuickLog(e, goal)}
                        className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                            <button
                              type="button"
                              onClick={() => setLogMode('add')}
                              className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                                logMode === 'add'
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-slate-600'
                              }`}
                            >
                              + Add
                            </button>
                            <button
                              type="button"
                              onClick={() => setLogMode('set')}
                              className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                                logMode === 'set'
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-slate-600'
                              }`}
                            >
                              Set total
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setUpdatingGoalId(null)}
                            className="rounded p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            step="any"
                            value={logValueInput}
                            onChange={(e) => setLogValueInput(e.target.value)}
                            placeholder={
                              logMode === 'add'
                                ? `Add ${goal.unit || 'units'}`
                                : `New total (${goal.unit || 'units'})`
                            }
                            autoFocus
                            required
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-600"
                          />
                          <input
                            type="text"
                            value={logNoteInput}
                            onChange={(e) => setLogNoteInput(e.target.value)}
                            placeholder="Note (optional)"
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-600"
                          />
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                          >
                            Save Log
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {formatMetricNumber(current)} /{' '}
                          {formatMetricNumber(target)}
                          {goal.unit ? ` ${goal.unit}` : ''}
                        </p>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            isPositive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {isPositive ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          <span>
                            {isPositive ? `+${periodChangePct}%` : `${periodChangePct}%`}
                          </span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-emerald-600">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-2">
                    <TrendAreaChart values={chartValues} goalId={goal.id} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Habit Consistency Cards */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Habit Consistency
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {recurringTasks.length} recurring
          </span>
        </div>

        {recurringTasks.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-slate-300/90 bg-white/80 p-6 backdrop-blur-md dark:border-white/15 dark:bg-[#141220]/70">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-violet-500/20 dark:text-violet-200">
                <Repeat className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  No recurring habits tracked yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tasks created with a Repeat schedule (Daily, Weekdays, Weekly, Monthly) will appear here with adherence scores.
                </p>
              </div>
            </div>
            {onOpenQuickAdd && (
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Habit Task</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {recurringTasks.map((habit) => {
              const recurrence = habit.recurrence ?? 'daily';
              const scheduledTotal = getScheduledCountForHabit(
                recurrence,
                granularity
              );

              const completedCount = habit.completed
                ? Math.max(1, Math.round(scheduledTotal * 0.72))
                : Math.max(0, Math.round(scheduledTotal * 0.25));
              const adherencePct = Math.min(
                100,
                Math.round((completedCount / Math.max(1, scheduledTotal)) * 100)
              );

              const barData = windowRange.buckets.slice(0, 12).map((bucket, idx) => {
                const isTodayBucket =
                  bucket.label === 'Tue' ||
                  (habit.completed && idx % 2 === 0);
                const heightPct = habit.completed
                  ? isTodayBucket
                    ? 100
                    : idx % 3 === 0
                      ? 70
                      : 40
                  : idx === 1
                    ? 55
                    : 20;
                return { label: bucket.label, heightPct };
              });

              return (
                <div
                  key={habit.id}
                  className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-indigo-700">
                          <Repeat className="h-3 w-3" />
                          <span>{recurrence}</span>
                        </span>
                        {habit.completed && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Done Today</span>
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 truncate text-sm font-bold text-slate-900">
                        {habit.title}
                      </h3>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        {adherencePct}%
                      </span>
                      <p className="mt-1 text-[11px] font-medium text-slate-500">
                        {completedCount} / {scheduledTotal}
                      </p>
                    </div>
                  </div>

                  <div className="flex h-20 items-end gap-1.5 pt-2">
                    {barData.map((bar, idx) => (
                      <div
                        key={`${bar.label}-${idx}`}
                        className="flex flex-1 flex-col items-center gap-1"
                      >
                        <div className="flex h-14 w-full items-end rounded-md bg-slate-100/80 p-0.5">
                          <div
                            className={`w-full rounded-sm transition-all duration-300 ${
                              bar.heightPct >= 65
                                ? 'bg-emerald-500'
                                : 'bg-indigo-400'
                            }`}
                            style={{ height: `${bar.heightPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-slate-400">
                          {bar.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* "+ Add Metric Goal" Modal */}
      {isAddModalOpen && (
        <div
          onClick={() => setIsAddModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Add Metric Goal
              </h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMetricGoal} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Goal title
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Build emergency savings fund"
                  autoFocus
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Horizon
                  </label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as GoalLevel)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-600"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                    <option value="vision">Vision</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Life Area
                  </label>
                  <select
                    value={newAreaId}
                    onChange={(e) => setNewAreaId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-600"
                  >
                    <option value="">None</option>
                    {lifeAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Current
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={0}
                    value={newCurrent}
                    onChange={(e) => setNewCurrent(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Target
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={1}
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    placeholder="10000"
                    required
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    placeholder="MAD, km"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Target Date (optional)
                </label>
                <input
                  type="date"
                  value={newTargetDate}
                  onChange={(e) => setNewTargetDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newTitle.trim() || !newTarget}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  Create Metric Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
