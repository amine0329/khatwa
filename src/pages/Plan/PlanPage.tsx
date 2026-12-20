import { useState } from 'react';
import { Calendar, Plus, Sparkles, Lock, Search, X } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  TaskFilterBar,
  INITIAL_TASK_FILTERS,
  filterTasks,
  type TaskFilterState,
} from '../../components/ui/TaskFilterBar';
import { useI18n } from '../../i18n/useI18n';
import type { Goal, Task } from '../../types/khatwa';

interface PlanPageProps {
  goals: Goal[];
  tasks: Task[];
  onOpenQuickAdd: () => void;
  onAutoSplit: () => void;
  embedded?: boolean;
}

const DAYS: { key: Task['dayKey']; label: string; date: string; isToday?: boolean }[] = [
  { key: 'mon', label: 'Mon', date: 'Dec 7' },
  { key: 'tue', label: 'Tue', date: 'Dec 8', isToday: true },
  { key: 'wed', label: 'Wed', date: 'Dec 9' },
  { key: 'thu', label: 'Thu', date: 'Dec 10' },
  { key: 'fri', label: 'Fri', date: 'Dec 11' },
];

export function PlanPage({
  goals,
  tasks,
  onOpenQuickAdd,
  onAutoSplit,
  embedded = false,
}: PlanPageProps) {
  const { t } = useI18n();
  const [splitMode, setSplitMode] = useState<'month' | 'week'>('week');
  const [filters, setFilters] = useState<TaskFilterState>(INITIAL_TASK_FILTERS);
  const activeWeekGoal = goals.find((g) => g.level === 'weekly' && g.status === 'active');
  const activeMonthGoal = goals.find((g) => g.level === 'monthly' && g.status === 'active');
  const weeklyGoals = goals.filter((g) => g.level === 'weekly');
  const filteredTasks = filterTasks(tasks, filters, { goals });

  return (
    <div className="space-y-6">
      {!embedded && (
        <header>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t('plan.title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('plan.subtitle')}</p>
        </header>
      )}

      {goals.length === 0 && tasks.length === 0 && (
        <EmptyState
          icon={Calendar}
          title={t('plan.empty.title')}
          description={t('plan.empty.body')}
          primaryAction={{ label: t('today.addTask'), icon: Plus, onClick: onOpenQuickAdd }}
        />
      )}

      <div className="grid grid-cols-2 rounded-2xl border border-slate-200 bg-slate-100/80 p-1">
        <button
          onClick={() => setSplitMode('month')}
          className={`rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer ${
            splitMode === 'month'
              ? 'bg-white text-indigo-600 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t('plan.splitMonth')}
        </button>
        <button
          onClick={() => setSplitMode('week')}
          className={`rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer ${
            splitMode === 'week'
              ? 'bg-white text-indigo-600 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t('plan.splitWeek')}
        </button>
      </div>

      {splitMode === 'week' ? (
        <>
          {activeWeekGoal && (
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">{activeWeekGoal.timeframe}:</p>
                  <h2 className="mt-0.5 text-lg font-bold text-slate-900">{activeWeekGoal.title}</h2>
                </div>
                <button
                  onClick={onAutoSplit}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Auto-Split</span>
                </button>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${activeWeekGoal.progress}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-emerald-600">{activeWeekGoal.progress}%</span>
              </div>
            </section>
          )}

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Daily plan</h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                Dec 7-11
              </span>
            </div>

            {tasks.length > 0 && (
              <TaskFilterBar
                filters={filters}
                onChange={setFilters}
                totalCount={tasks.length}
                filteredCount={filteredTasks.length}
                goals={goals}
                compact
              />
            )}

            {tasks.length > 0 && filteredTasks.length === 0 ? (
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
            ) : (
            <div className="space-y-3">
              {DAYS.map((day) => {
                const dayTasks = filteredTasks.filter((t) => t.dayKey === day.key);
                return (
                  <div
                    key={day.key}
                    className={`rounded-2xl border bg-white p-4 shadow-2xs ${
                      day.isToday ? 'border-indigo-200' : 'border-slate-200/90'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-bold ${
                            day.isToday ? 'text-indigo-600' : 'text-slate-900'
                          }`}
                        >
                          {day.label}
                        </span>
                        <span className="text-xs text-slate-400">{day.date}</span>
                        {day.isToday && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600">
                            Today
                          </span>
                        )}
                      </div>

                      <button
                        onClick={onOpenQuickAdd}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add task</span>
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {dayTasks.map((task) => (
                        <span
                          key={task.id}
                          className={`rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 ${
                            task.completed ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {task.title}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </section>
        </>
      ) : (
        <section className="space-y-4">
          {activeMonthGoal && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">December Monthly Goal</p>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900">{activeMonthGoal.title}</h2>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${activeMonthGoal.progress}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-emerald-600">{activeMonthGoal.progress}%</span>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {weeklyGoals.map((week) => (
              <div
                key={week.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4"
              >
                <div className="flex items-center gap-3">
                  {week.status === 'locked' && <Lock className="h-4 w-4 text-slate-400" />}
                  <div>
                    <p className="text-sm font-bold text-slate-900">{week.title}</p>
                    <p className="text-xs text-slate-500">{week.timeframe}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    week.status === 'active'
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {week.status === 'active' ? 'Active' : 'Locked'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
