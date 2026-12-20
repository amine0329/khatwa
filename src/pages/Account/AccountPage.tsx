import {
  CheckCircle2,
  Clock,
  Flame,
  LogOut,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { Goal, StreakState, Task } from '../../types/khatwa';

interface AccountPageProps {
  userName: string;
  userEmail?: string;
  isGuest?: boolean;
  goals: Goal[];
  tasks: Task[];
  streak: StreakState;
  onOpenSettings: () => void;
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
  isGuest = false,
  goals,
  tasks,
  streak,
  onOpenSettings,
  onSignOut,
}: AccountPageProps) {
  const { t } = useI18n();
  const initials = getInitials(userName);

  const activeAnnualGoal =
    goals.find((g) => g.level === 'annual' && g.status === 'active') ??
    goals.find((g) => g.level === 'annual');

  const activeWeeklyGoals = goals.filter((g) => g.level === 'weekly' && g.status === 'active');
  const weekPacePct =
    activeWeeklyGoals.length > 0
      ? Math.round(
          activeWeeklyGoals.reduce((sum, g) => sum + g.progress, 0) / activeWeeklyGoals.length
        )
      : 0;

  const tasksDone = tasks.filter((t) => t.completed).length;
  const dueUpToToday = tasks.filter((t) => t.dayKey === 'mon' || t.dayKey === 'tue');
  const completedUpToToday = dueUpToToday.filter((t) => t.completed).length;
  const onTimePct =
    dueUpToToday.length > 0
      ? Math.round((completedUpToToday / dueUpToToday.length) * 100)
      : tasks.length > 0
        ? Math.round((tasksDone / tasks.length) * 100)
        : 0;

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t('account.title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('account.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
        >
          <Settings className="h-3.5 w-3.5" />
          <span>{t('account.openSettings')}</span>
        </button>
      </header>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-lg font-bold text-indigo-700 dark:bg-violet-500/20 dark:text-violet-200">
            {initials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">{userName}</h2>
              {isGuest && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  {t('account.guestBadge')}
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-slate-500">
              {activeAnnualGoal ? activeAnnualGoal.title : '2026'}
              {userEmail ? ` • ${userEmail}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700">
            <Flame className="h-3.5 w-3.5 text-emerald-600" />
            <span>{t('streak.label', { count: streak.currentStreak })}</span>
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
            {t('account.bestStreak', { count: streak.longestStreak })}
          </span>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">{t('account.section.stats')}</h2>
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
              <span>{t('account.stats.weekPace')}</span>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{weekPacePct}%</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>{t('account.stats.tasksDone')}</span>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{tasksDone}</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5 text-indigo-500" />
              <span>{t('account.stats.onTime')}</span>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-600">{onTimePct}%</p>
          </div>
        </div>
      </section>

      <div className="pt-1">
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
        >
          <LogOut className="h-4 w-4 rtl:-scale-x-100" />
          <span>{t('account.signOut')}</span>
        </button>
      </div>
    </div>
  );
}
