import { Languages } from 'lucide-react';
import { LANGUAGES } from '../../i18n/translations';
import { useI18n } from '../../i18n/useI18n';

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t('common.language')}
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-slate-900/[0.08] bg-white/80 p-1 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#141220]/80 ${className}`}
    >
      <Languages className="ms-2 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
      {LANGUAGES.map(({ code, short, name }) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            onClick={() => setLang(code)}
            aria-pressed={active}
            aria-label={name}
            title={name}
            className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
              active
                ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/[0.06] dark:bg-violet-500/25 dark:text-violet-100 dark:shadow-none dark:ring-1 dark:ring-violet-400/45'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {short}
          </button>
        );
      })}
    </div>
  );
}
