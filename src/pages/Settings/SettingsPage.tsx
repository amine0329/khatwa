import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Compass,
  CornerUpRight,
  Download,
  FileSpreadsheet,
  FileText,
  Languages,
  Lock,
  Moon,
  RotateCcw,
  Smartphone,
  Sun,
  Timer,
  Upload,
} from 'lucide-react';
import { useKhatwaSettings, type WeekStart, type WeeklyReviewDay } from '../../hooks/useKhatwaSettings';
import { useTheme, type Theme } from '../../hooks/useTheme';
import { LANGUAGES } from '../../i18n/translations';
import { useI18n } from '../../i18n/useI18n';
import { getLocalizedLifeAreaName } from '../../utils/lifeAreaMeta';
import type { Goal, LifeArea, Task } from '../../types/khatwa';

export interface KhatwaBackupPayload {
  version: number;
  exportedAt: string;
  goals: Goal[];
  tasks: Task[];
  lifeAreas?: LifeArea[];
  preferences?: {
    theme?: Theme;
    justInTimeLockEnabled?: boolean;
    smartRolloverEnabled?: boolean;
  };
}

interface SettingsPageProps {
  isGuest?: boolean;
  goals: Goal[];
  tasks: Task[];
  lifeAreas?: LifeArea[];
  justInTimeLockEnabled: boolean;
  smartRolloverEnabled: boolean;
  canInstallPwa: boolean;
  isPwaInstalled: boolean;
  onToggleJustInTimeLock: () => void;
  onToggleSmartRollover: () => void;
  onInstallPwa: () => void;
  onLaunchOnboarding: () => void;
  onImportBackup?: (backup: {
    goals: Goal[];
    tasks: Task[];
    lifeAreas?: LifeArea[];
    preferences?: {
      justInTimeLockEnabled?: boolean;
      smartRolloverEnabled?: boolean;
    };
  }) => void;
  onResetGuestData?: () => void;
}

