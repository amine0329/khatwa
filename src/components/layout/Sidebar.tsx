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
} from 'lucide-react';
import { KhatwaLogo } from '../ui/KhatwaLogo';
import type { TabId } from '../../types/khatwa';

interface SidebarProps {
  activeTab: TabId;
  userName?: string;
  userSubtitle?: string;
  onSelectTab: (tab: TabId) => void;
  onOpenQuickAdd: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: typeof CalendarCheck }[] = [
  { id: 'today', label: 'Today', shortLabel: 'Today', icon: CalendarCheck },
  { id: 'lifeAreas', label: 'Life Areas', shortLabel: 'Areas', icon: Layers },
  { id: 'roadmap', label: 'Roadmap', shortLabel: 'Roadmap', icon: Map },
  { id: 'plan', label: 'Plan', shortLabel: 'Plan', icon: Calendar },
  { id: 'insights', label: 'Insights', shortLabel: 'Insights', icon: BarChart3 },
  { id: 'ai', label: 'Khatwa AI', shortLabel: 'AI', icon: Sparkles },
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
  userSubtitle = '12-Day Streak',
  onSelectTab,
  onOpenQuickAdd,
  onSignOut,
}: SidebarProps) {
  const initials = getInitials(userName);
  const isAccountActive = activeTab === 'account';

  return (
    <>
      <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-slate-200/80 md:bg-white md:p-5">
        <div className="flex items-center gap-3 px-1">
          <KhatwaLogo />
          <span className="text-xl font-bold tracking-tight text-slate-900">Khatwa</span>
        </div>

        <button
          onClick={onOpenQuickAdd}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Quick Add Task</span>
        </button>

        <nav className="mt-6 flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-600 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          className={`flex items-center gap-2 rounded-2xl border p-2.5 transition ${
            isAccountActive
              ? 'border-indigo-200 bg-indigo-50/50'
              : 'border-slate-100 bg-slate-50/70 hover:border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={() => onSelectTab('account')}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-0.5 text-left cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{userName}</p>
              <p className="truncate text-xs font-medium text-emerald-600">{userSubtitle}</p>
            </div>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around overflow-x-auto border-t border-slate-200 bg-white/95 px-1 py-2 backdrop-blur-xs md:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex shrink-0 flex-col items-center gap-1 px-2 py-1 text-[11px] font-medium ${
                isActive ? 'text-indigo-600 font-semibold' : 'text-slate-500'
              }`}
            >
              <div className={`rounded-full px-2.5 py-1 ${isActive ? 'bg-indigo-50' : ''}`}>
                <Icon className="h-4 w-4" />
              </div>
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onSelectTab('account')}
          className={`flex shrink-0 flex-col items-center gap-1 px-2 py-1 text-[11px] font-medium ${
            isAccountActive ? 'text-indigo-600 font-semibold' : 'text-slate-500'
          }`}
        >
          <div className={`rounded-full px-2.5 py-1 ${isAccountActive ? 'bg-indigo-50' : ''}`}>
            <User className="h-4 w-4" />
          </div>
          <span>Account</span>
        </button>
      </nav>
    </>
  );
}
