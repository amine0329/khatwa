import { useState } from 'react';
import {
  Link2,
  ArrowRight,
  Check,
  CornerUpRight,
  Plus,
  Trash2,
  Sparkles,
  Flame,
  Clock,
  Timer,
  Flag,
  FolderKanban,
  Repeat,
  Bell,
  Search,
  X,
} from 'lucide-react';
import { TaskComposer } from '../../components/TaskComposer';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  TaskFilterBar,
  INITIAL_TASK_FILTERS,
  filterTasks,
  type TaskFilterState,
} from '../../components/ui/TaskFilterBar';
import { useI18n } from '../../i18n/useI18n';
import {
  formatDurationMinutes,
  formatShortIsoDate,
  getPriorityMeta,
} from '../../utils/taskFormatting';
import type {
  Goal,
  LifeArea,
  NewTaskInput,
  Project,
  StreakState,
  Task,
} from '../../types/khatwa';

interface TodayPageProps {
  tasks: Task[];
  goals: Goal[];
  projects?: Project[];
  lifeAreas?: LifeArea[];
  streak: StreakState;
  smartRolloverEnabled: boolean;
  onToggleTask: (taskId: string) => void;
  onCompleteDay: (taskIds: string[]) => void;
  onRolloverTask: (taskId: string) => void;
  onRolloverRemaining: (taskIds: string[]) => void;
  onDeleteTask: (taskId: string) => void;
  onAddTask: (input: NewTaskInput) => void;
  onOpenQuickAdd: () => void;
  onNavigateToRoadmap: () => void;
  onStartFocus?: (task: Task) => void;
  focusTaskId?: string | null;
}

