import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Clock,
  Flag,
  FolderKanban,
  Repeat,
  SignalHigh,
  Tag,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { getLocalDateString } from '../services/khatwaDb';
import { useI18n } from '../i18n/useI18n';
import {
  formatDurationMinutes,
  formatShortIsoDate,
  getPriorityMeta,
  mapDateToDayKey,
} from '../utils/taskFormatting';
import type {
  Goal,
  LifeArea,
  NewTaskInput,
  Project,
  Task,
  TaskPriority,
  TaskRecurrence,
} from '../types/khatwa';

interface TaskComposerProps {
  goals: Goal[];
  projects?: Project[];
  lifeAreas?: LifeArea[];
  defaultToToday?: boolean;
  autoFocus?: boolean;
  onSubmit: (input: NewTaskInput) => void;
  onCancel: () => void;
}

type PopoverKey =
  | 'goal'
  | 'project'
  | 'date'
  | 'time'
  | 'duration'
  | 'deadline'
  | 'priority'
  | 'tags'
  | 'reminder'
  | 'recurrence';

const TIME_PRESETS = ['09:00', '12:00', '15:00', '19:00'];

const DURATION_PRESETS = [
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '45m', minutes: 45 },
  { label: '1h', minutes: 60 },
  { label: '1.5h', minutes: 90 },
  { label: '2h', minutes: 120 },
];

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const SUGGESTED_TAGS = ['Focus', 'Deep Work', 'Quick Win', 'Learning', 'Admin'];

const REMINDER_OPTIONS = [
  'None',
  'At start time',
  '10 min before',
  '30 min before',
  '1 hour before',
];

const RECURRENCE_OPTIONS: { value: TaskRecurrence; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

function getOffsetIsoDate(daysOffset: number): string {
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysOffset
  );
  return getLocalDateString(target);
}