export function SettingsPage({
  isGuest = false,
  goals,
  tasks,
  lifeAreas = [],
  justInTimeLockEnabled,
  smartRolloverEnabled,
  canInstallPwa,
  isPwaInstalled,
  onToggleJustInTimeLock,
  onToggleSmartRollover,
  onInstallPwa,
  onLaunchOnboarding,
  onImportBackup,
  onResetGuestData,
}: SettingsPageProps) {
  const { lang, setLang, t, dir } = useI18n();
  const { theme, setTheme } = useTheme();
  const { settings, setSettings } = useKhatwaSettings();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] = useState<KhatwaBackupPayload | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    notificationsSupported ? Notification.permission : 'unsupported'
  );

  const triggerDownload = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const todayStamp = new Date().toISOString().slice(0, 10);

  const handleExportJson = () => {
    const payload: KhatwaBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      goals,
      tasks,
      lifeAreas,
      preferences: {
        theme,
        justInTimeLockEnabled,
        smartRolloverEnabled,
      },
    };
    triggerDownload(
      `khatwa-backup-${todayStamp}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const escapeCsv = (val: unknown): string => {
    const str = val === undefined || val === null ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const handleExportCsv = () => {
    const headers = [
      'id',
      'title',
      'completed',
      'dayKey',
      'tag',
      'priority',
      'durationMinutes',
      'scheduledDate',
      'scheduledTime',
      'deadline',
      'recurrence',
      'goalId',
    ];
    const rows = tasks.map((task) =>
      [
        task.id,
        task.title,
        task.completed,
        task.dayKey,
        task.tag,
        task.priority ?? 'none',
        task.durationMinutes ?? '',
        task.scheduledDate ?? '',
        task.scheduledTime ?? '',
        task.deadline ?? '',
        task.recurrence ?? 'none',
        task.goalId,
      ]
        .map(escapeCsv)
        .join(',')
    );
    triggerDownload(
      `khatwa-tasks-${todayStamp}.csv`,
      `\uFEFF${[headers.join(','), ...rows].join('\n')}`,
      'text/csv;charset=utf-8'
    );
  };

  const escapeHtml = (val: unknown): string => {
    const str = val === undefined || val === null ? '' : String(val);
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  const handleExportPdf = () => {
    setPdfError(null);
    const dateLocale =
      lang === 'ar'
        ? 'ar-u-ca-gregory-nu-latn'
        : lang === 'fr'
          ? 'fr-FR'
          : 'en-US';
    const formattedDate = new Intl.DateTimeFormat(dateLocale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date());

    const activeGoals = goals.filter((g) => g.status === 'active');
    const avgProgress =
      activeGoals.length > 0
        ? Math.round(
            activeGoals.reduce((sum, g) => sum + g.progress, 0) / activeGoals.length
          )
        : 0;
    const doneTasks = tasks.filter((tk) => tk.completed).length;

    const areasHtml =
      lifeAreas.length === 0
        ? `<p class="empty">${escapeHtml(t('account.data.pdf.none'))}</p>`
        : `<div class="chips">${lifeAreas
            .map(
              (area) =>
                `<span class="chip" dir="auto">${escapeHtml(getLocalizedLifeAreaName(area.name, t))}</span>`
            )
            .join('')}</div>`;

    const goalsHtml =
      goals.length === 0
        ? `<p class="empty">${escapeHtml(t('account.data.pdf.none'))}</p>`
        : `<div class="goal-list">${goals
            .map((goal) => {
              const levelLabel = t(`goalLevel.${goal.level}`);
              const pct = Math.max(0, Math.min(100, Math.round(goal.progress)));
              return `
                <div class="goal-card">
                  <div class="goal-top">
                    <span class="badge">${escapeHtml(levelLabel)}</span>
                    <span class="goal-pct">${pct}%</span>
                  </div>
                  <div class="goal-title" dir="auto">${escapeHtml(goal.title)}</div>
                  ${goal.timeframe ? `<div class="goal-meta" dir="auto">${escapeHtml(goal.timeframe)}</div>` : ''}
                  <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
                </div>
              `;
            })
            .join('')}</div>`;

    const tasksHtml =
      tasks.length === 0
        ? `<p class="empty">${escapeHtml(t('account.data.pdf.none'))}</p>`
        : `<table>
            <thead>
              <tr>
                <th>${escapeHtml(t('account.data.pdf.colStatus'))}</th>
                <th>${escapeHtml(t('account.data.pdf.colTask'))}</th>
                <th>${escapeHtml(t('account.data.pdf.colTag'))}</th>
                <th>${escapeHtml(t('account.data.pdf.colPriority'))}</th>
                <th>${escapeHtml(t('account.data.pdf.colDate'))}</th>
              </tr>
            </thead>
            <tbody>
              ${tasks
                .map((task) => {
                  const statusLabel = task.completed
                    ? t('account.data.pdf.statusDone')
                    : t('account.data.pdf.statusPending');
                  const statusClass = task.completed ? 'status-done' : 'status-pending';
                  const priorityLabel =
                    task.priority === 'high' ||
                    task.priority === 'medium' ||
                    task.priority === 'low'
                      ? t(`filters.priority.${task.priority}`)
                      : '—';
                  const datePart = [task.deadline || task.scheduledDate, task.scheduledTime]
                    .filter(Boolean)
                    .join(' • ');
                  return `
                    <tr>
                      <td><span class="${statusClass}">${escapeHtml(statusLabel)}</span></td>
                      <td class="task-title ${task.completed ? 'done-text' : ''}" dir="auto">${escapeHtml(task.title)}</td>
                      <td dir="auto">${escapeHtml(task.tag || '—')}</td>
                      <td>${escapeHtml(priorityLabel)}</td>
                      <td dir="ltr" class="nowrap">${escapeHtml(datePart || '—')}</td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>`;

    const fontStack =
      lang === 'ar'
        ? "'Cairo', 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif"
        : "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

    const reportHtml = `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <title>Khatwa — ${escapeHtml(t('account.data.pdf.reportTitle'))}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: ${fontStack};
      font-size: 12px;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page { max-width: 820px; margin: 0 auto; padding: 8px 0 24px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      padding-bottom: 14px;
      border-bottom: 2px solid #4f46e5;
      margin-bottom: 20px;
    }
    .brand { font-size: 20px; font-weight: 800; color: #4f46e5; letter-spacing: -0.02em; }
    .report-title { font-size: 18px; font-weight: 700; color: #0f172a; margin: 2px 0 0; }
    .date { font-size: 11px; color: #64748b; white-space: nowrap; }
    .kpis {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 22px;
      break-inside: avoid;
    }
    .kpi {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 12px;
      background: #f8fafc;
    }
    .kpi-label { font-size: 10px; font-weight: 600; color: #64748b; margin-bottom: 4px; }
    .kpi-value { font-size: 18px; font-weight: 700; color: #0f172a; }
    .kpi-value.accent { color: #4f46e5; }
    .kpi-value.emerald { color: #059669; }
    section { margin-bottom: 20px; }
    h2 {
      font-size: 13px;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 10px;
      padding-bottom: 4px;
      border-bottom: 1px solid #e2e8f0;
    }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: #eef2ff;
      color: #3730a3;
      border: 1px solid #c7d2fe;
      font-size: 11px;
      font-weight: 600;
    }
    .goal-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .goal-card {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 12px;
      background: #ffffff;
      break-inside: avoid;
    }
    .goal-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
    .badge {
      font-size: 10px;
      font-weight: 700;
      color: #4f46e5;
      background: #eef2ff;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .goal-pct { font-size: 11px; font-weight: 700; color: #059669; }
    .goal-title { font-size: 12px; font-weight: 700; color: #0f172a; }
    .goal-meta { font-size: 10px; color: #64748b; margin-top: 2px; }
    .bar-track {
      height: 5px;
      background: #e2e8f0;
      border-radius: 999px;
      margin-top: 8px;
      overflow: hidden;
    }
    .bar-fill { height: 100%; background: #10b981; border-radius: 999px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th {
      text-align: start;
      background: #f1f5f9;
      color: #475569;
      font-weight: 700;
      padding: 7px 8px;
      border-bottom: 1px solid #cbd5e1;
    }
    td {
      padding: 7px 8px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
      color: #1e293b;
    }
    tr { break-inside: avoid; }
    .task-title { font-weight: 600; color: #0f172a; }
    .done-text { text-decoration: line-through; color: #94a3b8; }
    .status-done {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 999px;
      background: #d1fae5;
      color: #065f46;
      font-size: 10px;
      font-weight: 700;
      white-space: nowrap;
    }
    .status-pending {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 999px;
      background: #f1f5f9;
      color: #475569;
      font-size: 10px;
      font-weight: 600;
      white-space: nowrap;
    }
    .nowrap { white-space: nowrap; }
    .empty { color: #64748b; font-style: italic; margin: 0; }
    .footer {
      margin-top: 24px;
      padding-top: 10px;
      border-top: 1px solid #e2e8f0;
      font-size: 10px;
      color: #94a3b8;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="page">
    <header class="header">
      <div>
        <div class="brand">Khatwa</div>
        <h1 class="report-title">${escapeHtml(t('account.data.pdf.reportTitle'))}</h1>
      </div>
      <div class="date">${escapeHtml(t('account.data.pdf.generatedOn', { date: formattedDate }))}</div>
    </header>

    <div class="kpis">
      <div class="kpi">
        <div class="kpi-label">${escapeHtml(t('account.data.pdf.summaryAreas'))}</div>
        <div class="kpi-value">${lifeAreas.length}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">${escapeHtml(t('account.data.pdf.summaryGoals'))}</div>
        <div class="kpi-value accent">${goals.length}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">${escapeHtml(t('account.data.pdf.summaryAvgProgress'))}</div>
        <div class="kpi-value emerald">${avgProgress}%</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">${escapeHtml(t('account.data.pdf.summaryTasksDone'))}</div>
        <div class="kpi-value">${doneTasks}/${tasks.length}</div>
      </div>
    </div>

    <section>
      <h2>${escapeHtml(t('account.data.pdf.sectionAreas'))}</h2>
      ${areasHtml}
    </section>

    <section>
      <h2>${escapeHtml(t('account.data.pdf.sectionGoals'))}</h2>
      ${goalsHtml}
    </section>

    <section>
      <h2>${escapeHtml(t('account.data.pdf.sectionTasks'))}</h2>
      ${tasksHtml}
    </section>

    <div class="footer">${escapeHtml(t('account.data.pdf.footer'))}</div>
  </div>
</body>
</html>`;

    try {
      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const cleanup = () => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      };

      const win = iframe.contentWindow;
      const doc = win?.document;
      if (!win || !doc) {
        cleanup();
        setPdfError(t('account.data.pdfError'));
        return;
      }

      doc.open();
      doc.write(reportHtml);
      doc.close();

      let printed = false;
      const triggerPrint = () => {
        if (printed) return;
        printed = true;
        try {
          win.focus();
          win.print();
        } catch {
          setPdfError(t('account.data.pdfError'));
        } finally {
          window.setTimeout(cleanup, 1500);
        }
      };

      win.addEventListener('afterprint', cleanup, { once: true });
      window.setTimeout(triggerPrint, 350);
    } catch {
      setPdfError(t('account.data.pdfError'));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setImportError(null);
    setPendingBackup(null);
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') {
        setImportError(t('account.data.invalidJson'));
        return;
      }
      const obj = parsed as Record<string, unknown>;
      if (!Array.isArray(obj.goals) || !Array.isArray(obj.tasks)) {
        setImportError(t('account.data.invalidJson'));
        return;
      }
      const validGoals = obj.goals.every(
        (g) => g && typeof g === 'object' && typeof (g as Goal).id === 'string' && typeof (g as Goal).title === 'string'
      );
      const validTasks = obj.tasks.every(
        (tk) => tk && typeof tk === 'object' && typeof (tk as Task).id === 'string' && typeof (tk as Task).title === 'string'
      );
      if (!validGoals || !validTasks) {
        setImportError(t('account.data.invalidJson'));
        return;
      }
      if (obj.lifeAreas !== undefined && !Array.isArray(obj.lifeAreas)) {
        setImportError(t('account.data.invalidJson'));
        return;
      }

      setPendingBackup({
        version: typeof obj.version === 'number' ? obj.version : 1,
        exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
        goals: obj.goals as Goal[],
        tasks: obj.tasks as Task[],
        lifeAreas: Array.isArray(obj.lifeAreas) ? (obj.lifeAreas as LifeArea[]) : undefined,
        preferences:
          obj.preferences && typeof obj.preferences === 'object'
            ? (obj.preferences as KhatwaBackupPayload['preferences'])
            : undefined,
      });
    } catch {
      setImportError(t('account.data.invalidJson'));
    }
  };

  const handleRequestNotifications = async () => {
    if (!notificationsSupported) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === 'granted') {
        setSettings({ reminderEnabled: true });
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-7">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t('settings.title')}</h1>
        <p className="mt-1 text-sm text-slate-500">{t('settings.subtitle')}</p>
      </header>

      {/* 1. Language & Appearance */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">{t('account.section.appearance')}</h2>

        <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <Languages className="h-3.5 w-3.5" />
              <span>{t('account.appearance.langLabel')}</span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              {LANGUAGES.map((item) => {
                const active = lang === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    lang={item.code}
                    onClick={() => setLang(item.code)}
                    className={`rounded-xl border px-3 py-2.5 text-start transition cursor-pointer ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 dark:border-violet-400/50 dark:bg-violet-500/20'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900">{item.name}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500 uppercase">
                      {item.dir}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('account.appearance.themeLabel')}
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                  theme === 'light'
                    ? 'border-indigo-500 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-500/30'
                    : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:border-slate-300'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>{t('theme.light')}</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                  theme === 'dark'
                    ? 'border-violet-400/50 bg-violet-500/20 text-violet-100 ring-1 ring-violet-400/35'
                    : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:border-slate-300'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>{t('theme.dark')}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Planning & Daily Ritual */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">{t('account.section.planning')}</h2>

        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <span className="text-sm font-semibold text-slate-900">
              {t('account.planning.weekStart')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['monday', 'sunday', 'saturday'] as WeekStart[]).map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSettings({ weekStart: day })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    settings.weekStart === day
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t(`account.planning.${day}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <span className="text-sm font-semibold text-slate-900">
              {t('account.planning.reviewDay')}
            </span>
            <div className="flex gap-1.5">
              {(['friday', 'sunday'] as WeeklyReviewDay[]).map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSettings({ weeklyReviewDay: day })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    settings.weeklyReviewDay === day
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t(`account.planning.${day}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-2.5">
              <Timer className="h-4 w-4 text-indigo-500" />
              <span className="text-sm font-semibold text-slate-900">
                {t('account.planning.defaultFocus')}
              </span>
            </div>
            <div className="flex gap-1.5">
              {([15, 25, 45] as const).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setSettings({ defaultFocusMinutes: mins })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition cursor-pointer ${
                    settings.defaultFocusMinutes === mins
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t('account.planning.focusMin', { count: mins })}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{t('account.planning.jitTitle')}</p>
                <p className="mt-0.5 text-xs text-slate-500">{t('account.planning.jitBody')}</p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={justInTimeLockEnabled}
              aria-label={t('account.planning.jitTitle')}
              onClick={onToggleJustInTimeLock}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                justInTimeLockEnabled ? 'bg-indigo-600' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                  justInTimeLockEnabled ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <CornerUpRight className="h-4 w-4 rtl:-scale-x-100" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{t('account.planning.rolloverTitle')}</p>
                <p className="mt-0.5 text-xs text-slate-500">{t('account.planning.rolloverBody')}</p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={smartRolloverEnabled}
              aria-label={t('account.planning.rolloverTitle')}
              onClick={onToggleSmartRollover}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                smartRolloverEnabled ? 'bg-indigo-600' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                  smartRolloverEnabled ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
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
                <p className="text-sm font-semibold text-slate-900">{t('account.planning.wizardTitle')}</p>
                <p className="mt-0.5 text-xs text-slate-500">{t('account.planning.wizardBody')}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLaunchOnboarding}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
            >
              {t('account.planning.wizardBtn')}
            </button>
          </div>
        </div>
      </section>

      {/* 3. Reminders & App */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">{t('account.section.reminders')}</h2>

        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{t('account.reminders.title')}</p>
                <p className="mt-0.5 text-xs text-slate-500">{t('account.reminders.body')}</p>
                <p className="mt-1 text-[11px] font-semibold text-slate-400">
                  {notifPermission === 'unsupported'
                    ? t('account.reminders.unsupported')
                    : notifPermission === 'granted'
                      ? t('account.reminders.permissionGranted')
                      : notifPermission === 'denied'
                        ? t('account.reminders.permissionDenied')
                        : t('account.reminders.permissionDefault')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <input
                type="time"
                value={settings.reminderTime}
                onChange={(e) => setSettings({ reminderTime: e.target.value })}
                aria-label={t('account.reminders.title')}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold tabular-nums text-slate-700 outline-none focus:border-indigo-500"
              />
              {notifPermission === 'default' && (
                <button
                  type="button"
                  onClick={() => void handleRequestNotifications()}
                  className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
                >
                  {t('account.reminders.enableBtn')}
                </button>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={settings.reminderEnabled}
                aria-label={t('account.reminders.title')}
                onClick={() => setSettings({ reminderEnabled: !settings.reminderEnabled })}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                  settings.reminderEnabled ? 'bg-indigo-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                    settings.reminderEnabled ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Smartphone className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{t('account.app.installTitle')}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {isPwaInstalled
                    ? t('account.app.installedBody')
                    : canInstallPwa
                      ? t('account.app.installPromptBody')
                      : t('account.app.installManualBody')}
                </p>
              </div>
            </div>

            {isPwaInstalled ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t('account.app.installed')}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onInstallPwa}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t('account.app.installTitle')}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4. Data & Backup */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">{t('account.section.data')}</h2>

        <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          {/* Primary user-friendly exports: PDF & Excel */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{t('account.data.title')}</p>
              <p className="mt-0.5 text-xs text-slate-500">{t('account.data.body')}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{t('account.data.downloadPdf')}</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>{t('account.data.exportExcel')}</span>
              </button>
            </div>
          </div>

          {pdfError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{pdfError}</span>
            </div>
          )}

          {/* Secondary Backup & Restore row (backward-compatible JSON) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div>
              <p className="text-xs font-semibold text-slate-700">
                {t('account.data.backupGroupTitle')}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {t('account.data.restoreHint')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t('account.data.saveBackup')}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title={t('account.data.restoreHint')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{t('account.data.restoreBackup')}</span>
              </button>
            </div>
          </div>

          {importError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{importError}</span>
            </div>
          )}

          {pendingBackup && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950">
              <div>
                <p className="font-semibold">
                  {t('account.data.preview', {
                    goals: pendingBackup.goals.length,
                    tasks: pendingBackup.tasks.length,
                    areas: pendingBackup.lifeAreas?.length ?? 0,
                  })}
                </p>
                <p className="mt-0.5 text-[11px] opacity-80">{t('account.data.previewHint')}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingBackup(null)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onImportBackup?.(pendingBackup);
                    setPendingBackup(null);
                  }}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
                >
                  {t('account.data.confirmImport')}
                </button>
              </div>
            </div>
          )}

          {isGuest && onResetGuestData && (
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {t('account.danger.resetTitle')}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {t('account.danger.resetBody')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmResetOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t('account.danger.resetBtn')}</span>
                </button>
              </div>

              {confirmResetOpen && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-xs text-red-900">
                  <span className="font-medium">{t('account.danger.resetConfirm')}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmResetOpen(false)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600 cursor-pointer"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetGuestData();
                        setConfirmResetOpen(false);
                      }}
                      className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700 cursor-pointer"
                    >
                      {t('account.danger.confirmBtn')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