export function TodayPage({
  tasks,
  goals,
  projects = [],
  lifeAreas = [],
  streak,
  smartRolloverEnabled,
  onToggleTask,
  onCompleteDay,
  onRolloverTask,
  onRolloverRemaining,
  onDeleteTask,
  onAddTask,
  onOpenQuickAdd,
  onNavigateToRoadmap,
  onStartFocus,
  focusTaskId = null,
}: TodayPageProps) {
  const { t, lang } = useI18n();
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [filters, setFilters] = useState<TaskFilterState>(INITIAL_TASK_FILTERS);
  const dateLocale =
    lang === 'ar'
      ? 'ar-u-ca-gregory-nu-latn'
      : lang === 'fr'
        ? 'fr-FR'
        : 'en-US';
  const formattedTodayDate = new Intl.DateTimeFormat(dateLocale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date());
  const activeHorizons = goals.filter((g) => g.status === 'active').slice(0, 4);
  const todayTasks = tasks.filter((t) => t.dayKey === 'tue');
  const incompleteTodayTasks = todayTasks.filter((t) => !t.completed);
  const filteredTodayTasks = filterTasks(todayTasks, filters, { goals, projects });
  const isDayComplete =
    todayTasks.length > 0 && todayTasks.every((t) => t.completed);

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t('today.title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('today.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            title={t('streak.longest', { count: streak.longestStreak })}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              streak.currentStreak > 0
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                streak.currentStreak > 0 ? 'text-emerald-600' : 'text-slate-400'
              }`}
            />
            <span>{t('streak.label', { count: streak.currentStreak })}</span>
          </span>
          <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            {formattedTodayDate}
          </span>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Link2 className="h-4 w-4 text-indigo-600" />
            <span>{t('today.goalThread')}</span>
          </div>
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            {t('today.horizons')}
          </span>
        </div>

        {activeHorizons.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              compact
              icon={Link2}
              title={t('today.noGoals.title')}
              description={t('today.noGoals.body')}
              primaryAction={{ label: t('today.noGoals.cta'), onClick: onNavigateToRoadmap }}
            />
          </div>
        ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {activeHorizons.map((horizon, idx) => {
            const isCurrentWeek = horizon.level === 'weekly';
            return (
              <div key={horizon.id} className="flex items-center gap-2">
                <div
                  className={`flex-1 rounded-xl border p-3 transition ${
                    isCurrentWeek
                      ? 'border-indigo-200 bg-indigo-50/40'
                      : 'border-slate-200/80 bg-slate-50/40'
                  }`}
                >
                  <p
                    dir="auto"
                    className={`text-xs font-medium ${
                      isCurrentWeek ? 'text-indigo-600 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {horizon.shortLabel}
                  </p>
                  <p className="mt-1 text-lg font-bold text-emerald-600">{horizon.progress}%</p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${horizon.progress}%` }}
                    />
                  </div>
                </div>
                {idx < activeHorizons.length - 1 && (
                  <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 sm:block rtl:-scale-x-100" />
                )}
              </div>
            );
          })}
        </div>
        )}
      </section>

      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900">{t('today.focus')}</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {t('today.tasksCount', { count: todayTasks.length })}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsComposerOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t('today.addTask')}</span>
            </button>

            <button
              onClick={() =>
                onCompleteDay(incompleteTodayTasks.map((t) => t.id))
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{t('today.completeDay')}</span>
            </button>
          </div>
        </div>

        {isComposerOpen && (
          <TaskComposer
            goals={goals.filter((g) => g.status === 'active')}
            projects={projects}
            lifeAreas={lifeAreas}
            defaultToToday={true}
            autoFocus={true}
            onSubmit={(input) => {
              onAddTask(input);
              setIsComposerOpen(false);
            }}
            onCancel={() => setIsComposerOpen(false)}
          />
        )}

        {isDayComplete && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-950">
                  {t('today.momentum.title')}
                </p>
                <p className="text-xs text-emerald-800">
                  {t('today.momentum.body')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onNavigateToRoadmap}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 cursor-pointer"
            >
              <span>{t('today.viewRoadmap')}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
            </button>
          </div>
        )}

        {todayTasks.length > 0 && (
          <TaskFilterBar
            filters={filters}
            onChange={setFilters}
            totalCount={todayTasks.length}
            filteredCount={filteredTodayTasks.length}
            goals={goals}
            projects={projects}
            lifeAreas={lifeAreas}
            compact
          />
        )}

        <div className="space-y-2.5">
          {todayTasks.length === 0 && !isComposerOpen && (
            <EmptyState
              icon={Sparkles}
              title={t('today.empty.title')}
              description={t('today.empty.body')}
              primaryAction={{
                label: t('today.addTask'),
                icon: Plus,
                onClick: () => setIsComposerOpen(true),
              }}
            />
          )}
          {todayTasks.length > 0 && filteredTodayTasks.length === 0 && (
            <EmptyState
              icon={Search}
              title={t('filters.noMatch.title')}
              description={t('filters.noMatch.body')}
              primaryAction={{
                label: t('filters.clear'),
                icon: X,
                onClick: () => setFilters(INITIAL_TASK_FILTERS),
              }}
            />
          )}
          {filteredTodayTasks.map((task) => {
            const hasPriority = task.priority && task.priority !== 'none';
            const priorityMeta = getPriorityMeta(task.priority);
            const linkedProject = task.projectId
              ? projects.find((p) => p.id === task.projectId)
              : undefined;

            return (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300"
              >
                <button
                  onClick={() => onToggleTask(task.id)}
                  className="flex flex-1 items-start gap-3.5 text-start cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      task.completed
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {task.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      dir="auto"
                      className={`text-sm font-semibold ${
                        task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p dir="auto" className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {task.tag}
                      </span>

                      {linkedProject && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200/80 bg-indigo-50/70 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                          <FolderKanban className="h-3 w-3" />
                          <span dir="auto">{linkedProject.title}</span>
                        </span>
                      )}

                      {task.scheduledTime && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          <Clock className="h-3 w-3 text-indigo-500" />
                          <span>{task.scheduledTime}</span>
                        </span>
                      )}

                      {task.durationMinutes && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          <Timer className="h-3 w-3 text-emerald-600" />
                          <span>{formatDurationMinutes(task.durationMinutes)}</span>
                        </span>
                      )}

                      {hasPriority && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${priorityMeta.badgeClass}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${priorityMeta.dotClass}`}
                          />
                          <span>
                            {task.priority === 'high' ||
                            task.priority === 'medium' ||
                            task.priority === 'low'
                              ? t(`filters.priority.${task.priority}`)
                              : priorityMeta.label}
                          </span>
                        </span>
                      )}

                      {task.deadline && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-rose-200/80 bg-rose-50/70 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                          <Flag className="h-3 w-3" />
                          <span>{t('today.dueDate', { date: formatShortIsoDate(task.deadline) })}</span>
                        </span>
                      )}

                      {task.tags?.map((extraTag) => (
                        <span
                          key={extraTag}
                          className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700"
                        >
                          {extraTag}
                        </span>
                      ))}

                      {task.reminder && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                          <Bell className="h-3 w-3" />
                          <span>{task.reminder}</span>
                        </span>
                      )}

                      {task.recurrence && task.recurrence !== 'none' && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                          <Repeat className="h-3 w-3" />
                          <span>{t(`recurrence.${task.recurrence}`)}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-2">
                  {!task.completed && onStartFocus && (
                    <button
                      type="button"
                      onClick={() => onStartFocus(task)}
                      title={
                        task.durationMinutes
                          ? t('today.focusFor', { duration: formatDurationMinutes(task.durationMinutes) })
                          : t('today.focusDefault')
                      }
                      aria-label={t('today.focusAria', { title: task.title })}
                      className={`inline-flex items-center justify-center rounded-xl border p-2 transition cursor-pointer ${
                        focusTaskId === task.id
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:border-violet-400/40 dark:bg-violet-500/20 dark:text-violet-200'
                          : 'border-slate-200 text-slate-400 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600'
                      }`}
                    >
                      <Timer className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {!task.completed && (
                    <button
                      onClick={() => onRolloverTask(task.id)}
                      title={t('today.rolloverTitle')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                    >
                      <CornerUpRight className="h-3.5 w-3.5 text-slate-400 rtl:-scale-x-100" />
                      <span>{t('today.rollover')}</span>
                    </button>
                  )}
                  <button
                    onClick={() => onDeleteTask(task.id)}
                    title={t('today.deleteTitle')}
                    aria-label={t('today.deleteAria', { title: task.title })}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {smartRolloverEnabled && incompleteTodayTasks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/50 px-4 py-3 text-xs text-indigo-950">
            <div className="flex items-center gap-2">
              <CornerUpRight className="h-4 w-4 shrink-0 text-indigo-600 rtl:-scale-x-100" />
              <span>
                {t('today.smartRollover.body', { count: incompleteTodayTasks.length })}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onRolloverRemaining(incompleteTodayTasks.map((t) => t.id))
              }
              className="rounded-lg bg-white px-3 py-1.5 font-semibold text-indigo-600 border border-indigo-200 transition hover:bg-indigo-50 cursor-pointer"
            >
              {t('today.rollover')}
            </button>
          </div>
        )}
      </section>

      <button
        onClick={onOpenQuickAdd}
        aria-label={t('nav.quickAdd')}
        className="fixed bottom-20 end-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg transition hover:bg-indigo-700 md:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
}
