import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { Goal, LifeArea, Project, Task, TaskPriority } from '../../types/khatwa';

export type TaskStatusFilter = 'all' | 'active' | 'completed';
export type TaskPriorityFilter = 'all' | Exclude<TaskPriority, 'none'>;

export interface TaskFilterState {
  query: string;
  status: TaskStatusFilter;
  priority: TaskPriorityFilter;
  goalId: string;
  projectId: string;
  lifeAreaId: string;
}

export const INITIAL_TASK_FILTERS: TaskFilterState = {
  query: '',
  status: 'all',
  priority: 'all',
  goalId: 'all',
  projectId: 'all',
  lifeAreaId: 'all',
};

export function hasActiveTaskFilters(filters: TaskFilterState): boolean {
  return (
    filters.query.trim() !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.goalId !== 'all' ||
    filters.projectId !== 'all' ||
    filters.lifeAreaId !== 'all'
  );
}

interface FilterTasksContext {
  goals: Goal[];
  projects?: Project[];
}

/**
 * Client-side task filtering using only fields defined on Task, Goal, and Project.
 */
export function filterTasks(
  tasks: Task[],
  filters: TaskFilterState,
  { goals, projects = [] }: FilterTasksContext
): Task[] {
  const normalizedQuery = filters.query.trim().toLowerCase();
  const goalMap = new Map(goals.map((g) => [g.id, g]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  return tasks.filter((task) => {
    if (filters.status === 'active' && task.completed) return false;
    if (filters.status === 'completed' && !task.completed) return false;

    if (filters.priority !== 'all' && task.priority !== filters.priority) {
      return false;
    }

    if (filters.goalId !== 'all' && task.goalId !== filters.goalId) {
      return false;
    }

    if (filters.projectId !== 'all' && task.projectId !== filters.projectId) {
      return false;
    }

    const linkedGoal = goalMap.get(task.goalId);
    const linkedProject = task.projectId ? projectMap.get(task.projectId) : undefined;

    if (filters.lifeAreaId !== 'all') {
      const taskLifeAreaId = linkedProject?.lifeAreaId ?? linkedGoal?.lifeAreaId;
      if (taskLifeAreaId !== filters.lifeAreaId) return false;
    }

    if (normalizedQuery) {
      const titleMatch = task.title.toLowerCase().includes(normalizedQuery);
      const descMatch = task.description?.toLowerCase().includes(normalizedQuery) ?? false;
      const goalMatch = linkedGoal?.title.toLowerCase().includes(normalizedQuery) ?? false;
      if (!titleMatch && !descMatch && !goalMatch) return false;
    }

    return true;
  });
}

interface TaskFilterBarProps {
  filters: TaskFilterState;
  onChange: (next: TaskFilterState) => void;
  totalCount: number;
  filteredCount: number;
  goals: Goal[];
  projects?: Project[];
  lifeAreas?: LifeArea[];
  compact?: boolean;
}

export function TaskFilterBar({
  filters,
  onChange,
  totalCount,
  filteredCount,
  goals,
  projects = [],
  lifeAreas = [],
  compact = false,
}: TaskFilterBarProps) {
  const { t } = useI18n();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const isFiltered = hasActiveTaskFilters(filters);
  const activeDropdownCount =
    (filters.status !== 'all' ? 1 : 0) +
    (filters.priority !== 'all' ? 1 : 0) +
    (filters.goalId !== 'all' ? 1 : 0) +
    (filters.projectId !== 'all' ? 1 : 0) +
    (filters.lifeAreaId !== 'all' ? 1 : 0);

  const statusOptions: { value: TaskStatusFilter; label: string }[] = [
    { value: 'all', label: t('filters.status.all') },
    { value: 'active', label: t('filters.status.active') },
    { value: 'completed', label: t('filters.status.completed') },
  ];

  const selectClass =
    'rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-400 dark:border-white/10 dark:bg-[#141220]/75 dark:text-slate-200 dark:focus:border-violet-400/50 cursor-pointer';

  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white/80 backdrop-blur-md shadow-2xs dark:border-white/10 dark:bg-[#141220]/75 ${
        compact ? 'p-3 space-y-2.5' : 'p-3.5 space-y-3'
      }`}
    >
      {/* Search row */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder={t('filters.searchPlaceholder')}
            aria-label={t('filters.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-200/90 bg-white/90 py-2 ps-9 pe-9 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-400/50 dark:focus:ring-violet-500/20 text-start"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, query: '' })}
              aria-label={t('filters.clearSearch')}
              className="absolute top-1/2 end-2.5 -translate-y-1/2 rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Mobile filter toggle */}
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
          aria-expanded={mobileFiltersOpen}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition md:hidden cursor-pointer ${
            mobileFiltersOpen || activeDropdownCount > 0
              ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-violet-400/40 dark:bg-violet-500/20 dark:text-violet-200'
              : 'border-slate-200/90 bg-white/80 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{t('filters.toggle')}</span>
          {activeDropdownCount > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white dark:bg-violet-500">
              {activeDropdownCount}
            </span>
          )}
        </button>

        {/* Subtle matching count + Clear filters (desktop inline) */}
        <div className="hidden items-center gap-2 md:flex">
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tabular-nums">
            {t('filters.matching', { shown: filteredCount, total: totalCount })}
          </span>
          {isFiltered && (
            <button
              type="button"
              onClick={() => onChange(INITIAL_TASK_FILTERS)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
            >
              <X className="h-3 w-3" />
              <span>{t('filters.clear')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter chips & dropdowns */}
      <div
        className={`${
          mobileFiltersOpen ? 'flex' : 'hidden'
        } flex-wrap items-center justify-between gap-2 md:flex`}
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Status pills */}
          <div
            role="group"
            aria-label={t('filters.status')}
            className="inline-flex items-center rounded-xl border border-slate-200/90 bg-slate-100/70 p-0.5 dark:border-white/10 dark:bg-white/[0.04]"
          >
            {statusOptions.map((option) => {
              const active = filters.status === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onChange({ ...filters, status: option.value })}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-2xs dark:bg-violet-500/30 dark:text-violet-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Priority filter */}
          <select
            aria-label={t('filters.priority')}
            value={filters.priority}
            onChange={(e) =>
              onChange({ ...filters, priority: e.target.value as TaskPriorityFilter })
            }
            className={selectClass}
          >
            <option value="all">{t('filters.priority.all')}</option>
            <option value="high">{t('filters.priority.high')}</option>
            <option value="medium">{t('filters.priority.medium')}</option>
            <option value="low">{t('filters.priority.low')}</option>
          </select>

          {/* Goal filter */}
          {goals.length > 0 && (
            <select
              aria-label={t('filters.goal')}
              value={filters.goalId}
              onChange={(e) => onChange({ ...filters, goalId: e.target.value })}
              className={`${selectClass} max-w-44`}
            >
              <option value="all">{t('filters.goal.all')}</option>
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.shortLabel || goal.title}
                </option>
              ))}
            </select>
          )}

          {/* Life Area filter */}
          {lifeAreas.length > 0 && (
            <select
              aria-label={t('filters.lifeArea')}
              value={filters.lifeAreaId}
              onChange={(e) => onChange({ ...filters, lifeAreaId: e.target.value })}
              className={`${selectClass} max-w-40`}
            >
              <option value="all">{t('filters.lifeArea.all')}</option>
              {lifeAreas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </select>
          )}

          {/* Project filter */}
          {projects.length > 0 && (
            <select
              aria-label={t('filters.project')}
              value={filters.projectId}
              onChange={(e) => onChange({ ...filters, projectId: e.target.value })}
              className={`${selectClass} max-w-40`}
            >
              <option value="all">{t('filters.project.all')}</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Mobile matching count + clear */}
        <div className="flex w-full items-center justify-between pt-1 md:hidden">
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tabular-nums">
            {t('filters.matching', { shown: filteredCount, total: totalCount })}
          </span>
          {isFiltered && (
            <button
              type="button"
              onClick={() => onChange(INITIAL_TASK_FILTERS)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 cursor-pointer"
            >
              <X className="h-3 w-3" />
              <span>{t('filters.clear')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
