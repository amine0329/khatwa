import { Check, Pause, Play, Plus, Timer, X } from 'lucide-react';
import { formatClock, type FocusSession } from '../../hooks/useFocusTimer';
import { useI18n } from '../../i18n/useI18n';

interface FocusTimerBarProps {
  session: FocusSession;
  remainingSec: number;
  onPause: () => void;
  onResume: () => void;
  onAddFive: () => void;
  onStop: () => void;
  onMarkDone: () => void;
}

export function FocusTimerBar({
  session,
  remainingSec,
  onPause,
  onResume,
  onAddFive,
  onStop,
  onMarkDone,
}: FocusTimerBarProps) {
  const { t } = useI18n();
  const elapsed = Math.min(100, Math.max(0, ((session.totalSec - remainingSec) / session.totalSec) * 100));
  const isDone = session.status === 'done';

  const iconBtn =
    'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-900/[0.08] text-slate-600 transition hover:bg-slate-900/[0.05] hover:text-slate-900 dark:border-white/10 dark:hover:bg-white/[0.08]';

  return (
    <div
      role="timer"
      aria-live="off"
      className="fixed start-4 end-4 bottom-20 z-40 overflow-hidden rounded-2xl border border-slate-900/[0.08] bg-white/90 p-3.5 shadow-xl shadow-violet-500/10 backdrop-blur-xl md:start-auto md:end-8 md:bottom-6 md:w-[22rem] dark:border-white/10 dark:bg-[#141220]/90 dark:shadow-black/40"
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isDone
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
          }`}
        >
          {isDone ? <Check className="h-5 w-5" /> : <Timer className="h-5 w-5" />}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-slate-500">
            {isDone ? t('focus.done') : session.status === 'paused' ? t('focus.paused') : t('focus.focusing')}
          </p>
          <p className="truncate text-sm font-semibold text-slate-900">{session.title}</p>
        </div>

        <p className="text-xl font-bold tabular-nums text-slate-900">{formatClock(remainingSec)}</p>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            isDone ? 'bg-emerald-500' : 'bg-gradient-to-r from-violet-500 to-indigo-500'
          }`}
          style={{ width: `${elapsed}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {!isDone &&
            (session.status === 'running' ? (
              <button type="button" onClick={onPause} aria-label={t('focus.pause')} title={t('focus.pause')} className={iconBtn}>
                <Pause className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" onClick={onResume} aria-label={t('focus.resume')} title={t('focus.resume')} className={iconBtn}>
                <Play className="h-4 w-4" />
              </button>
            ))}
          <button type="button" onClick={onAddFive} aria-label={t('focus.addFive')} title={t('focus.addFive')} className={`${iconBtn} w-auto gap-1 px-2 text-xs font-semibold`}>
            <Plus className="h-3.5 w-3.5" />
            {t('focus.addFiveLabel')}
          </button>
          <button type="button" onClick={onStop} aria-label={t('focus.stop')} title={t('focus.stop')} className={iconBtn}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onMarkDone}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500/90 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
        >
          <Check className="h-3.5 w-3.5" />
          <span>{t('focus.markDone')}</span>
        </button>
      </div>
    </div>
  );
}
