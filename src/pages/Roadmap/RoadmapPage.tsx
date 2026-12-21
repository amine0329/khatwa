import { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, ChevronDown, Crown, Lock, Map as MapIcon, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { PlanPage } from '../Plan/PlanPage';
import { useI18n } from '../../i18n/useI18n';
import type { Goal, GoalLevel, Task } from '../../types/khatwa';

interface NewGoalInput {
  title: string;
  shortLabel: string;
  level: GoalLevel;
  parentId: string;
  timeframe: string;
  targetValue?: number;
  currentValue?: number;
  unit?: string;
  targetDate?: string;
}

interface RoadmapPageProps {
  goals: Goal[];
  tasks: Task[];
  onAddGoal: (input: NewGoalInput) => void;
  onDeleteGoal: (goalId: string) => void;
  onUnlockGoal: (goalId: string) => void;
  onOpenQuickAdd: () => void;
  onAutoSplit: () => void;
  initialView?: 'roadmap' | 'plan';
  hasProPlan?: boolean;
}

const INDENT_BY_LEVEL: Record<Goal['level'], string> = {
  vision: 'ml-0',
  annual: 'ml-4 sm:ml-6',
  monthly: 'ml-8 sm:ml-12',
  weekly: 'ml-12 sm:ml-16',
};

const LEVEL_RANK: Record<GoalLevel, number> = {
  vision: 0,
  annual: 1,
  monthly: 2,
  weekly: 3,
};

const PARENT_LEVEL_BY_LEVEL: Record<Exclude<GoalLevel, 'vision'>, GoalLevel> = {
  annual: 'vision',
  monthly: 'annual',
  weekly: 'monthly',
};

const DEFAULT_TIMEFRAME_BY_LEVEL: Record<Exclude<GoalLevel, 'vision'>, string> = {
  annual: '2027',
  monthly: 'Monthly Objective',
  weekly: 'Weekly Objective',
};

function orderGoalsTree(goals: Goal[]): Goal[] {
  const goalIds = new Set(goals.map((g) => g.id));
  const childrenMap = new Map<string | null, Goal[]>();

  for (const goal of goals) {
    const parentKey = goal.parentId && goalIds.has(goal.parentId) ? goal.parentId : null;
    const list = childrenMap.get(parentKey) ?? [];
    list.push(goal);
    childrenMap.set(parentKey, list);
  }

  const ordered: Goal[] = [];
  const visited = new Set<string>();

  const visit = (goal: Goal) => {
    if (visited.has(goal.id)) return;
    visited.add(goal.id);
    ordered.push(goal);
    const children = childrenMap.get(goal.id) ?? [];
    for (const child of children) {
      visit(child);
    }
  };

  for (const root of childrenMap.get(null) ?? []) {
    visit(root);
  }

  for (const goal of goals) {
    visit(goal);
  }

  return ordered;
}

export function RoadmapPage({
  goals,
  tasks,
  onAddGoal,
  onDeleteGoal,
  onUnlockGoal,
  onOpenQuickAdd,
  onAutoSplit,
  initialView = 'roadmap',
  hasProPlan = false,
}: RoadmapPageProps) {
  const { t } = useI18n();
  const [view, setView] = useState<'roadmap' | 'plan'>(initialView);
  const [collapsedGoalIds, setCollapsedGoalIds] = useState<Set<string>>(() => new Set());
  const [lockedNoticeGoal, setLockedNoticeGoal] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [showProComingSoon, setShowProComingSoon] = useState(false);

  const closeLockedModal = () => {
    setLockedNoticeGoal(null);
    setShowProComingSoon(false);
  };

  useEffect(() => {
    if (!lockedNoticeGoal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLockedNoticeGoal(null);
        setShowProComingSoon(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lockedNoticeGoal]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [shortLabel, setShortLabel] = useState('');
  const [level, setLevel] = useState<Exclude<GoalLevel, 'vision'>>('weekly');
  const [parentId, setParentId] = useState('');
  const [timeframe, setTimeframe] = useState('');
  const [targetValueInput, setTargetValueInput] = useState('');
  const [currentValueInput, setCurrentValueInput] = useState('');
  const [unitInput, setUnitInput] = useState('');
  const [targetDateInput, setTargetDateInput] = useState('');

  const parentOptions = useMemo(() => {
    const preferredParentLevel = PARENT_LEVEL_BY_LEVEL[level];
    const preferred = goals.filter((g) => g.level === preferredParentLevel);
    if (preferred.length > 0) return preferred;
    return goals.filter((g) => LEVEL_RANK[g.level] < LEVEL_RANK[level]);
  }, [goals, level]);

  const effectiveParentId = parentOptions.some((g) => g.id === parentId)
    ? parentId
    : (parentOptions[0]?.id ?? '');

  const orderedGoals = useMemo(() => orderGoalsTree(goals), [goals]);

  const { goalById, childIdsByParent } = useMemo(() => {
    const byId = new Map<string, Goal>();
    for (const goal of goals) {
      byId.set(goal.id, goal);
    }

    const childrenMap = new Map<string, string[]>();
    for (const goal of goals) {
      if (goal.parentId && byId.has(goal.parentId)) {
        const list = childrenMap.get(goal.parentId) ?? [];
        list.push(goal.id);
        childrenMap.set(goal.parentId, list);
      }
    }

    return { goalById: byId, childIdsByParent: childrenMap };
  }, [goals]);

  const isGoalHidden = (goal: Goal): boolean => {
    const visited = new Set<string>([goal.id]);
    let currentParentId = goal.parentId;
    while (currentParentId && goalById.has(currentParentId)) {
      if (collapsedGoalIds.has(currentParentId)) {
        return true;
      }
      if (visited.has(currentParentId)) {
        break;
      }
      visited.add(currentParentId);
      currentParentId = goalById.get(currentParentId)?.parentId ?? null;
    }
    return false;
  };

  const toggleGoalCollapse = (goalId: string) => {
    setCollapsedGoalIds((prev) => {
      const next = new Set(prev);
      if (next.has(goalId)) {
        next.delete(goalId);
      } else {
        next.add(goalId);
      }
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !effectiveParentId) return;

    const parsedTarget = Number(targetValueInput);
    const hasTarget = targetValueInput.trim() !== '' && parsedTarget > 0;
    const parsedCurrent = Number(currentValueInput);

    onAddGoal({
      title: trimmedTitle,
      shortLabel: shortLabel.trim() || trimmedTitle.slice(0, 16),
      level,
      parentId: effectiveParentId,
      timeframe: timeframe.trim() || DEFAULT_TIMEFRAME_BY_LEVEL[level],
      targetValue: hasTarget ? parsedTarget : undefined,
      currentValue: hasTarget ? (Number.isFinite(parsedCurrent) ? parsedCurrent : 0) : undefined,
      unit: hasTarget ? unitInput.trim() || undefined : undefined,
      targetDate: targetDateInput || undefined,
    });

    setTitle('');
    setShortLabel('');
    setTimeframe('');
    setTargetValueInput('');
    setCurrentValueInput('');
    setUnitInput('');
    setTargetDateInput('');
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t('roadmap.title')}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {view === 'roadmap' ? t('roadmap.subtitle') : t('plan.subtitle')}
          </p>
        </div>

        {view === 'roadmap' && (
          <button
            type="button"
            onClick={() => setIsFormOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t('roadmap.newGoal')}</span>
          </button>
        )}
      </header>

      <div
        role="tablist"
        aria-label={t('roadmap.title')}
        className="inline-flex rounded-2xl border border-slate-200/90 bg-white/75 p-1 backdrop-blur-md shadow-2xs dark:border-white/10 dark:bg-[#141220]/75"
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === 'roadmap'}
          onClick={() => setView('roadmap')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            view === 'roadmap'
              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200 shadow-2xs dark:bg-violet-500/20 dark:text-violet-100 dark:ring-violet-400/40'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          <MapIcon className="h-3.5 w-3.5" />
          <span>{t('nav.roadmap')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'plan'}
          onClick={() => setView('plan')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            view === 'plan'
              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200 shadow-2xs dark:bg-violet-500/20 dark:text-violet-100 dark:ring-violet-400/40'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>{t('nav.plan')}</span>
        </button>
      </div>

      {view === 'plan' ? (
        <PlanPage
          embedded
          goals={goals}
          tasks={tasks}
          onOpenQuickAdd={onOpenQuickAdd}
          onAutoSplit={onAutoSplit}
        />
      ) : (
        <>

      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-indigo-200 bg-white p-5 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Create New Goal</h2>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              aria-label="Close new goal form"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Goal title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Launch private beta"
                required
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Horizon level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as Exclude<GoalLevel, 'vision'>)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-600"
              >
                <option value="weekly">Weekly Goal</option>
                <option value="monthly">Monthly Goal</option>
                <option value="annual">Annual Goal</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Parent goal</label>
              <select
                value={effectiveParentId}
                onChange={(e) => setParentId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-600"
              >
                {parentOptions.map((parent) => (
                  <option key={parent.id} value={parent.id}>
                    {parent.title} ({parent.shortLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Short label</label>
              <input
                type="text"
                value={shortLabel}
                onChange={(e) => setShortLabel(e.target.value)}
                placeholder="e.g., Week 5"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Timeframe</label>
              <input
                type="text"
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                placeholder="e.g., Week 5 Objective"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-600"
              />
            </div>

            <div className="sm:col-span-2 border-t border-slate-100 pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Quantitative Target (Optional)
              </p>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-4">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={currentValueInput}
                  onChange={(e) => setCurrentValueInput(e.target.value)}
                  placeholder="Current (e.g. 0)"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600"
                />
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={targetValueInput}
                  onChange={(e) => setTargetValueInput(e.target.value)}
                  placeholder="Target (e.g. 10000)"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600"
                />
                <input
                  type="text"
                  value={unitInput}
                  onChange={(e) => setUnitInput(e.target.value)}
                  placeholder="Unit (e.g. MAD, km)"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600"
                />
                <input
                  type="date"
                  value={targetDateInput}
                  onChange={(e) => setTargetDateInput(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || !effectiveParentId}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              Add Goal
            </button>
          </div>
        </form>
      )}

      {lockedNoticeGoal && (
        <div
          onClick={closeLockedModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="locked-goal-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-slate-900/[0.08] bg-white/95 p-6 shadow-2xl sm:p-8 dark:border-white/[0.1] dark:bg-[#141220]/95"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 inset-x-0 mx-auto h-48 w-72 rounded-full bg-indigo-500/15 blur-3xl dark:bg-violet-500/20"
            />

            <button
              type="button"
              onClick={closeLockedModal}
              aria-label={t('common.close')}
              className="absolute top-4 end-4 rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-[#b4b4c8] dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative flex flex-col items-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 shadow-sm dark:border-violet-400/25 dark:bg-violet-500/15 dark:text-violet-300">
                <Lock className="h-7 w-7" />
              </div>

              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:border-violet-400/30 dark:bg-violet-500/20 dark:text-violet-100">
                <Crown className="h-3 w-3" />
                <span>{t('roadmap.lockedModal.proBadge')}</span>
              </span>

              <h2
                id="locked-goal-modal-title"
                className="mt-4 text-center text-xl font-bold tracking-tight text-slate-900 dark:text-white"
              >
                {t('roadmap.lockedModal.title', { title: lockedNoticeGoal.title })}
              </h2>

              <p className="mt-2 text-center text-sm leading-relaxed text-slate-600 dark:text-[#cfcfde]">
                {t('roadmap.lockedModal.subtitle')}
              </p>
            </div>

            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/90 p-4 dark:border-white/[0.12] dark:bg-white/[0.04]">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[#b4b4c8]">
                {t('roadmap.lockedModal.benefitsHeading')}
              </p>
              <ul className="mt-2.5 space-y-2 text-sm text-slate-700 dark:text-[#e4e4ee]">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-violet-300" />
                  <span>{t('roadmap.lockedModal.benefit1')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-violet-300" />
                  <span>{t('roadmap.lockedModal.benefit2')}</span>
                </li>
              </ul>
            </div>

            {!hasProPlan && showProComingSoon && (
              <div className="mt-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/80 px-4 py-3 text-center text-xs font-medium leading-relaxed text-indigo-900 dark:border-violet-400/25 dark:bg-violet-500/15 dark:text-violet-100">
                {t('roadmap.lockedModal.comingSoon')}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeLockedModal}
                className="rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-200 dark:border-white/[0.18] dark:bg-white/[0.08] dark:text-[#f4f4f8] dark:hover:bg-white/[0.14] cursor-pointer"
              >
                {t('roadmap.lockedModal.gotIt')}
              </button>

              {hasProPlan ? (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockGoal(lockedNoticeGoal.id);
                    closeLockedModal();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 dark:bg-violet-600 dark:hover:bg-violet-500 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t('roadmap.lockedModal.ctaUnlock')}</span>
                </button>
              ) : (
                !showProComingSoon && (
                  <button
                    type="button"
                    onClick={() => setShowProComingSoon(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 dark:bg-violet-600 dark:hover:bg-violet-500 cursor-pointer"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    <span>{t('roadmap.lockedModal.ctaPro')}</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">{t('roadmap.hierarchy')}</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {t('roadmap.horizons')}
        </span>
      </div>

      {orderedGoals.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title={t('roadmap.empty.title')}
          description={t('roadmap.empty.body')}
          primaryAction={{
            label: t('roadmap.empty.cta'),
            icon: Plus,
            onClick: () => setIsFormOpen(true),
          }}
        />
      ) : (
      <div className="relative space-y-3 border-s-2 border-slate-200/80 ps-4">
        {orderedGoals.map((goal) => {
          if (isGoalHidden(goal)) return null;

          const isLocked = goal.status === 'locked';
          const isCurrentFocus = goal.level === 'monthly' || goal.level === 'weekly';
          const isDeletable = goal.parentId !== null;
          const hasChildren = (childIdsByParent.get(goal.id)?.length ?? 0) > 0;
          const isCollapsed = collapsedGoalIds.has(goal.id);

          return (
            <div key={goal.id} className={INDENT_BY_LEVEL[goal.level]}>
              {isLocked ? (
                <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-slate-100/70 p-4 text-slate-500 transition hover:bg-slate-100">
                  <button
                    type="button"
                    onClick={() => setLockedNoticeGoal({ id: goal.id, title: goal.title })}
                    className="flex flex-1 items-center gap-3.5 text-left cursor-pointer"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200/80 text-slate-500">
                      <Lock className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">{goal.title}</p>
                      <p className="text-xs text-slate-500">{goal.timeframe}</p>
                    </div>
                  </button>
                  {isDeletable && (
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      title="Delete goal"
                      aria-label={`Delete ${goal.title}`}
                      className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white/70 p-1.5 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-sm font-bold text-slate-900">{goal.title}</h3>
                      {isCurrentFocus && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
                          • Active
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isDeletable && (
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(goal.id)}
                          title="Delete goal"
                          aria-label={`Delete ${goal.title}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {hasChildren && (
                        <button
                          type="button"
                          onClick={() => toggleGoalCollapse(goal.id)}
                          aria-expanded={!isCollapsed}
                          aria-label={isCollapsed ? t('roadmap.expandGoal') : t('roadmap.collapseGoal')}
                          title={isCollapsed ? t('roadmap.expandGoal') : t('roadmap.collapseGoal')}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition hover:bg-indigo-100 hover:text-indigo-700 dark:bg-violet-500/15 dark:text-violet-200 dark:hover:bg-violet-500/30 dark:hover:text-white cursor-pointer"
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isCollapsed ? '-rotate-90 rtl:rotate-90' : ''
                            }`}
                          />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-emerald-600">{goal.progress}%</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}
        </>
      )}
    </div>
  );
}
