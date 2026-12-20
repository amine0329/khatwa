import { useEffect, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import type { Task } from '../../types/khatwa';

interface FocusTimerModalProps {
  task: Task | null;
  onClose: () => void;
  onMarkDone: (taskId: string) => void;
}

const PRESET_MINUTES = [15, 25, 45];

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusTimerModal({
  task,
  onClose,
  onMarkDone,
}: FocusTimerModalProps) {
  const defaultMinutes =
    task?.durationMinutes && task.durationMinutes > 0 ? task.durationMinutes : 25;

  const [selectedMinutes, setSelectedMinutes] = useState(defaultMinutes);
  const [secondsLeft, setSecondsLeft] = useState(defaultMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!task) return;
    const mins =
      task.durationMinutes && task.durationMinutes > 0 ? task.durationMinutes : 25;
    setSelectedMinutes(mins);
    setSecondsLeft(mins * 60);
    setIsRunning(false);
  }, [task]);

  useEffect(() => {
    if (!task) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [task, onClose]);

  useEffect(() => {
    if (!isRunning || !task) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, task]);

  if (!task) return null;

  const totalSeconds = Math.max(1, selectedMinutes * 60);
  const progressPct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);

  const handleSelectPreset = (minutes: number) => {
    setIsRunning(false);
    setSelectedMinutes(minutes);
    setSecondsLeft(minutes * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(selectedMinutes * 60);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="focus-timer-title"
        className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-[#141220]/95"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-violet-500/20 dark:text-violet-200">
              <Timer className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Focus Session
              </p>
              <h2
                id="focus-timer-title"
                className="truncate text-sm font-bold text-slate-900 dark:text-white"
              >
                {task.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close focus timer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex flex-col items-center">
          <div className="text-5xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {formatClock(secondsLeft)}
          </div>
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            {secondsLeft === 0
              ? 'Session complete — great focus!'
              : isRunning
                ? 'Stay with this one step'
                : `${selectedMinutes} min target`}
          </p>

          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center gap-2">
          {PRESET_MINUTES.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => handleSelectPreset(mins)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedMinutes === mins
                  ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200 dark:bg-violet-500/25 dark:text-violet-100 dark:ring-violet-400/40'
                  : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/[0.06]'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (secondsLeft === 0) {
                  setSecondsLeft(selectedMinutes * 60);
                }
                setIsRunning((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:from-violet-500 hover:to-indigo-500 cursor-pointer"
            >
              {isRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>{secondsLeft === 0 ? 'Restart' : 'Start'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset timer"
              title="Reset timer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onMarkDone(task.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Mark Done</span>
          </button>
        </div>
      </div>
    </div>
  );
}
