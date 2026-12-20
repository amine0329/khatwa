import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ClipboardCheck, Copy } from 'lucide-react';
import { calculateWeeklyReview } from '../../features/insights/weeklyReview';
import { useKhatwaSettings } from '../../hooks/useKhatwaSettings';
import { useI18n } from '../../i18n/useI18n';
import type { Goal, LifeArea, Task } from '../../types/khatwa';

interface WeeklyReviewCardProps {
  tasks: Task[];
  goals: Goal[];
  lifeAreas: LifeArea[];
}

export function WeeklyReviewCard({
  tasks,
  goals,
  lifeAreas,
}: WeeklyReviewCardProps) {
  const { t, locale } = useI18n();
  const { settings } = useKhatwaSettings();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const review = useMemo(
    () =>
      calculateWeeklyReview({
        tasks,
        goals,
        lifeAreas,
        weeklyReviewDay: settings.weeklyReviewDay,
        weekStart: settings.weekStart,
      }),
    [tasks, goals, lifeAreas, settings.weeklyReviewDay, settings.weekStart]
  );

  const formattedNextReviewDate = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }).format(review.nextReviewDate),
    [locale, review.nextReviewDate]
  );

  const handleCopySummary = async () => {
    const lines = [
      t('insights.weeklyReview.summaryHeader'),
      t('insights.weeklyReview.summaryCompletion', {
        rate: review.completionRate,
        done: review.completedTasks,
        total: review.totalTasks,
        remaining: review.remainingTasks,
      }),
      t('insights.weeklyReview.summaryTopArea', {
        name: review.topLifeArea ? review.topLifeArea.name : '—',
      }),
      review.hasDurationData
        ? t('insights.weeklyReview.summaryTime', {
            done: review.completedMinutes,
            planned: review.plannedMinutes,
          })
        : t('insights.weeklyReview.summaryGoalPace', {
            pace: review.activeGoalsAvgProgress ?? 0,
          }),
    ];

    try {
      if (!navigator.clipboard?.writeText) return;
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Clipboard access may be blocked in restricted contexts
    }
  };

  return (
    <section
      aria-label={t('insights.weeklyReview.title')}
      className="rounded-2xl border border-slate-900/[0.08] bg-white/80 p-5 shadow-2xs backdrop-blur-md dark:border-white/[0.08] dark:bg-[#141220]/75"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 text-start">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-violet-500/15 dark:text-violet-300">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('insights.weeklyReview.title')}
              </h2>
              <span
                className={
                  review.isReviewDay
                    ? 'inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300'
                    : 'inline-flex items-center rounded-full border border-slate-200/80 bg-slate-100/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-slate-300'
                }
              >
                {review.isReviewDay
                  ? t('insights.weeklyReview.reviewToday')
                  : t('insights.weeklyReview.nextReview', {
                      date: formattedNextReviewDate,
                    })}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t('insights.weeklyReview.subtitle')}
            </p>
          </div>
        </div>

        {!review.isEmpty && (
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-slate-200 dark:hover:bg-white/[0.1] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-700 dark:text-emerald-300">
                  {t('insights.weeklyReview.copied')}
                </span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>{t('insights.weeklyReview.copy')}</span>
              </>
            )}
          </button>
        )}
      </div>

      {review.isEmpty ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200/90 bg-slate-50/70 px-4 py-3 text-start dark:border-white/[0.1] dark:bg-white/[0.03]">
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {t('insights.weeklyReview.emptyTitle')}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t('insights.weeklyReview.emptyBody')}
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {/* Completion Rate */}
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 text-start dark:border-white/[0.06] dark:bg-white/[0.03]">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t('insights.weeklyReview.completionRate')}
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {review.completionRate}%
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-violet-500 transition-all duration-300"
                style={{ width: `${review.completionRate}%` }}
              />
            </div>
          </div>

          {/* Tasks Done */}
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 text-start dark:border-white/[0.06] dark:bg-white/[0.03]">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t('insights.weeklyReview.tasksDone')}
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {review.completedTasks}
              <span className="text-sm font-medium text-slate-400 dark:text-slate-500">
                /{review.totalTasks}
              </span>
            </p>
            <p className="mt-1 text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {t('insights.weeklyReview.remaining', {
                count: review.remainingTasks,
              })}
            </p>
          </div>

          {/* Top Life Area */}
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 text-start dark:border-white/[0.06] dark:bg-white/[0.03]">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t('insights.weeklyReview.topArea')}
            </p>
            <p className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">
              {review.topLifeArea ? review.topLifeArea.name : '—'}
            </p>
            {review.topLifeArea && review.topLifeArea.completedCount > 0 && (
              <p className="mt-1 text-[11px] font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                {review.topLifeArea.completedCount}
              </p>
            )}
          </div>

          {/* Focused / Planned Time OR Weekly Goal Pace */}
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 text-start dark:border-white/[0.06] dark:bg-white/[0.03]">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {review.hasDurationData
                ? t('insights.weeklyReview.focusedTime')
                : t('insights.weeklyReview.goalPace')}
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-indigo-600 dark:text-violet-300">
              {review.hasDurationData
                ? t('insights.weeklyReview.minutesValue', {
                    done: review.completedMinutes,
                    planned: review.plannedMinutes,
                  })
                : review.activeGoalsAvgProgress !== null
                  ? `${review.activeGoalsAvgProgress}%`
                  : '—'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
