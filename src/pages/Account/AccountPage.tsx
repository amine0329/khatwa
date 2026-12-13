import {
  Flame,
  Lock,
  CornerUpRight,
  LogOut,
  CheckCircle2,
  TrendingUp,
  Clock,
  Smartphone,
  Download,
  Compass,
} from 'lucide-react';
import type { Goal, StreakState, Task } from '../../types/khatwa';

interface AccountPageProps {
  userName: string;
  userEmail?: string;
  goals: Goal[];
  tasks: Task[];
  streak: StreakState;
  justInTimeLockEnabled: boolean;
  smartRolloverEnabled: boolean;
  canInstallPwa: boolean;
  isPwaInstalled: boolean;
  onToggleJustInTimeLock: () => void;
  onToggleSmartRollover: () => void;
  onInstallPwa: () => void;
  onLaunchOnboarding: () => void;
  onSignOut: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'K';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AccountPage({
  userName,
  userEmail,
  goals,
  tasks,
  streak,
  justInTimeLockEnabled,
  smartRolloverEnabled,
  canInstallPwa,
  isPwaInstalled,
  onToggleJustInTimeLock,
  onToggleSmartRollover,
  onInstallPwa,
  onLaunchOnboarding,
  onSignOut,
}: AccountPageProps) {
  const initials = getInitials(userName);

  const activeAnnualGoal =
    goals.find((g) => g.level === 'annual' && g.status === 'active') ??
    goals.find((g) => g.level === 'annual');

  const activeWeeklyGoals = goals.filter(
    (g) => g.level === 'weekly' && g.status === 'active'
  );
  const weekPacePct =
    activeWeeklyGoals.length > 0
      ? Math.round(
          activeWeeklyGoals.reduce((sum, g) => sum + g.progress, 0) /
            activeWeeklyGoals.length
        )
      : 0;

  const tasksDone = tasks.filter((t) => t.completed).length;

  const dueUpToToday = tasks.filter(
    (t) => t.dayKey === 'mon' || t.dayKey === 'tue'
  );
  const completedUpToToday = dueUpToToday.filter((t) => t.completed).length;
  const onTimePct =
    dueUpToToday.length > 0
      ? Math.round((completedUpToToday / dueUpToToday.length) * 100)
      : tasks.length > 0
        ? Math.round((tasksDone / tasks.length) * 100)
        : 0;

  return (
    <div className="space-y-7">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Account</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your execution rhythm, stats, and planning rules.
        </p>
      </header>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-lg font-bold text-indigo-700">
            {initials}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{userName}</h2>
            <p className="text-xs font-medium text-slate-500">
              {activeAnnualGoal ? activeAnnualGoal.title : '2026 Annual Goal'}
              {userEmail ? ` • ${userEmail}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700">
            <Flame className="h-3.5 w-3.5 text-emerald-600" />
            <span>{streak.currentStreak}-Day Streak</span>
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
            Best: {streak.longestStreak}d
          </span>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Execution Stats</h2>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            Live
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Tasks Done</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{tasksDone}</p>
            <p className="mt-0.5 text-xs text-slate-500">of {tasks.length} scheduled</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Week Pace</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-600">{weekPacePct}%</p>
            <p className="mt-0.5 text-xs text-slate-500">active weekly progress</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>On-Time</span>
              <Clock className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-indigo-600">{onTimePct}%</p>
            <p className="mt-0.5 text-xs text-slate-500">through Today</p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Planning Engine</h2>

        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Just-in-Time Lock</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Lock future weekly and monthly periods until they start to keep focus on Today.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={justInTimeLockEnabled}
              aria-label="Toggle Just-in-Time Lock"
              onClick={onToggleJustInTimeLock}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                justInTimeLockEnabled ? 'bg-indigo-600' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                  justInTimeLockEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CornerUpRight className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Smart Rollover</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Automatically suggest moving incomplete Today tasks to tomorrow.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={smartRolloverEnabled}
              aria-label="Toggle Smart Rollover"
              onClick={onToggleSmartRollover}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                smartRolloverEnabled ? 'bg-indigo-600' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                  smartRolloverEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Compass className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Goal Setup Wizard</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Re-run the 4-step questionnaire to build a fresh goal hierarchy.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLaunchOnboarding}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
            >
              Setup Roadmap
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">App &amp; Device</h2>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Smartphone className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Install Khatwa App</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {isPwaInstalled
                  ? 'Running in standalone app mode.'
                  : canInstallPwa
                    ? 'Add Khatwa to your home screen or desktop for instant access.'
                    : 'Use your browser Share or Install menu to add Khatwa to your home screen.'}
              </p>
            </div>
          </div>

          {isPwaInstalled ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Installed</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onInstallPwa}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install Khatwa App</span>
            </button>
          )}
        </div>
      </section>

      <div className="pt-1">
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
