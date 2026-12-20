import {
  CalendarCheck,
  Map,
  Calendar,
  Sparkles,
  Plus,
  LogOut,
  User,
  Layers,
  BarChart3,
  Settings,
} from 'lucide-react';
import { KhatwaLogo } from '../ui/KhatwaLogo';
import type { Theme } from '../../hooks/useTheme';
import type { BaseKey } from '../../i18n/translations';
import { useI18n } from '../../i18n/useI18n';
import type { TabId } from '../../types/khatwa';

interface SidebarProps {
  activeTab: TabId;
  userName?: string;
  userSubtitle?: string;
  theme: Theme;
  onToggleTheme: () => void;
  onSelectTab: (tab: TabId) => void;
  onOpenQuickAdd: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: TabId; labelKey: BaseKey; shortKey: BaseKey; icon: typeof CalendarCheck }[] = [
  { id: 'today', labelKey: 'nav.today', shortKey: 'nav.short.today', icon: CalendarCheck },
  { id: 'lifeAreas', labelKey: 'nav.lifeAreas', shortKey: 'nav.short.lifeAreas', icon: Layers },
  { id: 'roadmap', labelKey: 'nav.roadmap', shortKey: 'nav.short.roadmap', icon: Map },
  { id: 'plan', labelKey: 'nav.plan', shortKey: 'nav.short.plan', icon: Calendar },
  { id: 'insights', labelKey: 'nav.insights', shortKey: 'nav.short.insights', icon: BarChart3 },
  { id: 'ai', labelKey: 'nav.ai', shortKey: 'nav.short.ai', icon: Sparkles },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'K';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Sidebar({
  activeTab,
  userName = 'Amine',
  userSubtitle = '0-Day Streak',
  onSelectTab,
  onOpenQuickAdd,
  onSignOut,
}: SidebarProps) {
  const { t } = useI18n();
  const initials = getInitials(userName);
  const isAccountActive = activeTab === 'account';

  return (
    <>
      <aside className="hidden md:flex md:h-full md:w-64 shrink-0 md:flex-col md:border-e md:p-5 bg-white/[0.82] border-slate-900/[0.07] dark:bg-[#0E0C18]/90 dark:border-white/[0.06] backdrop-blur-xl">
        <div className="shrink-0 flex items-center gap-3 px-1">
          <KhatwaLogo />
          <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Khatwa</span>
        </div>

        <button
          onClick={onOpenQuickAdd}
          className="mt-6 shrink-0 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_20px_-4px_rgba(124,58,237,0.5)] transition hover:from-violet-500 hover:to-indigo-500 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>{t('nav.quickAdd')}</span>
        </button>

        <nav className="mt-6 flex-1 min-h-0 overflow-y-auto space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-600 font-semibold dark:bg-violet-500/20 dark:text-violet-100 dark:ring-1 dark:ring-violet-400/35'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-[#94a3b8] dark:hover:bg-white/[0.06] dark:hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="truncate">{t(item.labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div
          className={`mt-auto shrink-0 flex items-center gap-2 rounded-2xl border p-2.5 transition ${
            isAccountActive
              ? 'border-indigo-200 bg-indigo-50/50 dark:border-violet-400/35 dark:bg-violet-500/15'
              : 'border-slate-200/80 bg-white/60 hover:border-slate-300/80 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:border-white/[0.14]'
          }`}
        >
          <button
            type="button"
            onClick={() => onSelectTab('account')}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-0.5 text-start cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-violet-500/20 dark:text-violet-200">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{userName}</p>
              <p className="truncate text-xs font-medium text-emerald-600 dark:text-emerald-400">{userSubtitle}</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            title={t('nav.settings')}
            aria-label={t('nav.settings')}
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-indigo-100 text-indigo-700 dark:bg-violet-500/25 dark:text-violet-100'
                : 'text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white'
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onSignOut}
            title={t('nav.signOut')}
            aria-label={t('nav.signOut')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white cursor-pointer"
          >
            <LogOut className="h-4 w-4 rtl:-scale-x-100" />
          </button>
        </div>
      </aside>

      <nav className="fixed bottom-0 start-0 end-0 z-40 flex items-center justify-around overflow-x-auto border-t border-slate-200 bg-white/95 px-1 py-2 backdrop-blur-xs dark:border-white/[0.08] dark:bg-[#0E0C18]/90 md:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex shrink-0 flex-col items-center gap-1 px-2 py-1 text-[11px] font-medium ${
                isActive ? 'text-indigo-600 font-semibold dark:text-violet-300' : 'text-slate-500'
              }`}
            >
              <div className={`rounded-full px-2.5 py-1 ${isActive ? 'bg-indigo-50 dark:bg-violet-500/20' : ''}`}>
                <Icon className="h-4 w-4" />
              </div>
              <span>{t(item.shortKey)}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onSelectTab('account')}
          className={`flex shrink-0 flex-col items-center gap-1 px-2 py-1 text-[11px] font-medium ${
            isAccountActive ? 'text-indigo-600 font-semibold dark:text-violet-300' : 'text-slate-500'
          }`}
        >
          <div className={`rounded-full px-2.5 py-1 ${isAccountActive ? 'bg-indigo-50 dark:bg-violet-500/20' : ''}`}>
            <User className="h-4 w-4" />
          </div>
          <span>{t('nav.account')}</span>
        </button>
      </nav>
    </>
  );
}
