import {
  Link2,
  ArrowRight,
  Check,
  CornerUpRight,
  Plus,
  Trash2,
  Sparkles,
  Flame,
} from 'lucide-react';
import type { Goal, StreakState, Task } from '../../types/khatwa';

interface TodayPageProps {
  tasks: Task[];
  goals: Goal[];
  streak: StreakState;
  smartRolloverEnabled: boolean;
  onToggleTask: (taskId: string) => void;
  onCompleteDay: (taskIds: string[]) => void;
  onRolloverTask: (taskId: string) => void;
  onRolloverRemaining: (taskIds: string[]) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenQuickAdd: () => void;
  onNavigateToRoadmap: () => void;
}

export function TodayPage({
  tasks,
  goals,
  streak,
  smartRolloverEnabled,
  onToggleTask,
  onCompleteDay,
  onRolloverTask,
  onRolloverRemaining,
  onDeleteTask,
  onOpenQuickAdd,
  onNavigateToRoadmap,
}: TodayPageProps) {
  const activeHorizons = goals.filter((g) => g.status === 'active').slice(0, 4);
  const todayTasks = tasks.filter((t) => t.dayKey === 'tue');
  const incompleteTodayTasks = todayTasks.filter((t) => !t.completed);
  const isDayComplete =
    todayTasks.length > 0 && todayTasks.every((t) => t.completed);

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Today</h1>
          <p className="mt-1 text-sm text-slate-500">Small steps toward the bigger picture.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            title={`Longest streak: ${streak.longestStreak} days`}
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
            <span>{streak.currentStreak}-Day Streak</span>
          </span>
          <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            TUE, DEC 8
          </span>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Link2 className="h-4 w-4 text-indigo-600" />
            <span>Goal Thread</span>
          </div>
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            4 HORIZONS
          </span>
        </div>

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
                  <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 sm:block" />
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900">Today's Focus</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {todayTasks.length} tasks
            </span>
          </div>

          <button
            onClick={() =>
              onCompleteDay(incompleteTodayTasks.map((t) => t.id))
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Complete Day</span>
          </button>
        </div>

        {isDayComplete && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-950">
                  Daily Momentum Complete!
                </p>
                <p className="text-xs text-emerald-800">
                  All of today&apos;s steps are done and rolled up into your goal thread.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onNavigateToRoadmap}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 cursor-pointer"
            >
              <span>View Roadmap</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="space-y-2.5">
          {todayTasks.length === 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/80 p-5">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  No steps scheduled for Today yet
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Add one small action linked to your active weekly goal.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Task</span>
              </button>
            </div>
          )}
          {todayTasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300"
            >
              <button
                onClick={() => onToggleTask(task.id)}
                className="flex flex-1 items-start gap-3.5 text-left cursor-pointer"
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
                <div>
                  <p
                    className={`text-sm font-semibold ${
                      task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {task.title}
                  </p>
                  <span className="mt-1.5 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                    {task.tag}
                  </span>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-2">
                {!task.completed && (
                  <button
                    onClick={() => onRolloverTask(task.id)}
                    title="Move to tomorrow"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                  >
                    <CornerUpRight className="h-3.5 w-3.5 text-slate-400" />
                    <span>Rollover</span>
                  </button>
                )}
                <button
                  onClick={() => onDeleteTask(task.id)}
                  title="Delete task"
                  aria-label={`Delete ${task.title}`}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {smartRolloverEnabled && incompleteTodayTasks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/50 px-4 py-3 text-xs text-indigo-950">
            <div className="flex items-center gap-2">
              <CornerUpRight className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                <strong>Smart Rollover:</strong> {incompleteTodayTasks.length} unfinished{' '}
                {incompleteTodayTasks.length === 1 ? 'task' : 'tasks'} remaining today.
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onRolloverRemaining(incompleteTodayTasks.map((t) => t.id))
              }
              className="rounded-lg bg-white px-3 py-1.5 font-semibold text-indigo-600 border border-indigo-200 transition hover:bg-indigo-50 cursor-pointer"
            >
              Rollover to Tomorrow
            </button>
          </div>
        )}
      </section>

      <button
        onClick={onOpenQuickAdd}
        className="fixed bottom-20 right-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg transition hover:bg-indigo-700 md:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
}
