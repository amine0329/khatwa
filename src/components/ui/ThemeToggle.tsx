import { Moon, Sun } from 'lucide-react';
import type { Theme } from '../../hooks/useTheme';
import { useI18n } from '../../i18n/useI18n';

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
  className?: string;
  variant?: 'icon' | 'pill';
}

export function ThemeToggle({
  theme,
  onToggle,
  className = '',
  variant = 'icon',
}: ThemeToggleProps) {
  const { t } = useI18n();
  const isDark = theme === 'dark';

  if (variant === 'pill') {
    const optionBase =
      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer';

    return (
      <div
        role="group"
        aria-label={t('theme.group')}
        className={[
          'inline-flex items-center gap-1 rounded-full border p-1 backdrop-blur-md transition-colors',
          isDark
            ? 'border-white/10 bg-[#141220]/80'
            : 'border-slate-900/[0.08] bg-white/80 shadow-sm',
          className,
        ].join(' ')}
      >
        <button
          type="button"
          onClick={() => {
            if (isDark) onToggle();
          }}
          aria-pressed={!isDark}
          aria-label={t('theme.light')}
          className={[
            optionBase,
            !isDark
              ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/[0.06]'
              : 'text-slate-400 hover:text-slate-200',
          ].join(' ')}
        >
          <Sun className="h-3.5 w-3.5" strokeWidth={2} />
          <span>{t('theme.light')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isDark) onToggle();
          }}
          aria-pressed={isDark}
          aria-label={t('theme.dark')}
          className={[
            optionBase,
            isDark
              ? 'bg-violet-500/25 text-violet-100 ring-1 ring-violet-400/45 shadow-[0_0_14px_rgba(124,58,237,0.28)]'
              : 'text-slate-500 hover:text-slate-800',
          ].join(' ')}
        >
          <Moon className="h-3.5 w-3.5" strokeWidth={2} />
          <span>{t('theme.dark')}</span>
        </button>
      </div>
    );
  }

  const label = isDark ? t('theme.light') : t('theme.dark');

  return (
    <button
      type="button"
      onClick={onToggle}
      title={label}
      aria-label={label}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer ${className}`}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
