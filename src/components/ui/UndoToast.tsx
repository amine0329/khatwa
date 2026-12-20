import { Undo2, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';

interface UndoToastProps {
  toastId: number;
  message: string;
  durationMs: number;
  onUndo?: () => void;
  onDismiss: () => void;
}

export function UndoToast({ toastId, message, durationMs, onUndo, onDismiss }: UndoToastProps) {
  const { t } = useI18n();
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 overflow-hidden rounded-xl border border-slate-900/[0.08] bg-white/90 shadow-xl shadow-slate-900/10 backdrop-blur-xl dark:border-white/10 dark:bg-[#141220]/90 dark:shadow-black/40"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <p className="min-w-0 flex-1 text-xs font-semibold text-slate-800">{message}</p>
        {onUndo && (
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-violet-500/15 px-2.5 py-1 text-xs font-semibold text-violet-700 transition hover:bg-violet-500/25 dark:text-violet-200"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>{t('common.undo')}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('common.dismiss')}
          className="shrink-0 cursor-pointer rounded-md p-1 text-slate-400 transition hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {onUndo && (
        <div
          key={toastId}
          className="khatwa-toast-bar h-0.5 bg-gradient-to-r from-violet-500 to-indigo-500"
          style={{ animationDuration: `${durationMs}ms` }}
        />
      )}
    </div>
  );
}