export function TaskComposer({
  goals,
  projects = [],
  lifeAreas = [],
  defaultToToday = true,
  autoFocus = true,
  onSubmit,
  onCancel,
}: TaskComposerProps) {
  const { t } = useI18n();
  const todayIso = getLocalDateString();
  const tomorrowIso = getOffsetIsoDate(1);
  const nextWeekIso = getOffsetIsoDate(7);

  const defaultWeeklyGoal =
    goals.find((g) => g.level === 'weekly' && g.status === 'active') ??
    goals[goals.length - 1];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [goalId, setGoalId] = useState<string>(defaultWeeklyGoal?.id ?? '');
  const [projectId, setProjectId] = useState<string>('');
  const [datePreset, setDatePreset] = useState<
    'today' | 'tomorrow' | 'next_week' | 'none' | 'custom'
  >(defaultToToday ? 'today' : 'none');
  const [scheduledDate, setScheduledDate] = useState<string | undefined>(
    defaultToToday ? todayIso : undefined
  );
  const [dayKey, setDayKey] = useState<Task['dayKey']>('tue');
  const [scheduledTime, setScheduledTime] = useState<string>('');
  const [durationMinutes, setDurationMinutes] = useState<number | undefined>(
    undefined
  );
  const [customMinutes, setCustomMinutes] = useState<string>('');
  const [deadline, setDeadline] = useState<string>('');
  const [priority, setPriority] = useState<TaskPriority>('none');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [reminder, setReminder] = useState<string>('None');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [activePopover, setActivePopover] = useState<PopoverKey | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setActivePopover(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && activePopover) {
        event.stopPropagation();
        setActivePopover(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activePopover]);

  const selectedGoal = goals.find((g) => g.id === goalId);
  const selectedProject = projects.find((p) => p.id === projectId);
  const selectedLifeArea = lifeAreas.find(
    (a) =>
      a.id === selectedProject?.lifeAreaId || a.id === selectedGoal?.lifeAreaId
  );

  const togglePopover = (key: PopoverKey) => {
    setActivePopover((prev) => (prev === key ? null : key));
  };

  const handleSelectDatePreset = (
    preset: 'today' | 'tomorrow' | 'next_week' | 'none'
  ) => {
    setDatePreset(preset);
    if (preset === 'today') {
      setScheduledDate(todayIso);
      setDayKey('tue');
    } else if (preset === 'tomorrow') {
      setScheduledDate(tomorrowIso);
      setDayKey('wed');
    } else if (preset === 'next_week') {
      setScheduledDate(nextWeekIso);
      setDayKey('fri');
    } else {
      setScheduledDate(undefined);
      setDayKey('tue');
    }
    setActivePopover(null);
  };

  const handleCustomDateChange = (iso: string) => {
    if (!iso) {
      handleSelectDatePreset('none');
      return;
    }
    setDatePreset('custom');
    setScheduledDate(iso);
    setDayKey(mapDateToDayKey(iso));
  };

  const handleAddTag = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    setTags((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
    setTagInput('');
  };

  const handleToggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    onSubmit({
      title: trimmedTitle,
      goalId,
      projectId: projectId || undefined,
      isFocus: dayKey === 'tue',
      dayKey,
      description: description.trim() || undefined,
      scheduledDate,
      scheduledTime: scheduledTime || undefined,
      durationMinutes,
      deadline: deadline || undefined,
      priority: priority !== 'none' ? priority : undefined,
      tags: tags.length > 0 ? tags : undefined,
      reminder: reminder !== 'None' ? reminder : undefined,
      recurrence: recurrence !== 'none' ? recurrence : undefined,
    });

    setTitle('');
    setDescription('');
    setActivePopover(null);
  };

  const dateLabel =
    datePreset === 'today'
      ? 'Today'
      : datePreset === 'tomorrow'
        ? 'Tomorrow'
        : datePreset === 'next_week'
          ? 'Next Week'
          : scheduledDate
            ? formatShortIsoDate(scheduledDate)
            : 'No Date';

  const priorityMeta = getPriorityMeta(priority);

  const pillBase =
    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer';
  const pillInactive =
    'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900';
  const pillActive =
    'border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold';

  return (
    <div
      ref={containerRef}
      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('composer.titlePlaceholder')}
            autoFocus={autoFocus}
            className="w-full text-base font-semibold text-slate-900 placeholder:text-slate-400 outline-none"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('composer.descPlaceholder')}
            className="w-full text-xs text-slate-600 placeholder:text-slate-400 outline-none"
          />
        </div>

        <div className="relative flex flex-wrap items-center gap-1.5 pt-1">
          {/* 1. Goal */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('goal')}
              className={`${pillBase} ${selectedGoal ? pillActive : pillInactive}`}
            >
              <Target className="h-3.5 w-3.5" />
              <span className="max-w-28 truncate">
                {selectedGoal ? selectedGoal.shortLabel : 'Goal'}
              </span>
            </button>

            {activePopover === 'goal' && (
              <div className="absolute left-0 top-full z-30 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setGoalId('');
                    setActivePopover(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                    goalId === ''
                      ? 'bg-indigo-50 font-semibold text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>No Goal</span>
                  {goalId === '' && <Check className="h-3.5 w-3.5" />}
                </button>
                <div className="my-1 h-px bg-slate-100" />
                <div className="max-h-48 overflow-y-auto space-y-0.5">
                  {goals.map((goal) => (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => {
                        setGoalId(goal.id);
                        setActivePopover(null);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                        goalId === goal.id
                          ? 'bg-indigo-50 font-semibold text-indigo-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{goal.title}</span>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
                        {goal.level}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Project */}
          {projects.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => togglePopover('project')}
                className={`${pillBase} ${selectedProject ? pillActive : pillInactive}`}
              >
                <FolderKanban className="h-3.5 w-3.5" />
                <span className="max-w-28 truncate">
                  {selectedProject ? selectedProject.title : 'Project'}
                </span>
              </button>

              {activePopover === 'project' && (
                <div className="absolute left-0 top-full z-30 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setProjectId('');
                      setActivePopover(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                      projectId === ''
                        ? 'bg-indigo-50 font-semibold text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>No Project</span>
                    {projectId === '' && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div className="my-1 h-px bg-slate-100" />
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {projects.map((project) => {
                      const area = lifeAreas.find(
                        (a) => a.id === project.lifeAreaId
                      );
                      return (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => {
                            setProjectId(project.id);
                            if (project.goalId) {
                              setGoalId(project.goalId);
                            }
                            setActivePopover(null);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                            projectId === project.id
                              ? 'bg-indigo-50 font-semibold text-indigo-700'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate">{project.title}</span>
                          {area && (
                            <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                              {area.name}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Date */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('date')}
              className={`${pillBase} ${scheduledDate ? pillActive : pillInactive}`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>{dateLabel}</span>
            </button>

            {activePopover === 'date' && (
              <div className="absolute left-0 top-full z-30 mt-1.5 w-56 space-y-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg">
                <div className="space-y-1">
                  {[
                    { key: 'today' as const, label: 'Today' },
                    { key: 'tomorrow' as const, label: 'Tomorrow' },
                    { key: 'next_week' as const, label: 'Next Week' },
                    { key: 'none' as const, label: 'No Date' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleSelectDatePreset(opt.key)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer ${
                        datePreset === opt.key
                          ? 'bg-indigo-50 font-semibold text-indigo-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {datePreset === opt.key && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-100 pt-2">
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Pick a date
                  </label>
                  <input
                    type="date"
                    value={scheduledDate ?? ''}
                    onChange={(e) => handleCustomDateChange(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. Time */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('time')}
              className={`${pillBase} ${scheduledTime ? pillActive : pillInactive}`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{scheduledTime || 'Time'}</span>
            </button>

            {activePopover === 'time' && (
              <div className="absolute left-0 top-full z-30 mt-1.5 w-52 space-y-2.5 rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg">
                <div className="grid grid-cols-2 gap-1.5">
                  {TIME_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setScheduledTime(preset);
                        setActivePopover(null);
                      }}
                      className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition cursor-pointer ${
                        scheduledTime === preset
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-100 pt-2 space-y-1.5">
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-600"
                  />
                  {scheduledTime && (
                    <button
                      type="button"
                      onClick={() => {
                        setScheduledTime('');
                        setActivePopover(null);
                      }}
                      className="w-full rounded-lg py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 4. Duration */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('duration')}
              className={`${pillBase} ${durationMinutes ? pillActive : pillInactive}`}
            >
              <Timer className="h-3.5 w-3.5" />
              <span>
                {durationMinutes ? formatDurationMinutes(durationMinutes) : 'Duration'}
              </span>
            </button>

            {activePopover === 'duration' && (
              <div className="absolute left-0 top-full z-30 mt-1.5 w-56 space-y-2.5 rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg">
                <div className="grid grid-cols-3 gap-1.5">
                  {DURATION_PRESETS.map((opt) => (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => {
                        setDurationMinutes(opt.minutes);
                        setCustomMinutes(String(opt.minutes));
                        setActivePopover(null);
                      }}
                      className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition cursor-pointer ${
                        durationMinutes === opt.minutes
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-100 pt-2 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={480}
                      value={customMinutes}
                      onChange={(e) => {
                        setCustomMinutes(e.target.value);
                        const num = Number(e.target.value);
                        if (num > 0) setDurationMinutes(Math.round(num));
                      }}
                      placeholder="Minutes"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-600"
                    />
                    <span className="text-xs text-slate-400">min</span>
                  </div>
                  {durationMinutes && (
                    <button
                      type="button"
                      onClick={() => {
                        setDurationMinutes(undefined);
                        setCustomMinutes('');
                        setActivePopover(null);
                      }}
                      className="w-full rounded-lg py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 5. Deadline */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('deadline')}
              className={`${pillBase} ${deadline ? pillActive : pillInactive}`}
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{deadline ? formatShortIsoDate(deadline) : 'Deadline'}</span>
            </button>

            {activePopover === 'deadline' && (
              <div className="absolute left-0 top-full z-30 mt-1.5 w-52 space-y-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg">
                <label className="block text-[11px] font-semibold text-slate-500">
                  Hard deadline
                </label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-600"
                />
                {deadline && (
                  <button
                    type="button"
                    onClick={() => {
                      setDeadline('');
                      setActivePopover(null);
                    }}
                    className="w-full rounded-lg py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 6. Priority */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('priority')}
              className={`${pillBase} ${
                priority !== 'none' ? priorityMeta.badgeClass : pillInactive
              }`}
            >
              <SignalHigh className="h-3.5 w-3.5" />
              <span>
                {priority !== 'none' ? priorityMeta.label : '!!!'}
              </span>
            </button>

            {activePopover === 'priority' && (
              <div className="absolute left-0 top-full z-30 mt-1.5 w-44 space-y-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                {PRIORITY_OPTIONS.map((opt) => {
                  const meta = getPriorityMeta(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setPriority(opt.value);
                        setActivePopover(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer ${
                        priority === opt.value
                          ? 'bg-indigo-50 font-semibold text-indigo-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                        <span>{opt.label}</span>
                      </span>
                      {priority === opt.value && <Check className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 7. Tags */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('tags')}
              title="Tags"
              aria-label="Tags"
              className={`${pillBase} ${tags.length > 0 ? pillActive : pillInactive}`}
            >
              <Tag className="h-3.5 w-3.5" />
              {tags.length > 0 && <span>{tags.length}</span>}
            </button>

            {activePopover === 'tags' && (
              <div className="absolute right-0 sm:left-0 top-full z-30 mt-1.5 w-60 space-y-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.stopPropagation();
                      handleAddTag(tagInput);
                    }
                  }}
                  placeholder="Type tag & press Enter..."
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-600"
                />
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_TAGS.map((suggested) => {
                    const active = tags.includes(suggested);
                    return (
                      <button
                        key={suggested}
                        type="button"
                        onClick={() => handleToggleTag(suggested)}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {suggested}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 8. Reminder */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('reminder')}
              title={reminder !== 'None' ? `Reminder: ${reminder}` : 'Reminder'}
              aria-label="Reminder"
              className={`${pillBase} ${
                reminder !== 'None' ? pillActive : pillInactive
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
            </button>

            {activePopover === 'reminder' && (
              <div className="absolute right-0 sm:left-0 top-full z-30 mt-1.5 w-48 space-y-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                {REMINDER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setReminder(opt);
                      setActivePopover(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer ${
                      reminder === opt
                        ? 'bg-indigo-50 font-semibold text-indigo-700'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{opt}</span>
                    {reminder === opt && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 9. Repeat */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('recurrence')}
              title={recurrence !== 'none' ? `Repeat: ${recurrence}` : 'Repeat'}
              aria-label="Repeat"
              className={`${pillBase} ${
                recurrence !== 'none' ? pillActive : pillInactive
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
            </button>

            {activePopover === 'recurrence' && (
              <div className="absolute right-0 top-full z-30 mt-1.5 w-44 space-y-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                {RECURRENCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setRecurrence(opt.value);
                      setActivePopover(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer ${
                      recurrence === opt.value
                        ? 'bg-indigo-50 font-semibold text-indigo-700'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {recurrence === opt.value && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedLifeArea && (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                <span>{selectedLifeArea.name}</span>
              </span>
            )}
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => handleToggleTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="text-indigo-500 hover:text-indigo-800 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            {reminder !== 'None' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                <Bell className="h-3 w-3" />
                <span>{reminder}</span>
              </span>
            )}
            {recurrence !== 'none' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                <Repeat className="h-3 w-3" />
                <span>{recurrence}</span>
              </span>
            )}
          </div>

          <div className="ms-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 cursor-pointer"
            >
              {t('composer.cancel')}
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {t('composer.add')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
