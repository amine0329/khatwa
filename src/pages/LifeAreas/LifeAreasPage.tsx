import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  FolderKanban,
  Layers,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { TaskComposer } from '../../components/TaskComposer';
import { EmptyState } from '../../components/ui/EmptyState';
import { useI18n } from '../../i18n/useI18n';
import {
  getLocalizedLifeAreaName,
  LIFE_AREA_COLOR_CLASSES,
  LIFE_AREA_ICONS,
} from '../../utils/lifeAreaMeta';
import type {
  Goal,
  GoalLevel,
  LifeArea,
  LifeAreaColor,
  LifeAreaIconName,
  NewTaskInput,
  Project,
  Task,
} from '../../types/khatwa';

interface LifeAreasPageProps {
  lifeAreas: LifeArea[];
  goals: Goal[];
  projects: Project[];
  tasks: Task[];
  onAddLifeArea: (input: {
    name: string;
    icon: LifeAreaIconName;
    color: LifeAreaColor;
  }) => void;
  onAddGoal: (input: {
    title: string;
    shortLabel: string;
    level: GoalLevel;
    parentId: string | null;
    timeframe: string;
    lifeAreaId: string;
  }) => void;
  onAddProject: (input: {
    lifeAreaId: string;
    goalId: string;
    title: string;
    description?: string;
  }) => void;
  onToggleProjectStatus: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onAddTask: (input: NewTaskInput) => void;
  onToggleTask: (taskId: string) => void;
}

const ICON_NAMES = Object.keys(LIFE_AREA_ICONS) as LifeAreaIconName[];
const COLOR_NAMES = Object.keys(LIFE_AREA_COLOR_CLASSES) as LifeAreaColor[];

function collectAreaGoalIds(areaId: string, goals: Goal[]): Set<string> {
  const direct = goals.filter((g) => g.lifeAreaId === areaId).map((g) => g.id);
  const set = new Set<string>(direct);
  let added = true;
  while (added) {
    added = false;
    for (const g of goals) {
      if (g.parentId && set.has(g.parentId) && !set.has(g.id)) {
        set.add(g.id);
        added = true;
      }
    }
  }
  return set;
}

export function LifeAreasPage({
  lifeAreas,
  goals,
  projects,
  tasks,
  onAddLifeArea,
  onAddGoal,
  onAddProject,
  onToggleProjectStatus,
  onDeleteProject,
  onAddTask,
  onToggleTask,
}: LifeAreasPageProps) {
  const { t } = useI18n();
  const [expandedAreaId, setExpandedAreaId] = useState<string | null>(null);

  // "+ New Life Area" modal state
  const [isNewAreaOpen, setIsNewAreaOpen] = useState(false);
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaIcon, setNewAreaIcon] = useState<LifeAreaIconName>('Briefcase');
  const [newAreaColor, setNewAreaColor] = useState<LifeAreaColor>('indigo');

  // Inline "+ Add Vision" / "+ Add Goal" state per area
  const [visionFormAreaId, setVisionFormAreaId] = useState<string | null>(null);
  const [visionTitle, setVisionTitle] = useState('');
  const [goalFormAreaId, setGoalFormAreaId] = useState<string | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalLevel, setGoalLevel] = useState<Exclude<GoalLevel, 'vision'>>('annual');

  // Inline "+ New Project" state per area
  const [projectFormAreaId, setProjectFormAreaId] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectGoalId, setProjectGoalId] = useState('');

  // Inline TaskComposer per area
  const [taskComposerAreaId, setTaskComposerAreaId] = useState<string | null>(null);

  useEffect(() => {
    if (!isNewAreaOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsNewAreaOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isNewAreaOpen]);

  const handleCreateArea = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newAreaName.trim();
    if (!trimmed) return;
    onAddLifeArea({
      name: trimmed,
      icon: newAreaIcon,
      color: newAreaColor,
    });
    setNewAreaName('');
    setNewAreaIcon('Briefcase');
    setNewAreaColor('indigo');
    setIsNewAreaOpen(false);
  };

  const handleCreateVision = (e: React.FormEvent, areaId: string) => {
    e.preventDefault();
    const trimmed = visionTitle.trim();
    if (!trimmed) return;
    onAddGoal({
      title: trimmed,
      shortLabel: trimmed.slice(0, 14),
      level: 'vision',
      parentId: null,
      timeframe: '2026 - 2031',
      lifeAreaId: areaId,
    });
    setVisionTitle('');
    setVisionFormAreaId(null);
    setExpandedAreaId(areaId);
  };

  const handleCreateGoal = (
    e: React.FormEvent,
    areaId: string,
    areaGoals: Goal[]
  ) => {
    e.preventDefault();
    const trimmed = goalTitle.trim();
    if (!trimmed) return;
    const vision = areaGoals.find((g) => g.level === 'vision');
    const annual = areaGoals.find((g) => g.level === 'annual');
    const monthly = areaGoals.find((g) => g.level === 'monthly');
    const parentId =
      goalLevel === 'weekly'
        ? (monthly?.id ?? annual?.id ?? vision?.id ?? null)
        : goalLevel === 'monthly'
          ? (annual?.id ?? vision?.id ?? null)
          : (vision?.id ?? null);

    onAddGoal({
      title: trimmed,
      shortLabel: trimmed.slice(0, 14),
      level: goalLevel,
      parentId,
      timeframe:
        goalLevel === 'annual'
          ? '2026'
          : goalLevel === 'monthly'
            ? 'December 2026'
            : 'Weekly Objective',
      lifeAreaId: areaId,
    });
    setGoalTitle('');
    setGoalFormAreaId(null);
  };

  const handleCreateProject = (
    e: React.FormEvent,
    areaId: string,
    areaGoals: Goal[]
  ) => {
    e.preventDefault();
    const trimmed = projectTitle.trim();
    if (!trimmed) return;
    const effectiveGoalId =
      projectGoalId || areaGoals[0]?.id || goals[0]?.id || '';

    onAddProject({
      lifeAreaId: areaId,
      goalId: effectiveGoalId,
      title: trimmed,
      description: projectDesc.trim() || undefined,
    });
    setProjectTitle('');
    setProjectDesc('');
    setProjectGoalId('');
    setProjectFormAreaId(null);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {t('lifeAreas.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t('lifeAreas.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewAreaOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t('lifeAreas.new')}</span>
        </button>
      </header>

      <div className="space-y-3">
        {lifeAreas.length === 0 && (
          <EmptyState
            icon={Layers}
            title={t('lifeAreas.empty.title')}
            description={t('lifeAreas.empty.body')}
            primaryAction={{
              label: t('lifeAreas.new'),
              icon: Plus,
              onClick: () => setIsNewAreaOpen(true),
            }}
          />
        )}
        {lifeAreas.map((area) => {
          const IconComponent = LIFE_AREA_ICONS[area.icon] ?? Layers;
          const colorCls =
            LIFE_AREA_COLOR_CLASSES[area.color] ?? LIFE_AREA_COLOR_CLASSES.indigo;

          const areaGoalIds = collectAreaGoalIds(area.id, goals);
          const areaGoals = goals.filter((g) => areaGoalIds.has(g.id));
          const linkedVision = areaGoals.find((g) => g.level === 'vision');

          const areaProjects = projects.filter(
            (p) => p.lifeAreaId === area.id || areaGoalIds.has(p.goalId)
          );
          const areaProjectIds = new Set(areaProjects.map((p) => p.id));
          const activeProjectsCount = areaProjects.filter(
            (p) => p.status === 'active'
          ).length;

          const areaTasks = tasks.filter(
            (t) =>
              areaGoalIds.has(t.goalId) ||
              (t.projectId ? areaProjectIds.has(t.projectId) : false)
          );

          const isExpanded = expandedAreaId === area.id;

          return (
            <div
              key={area.id}
              className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${colorCls.bg} ${colorCls.text} ${colorCls.border}`}
                  >
                    <IconComponent className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 dir="auto" className="text-sm font-bold text-slate-900">
                        {getLocalizedLifeAreaName(area.name, t)}
                      </h2>
                    </div>

                    {linkedVision ? (
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {t('lifeAreas.visionPrefix')}{' '}
                        <span dir="auto">{linkedVision.title}</span>
                      </p>
                    ) : (
                      <div className="mt-1">
                        {visionFormAreaId === area.id ? (
                          <form
                            onSubmit={(e) => handleCreateVision(e, area.id)}
                            className="flex flex-wrap items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={visionTitle}
                              onChange={(e) => setVisionTitle(e.target.value)}
                              placeholder={t('lifeAreas.visionPlaceholder')}
                              autoFocus
                              className="w-56 rounded-lg border border-slate-300 px-2.5 py-1 text-xs outline-none focus:border-indigo-600"
                            />
                            <button
                              type="submit"
                              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                            >
                              {t('common.save')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setVisionFormAreaId(null);
                                setVisionTitle('');
                              }}
                              className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 cursor-pointer"
                            >
                              {t('common.cancel')}
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setVisionFormAreaId(area.id);
                              setVisionTitle('');
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                            <span>{t('lifeAreas.addVision')}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="hidden sm:flex items-center gap-2 text-[11px] font-semibold">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                      {t('lifeAreas.goalsCount', { count: areaGoals.length })}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700">
                      {t('lifeAreas.projectsCount', { count: activeProjectsCount })}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                      {t('lifeAreas.tasksCount', { count: areaTasks.length })}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedAreaId((prev) =>
                        prev === area.id ? null : area.id
                      )
                    }
                    aria-label={isExpanded ? t('lifeAreas.collapseArea') : t('lifeAreas.expandArea')}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
                    )}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="space-y-5 border-t border-slate-100 bg-slate-50/60 p-4 sm:p-5">
                  {/* Goals Cascade */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                        <Target className="h-3.5 w-3.5 text-indigo-600" />
                        <span>{t('lifeAreas.visionAndGoals')}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setGoalFormAreaId((prev) =>
                            prev === area.id ? null : area.id
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>{t('lifeAreas.addGoal')}</span>
                      </button>
                    </div>

                    {goalFormAreaId === area.id && (
                      <form
                        onSubmit={(e) => handleCreateGoal(e, area.id, areaGoals)}
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-white p-3"
                      >
                        <input
                          type="text"
                          value={goalTitle}
                          onChange={(e) => setGoalTitle(e.target.value)}
                          placeholder={t('lifeAreas.goalTitlePlaceholder')}
                          required
                          className="flex-1 min-w-44 rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-indigo-600"
                        />
                        <select
                          value={goalLevel}
                          onChange={(e) =>
                            setGoalLevel(
                              e.target.value as Exclude<GoalLevel, 'vision'>
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-600"
                        >
                          <option value="annual">{t('goalLevel.annual')}</option>
                          <option value="monthly">{t('goalLevel.monthly')}</option>
                          <option value="weekly">{t('goalLevel.weekly')}</option>
                        </select>
                        <button
                          type="submit"
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          {t('common.save')}
                        </button>
                      </form>
                    )}

                    {areaGoals.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 bg-white/80 px-3.5 py-2.5 text-xs text-slate-500">
                        {t('lifeAreas.noGoalsLinked', {
                          name: getLocalizedLifeAreaName(area.name, t),
                        })}
                      </p>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {areaGoals.map((goal) => (
                          <div
                            key={goal.id}
                            className="rounded-xl border border-slate-200/80 bg-white p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-600">
                                {t(`goalLevel.${goal.level}`)}
                              </span>
                              <span className="text-xs font-bold text-emerald-600">
                                {goal.progress}%
                              </span>
                            </div>
                            <p dir="auto" className="mt-1.5 text-xs font-semibold text-slate-900">
                              {goal.title}
                            </p>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                style={{ width: `${goal.progress}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Projects */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                        <FolderKanban className="h-3.5 w-3.5 text-indigo-600" />
                        <span>{t('lifeAreas.projectsHeading')}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setProjectFormAreaId((prev) =>
                            prev === area.id ? null : area.id
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>{t('lifeAreas.newProject')}</span>
                      </button>
                    </div>

                    {projectFormAreaId === area.id && (
                      <form
                        onSubmit={(e) => handleCreateProject(e, area.id, areaGoals)}
                        className="space-y-2.5 rounded-xl border border-indigo-200 bg-white p-3.5"
                      >
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            value={projectTitle}
                            onChange={(e) => setProjectTitle(e.target.value)}
                            placeholder={t('lifeAreas.projectTitlePlaceholder')}
                            required
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-indigo-600"
                          />
                          <select
                            value={projectGoalId || areaGoals[0]?.id || goals[0]?.id || ''}
                            onChange={(e) => setProjectGoalId(e.target.value)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-600"
                          >
                            {(areaGoals.length > 0 ? areaGoals : goals).map((g) => (
                              <option key={g.id} value={g.id} dir="auto">
                                {g.shortLabel} — {g.title}
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          type="text"
                          value={projectDesc}
                          onChange={(e) => setProjectDesc(e.target.value)}
                          placeholder={t('lifeAreas.projectDescPlaceholder')}
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-indigo-600"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setProjectFormAreaId(null)}
                            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            {t('common.cancel')}
                          </button>
                          <button
                            type="submit"
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                          >
                            {t('lifeAreas.createProject')}
                          </button>
                        </div>
                      </form>
                    )}

                    {areaProjects.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 bg-white/80 px-3.5 py-2.5 text-xs text-slate-500">
                        {t('lifeAreas.noProjects')}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {areaProjects.map((project) => {
                          const projectTasks = tasks.filter(
                            (t) => t.projectId === project.id
                          );
                          const completedProjectTasks = projectTasks.filter(
                            (t) => t.completed
                          ).length;
                          const projectProgress =
                            project.status === 'completed'
                              ? 100
                              : projectTasks.length > 0
                                ? Math.round(
                                    (completedProjectTasks / projectTasks.length) *
                                      100
                                  )
                                : 0;
                          const linkedGoal = goals.find(
                            (g) => g.id === project.goalId
                          );

                          return (
                            <div
                              key={project.id}
                              className="rounded-xl border border-slate-200/80 bg-white p-3.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onToggleProjectStatus(project.id)}
                                  className="flex flex-1 items-start gap-2.5 text-start cursor-pointer"
                                >
                                  {project.status === 'completed' ? (
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                  ) : (
                                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                                  )}
                                  <div className="min-w-0">
                                    <p
                                      dir="auto"
                                      className={`text-xs font-bold ${
                                        project.status === 'completed'
                                          ? 'line-through text-slate-400'
                                          : 'text-slate-900'
                                      }`}
                                    >
                                      {project.title}
                                    </p>
                                    {project.description && (
                                      <p dir="auto" className="mt-0.5 text-[11px] text-slate-500">
                                        {project.description}
                                      </p>
                                    )}
                                  </div>
                                </button>

                                <div className="flex items-center gap-2">
                                  {linkedGoal && (
                                    <span dir="auto" className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                      {linkedGoal.shortLabel}
                                    </span>
                                  )}
                                  <span className="text-xs font-bold text-emerald-600">
                                    {projectProgress}%
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteProject(project.id)}
                                    aria-label={t('lifeAreas.deleteProjectAria', { title: project.title })}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="mt-2.5 flex items-center gap-2">
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                    style={{ width: `${projectProgress}%` }}
                                  />
                                </div>
                                <span className="text-[11px] text-slate-400">
                                  {t('lifeAreas.projectTasksRatio', {
                                    done: completedProjectTasks,
                                    total: projectTasks.length,
                                  })}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Tasks */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {t('lifeAreas.tasksHeading', { count: areaTasks.length })}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setTaskComposerAreaId((prev) =>
                            prev === area.id ? null : area.id
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>{t('lifeAreas.addTask')}</span>
                      </button>
                    </div>

                    {taskComposerAreaId === area.id && (
                      <TaskComposer
                        goals={goals.filter((g) => g.status === 'active')}
                        projects={areaProjects}
                        lifeAreas={lifeAreas}
                        defaultToToday={true}
                        autoFocus={true}
                        onSubmit={(input) => {
                          onAddTask(input);
                          setTaskComposerAreaId(null);
                        }}
                        onCancel={() => setTaskComposerAreaId(null)}
                      />
                    )}

                    {areaTasks.length > 0 && (
                      <div className="space-y-1.5">
                        {areaTasks.slice(0, 6).map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => onToggleTask(task.id)}
                            className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-start text-xs transition hover:border-slate-300 cursor-pointer"
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                task.completed
                                  ? 'border-indigo-600 bg-indigo-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span
                              dir="auto"
                              className={`flex-1 truncate font-medium ${
                                task.completed
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-800'
                              }`}
                            >
                              {task.title}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              {task.tag}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isNewAreaOpen && (
        <div
          onClick={() => setIsNewAreaOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{t('lifeAreas.new')}</h2>
              <button
                type="button"
                onClick={() => setIsNewAreaOpen(false)}
                aria-label={t('common.close')}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateArea} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t('lifeAreas.modal.areaName')}
                </label>
                <input
                  type="text"
                  value={newAreaName}
                  onChange={(e) => setNewAreaName(e.target.value)}
                  placeholder={t('lifeAreas.modal.areaNamePlaceholder')}
                  autoFocus
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t('lifeAreas.modal.icon')}
                </label>
                <div className="mt-1.5 grid grid-cols-6 gap-2">
                  {ICON_NAMES.map((iconKey) => {
                    const IconItem = LIFE_AREA_ICONS[iconKey];
                    const selected = newAreaIcon === iconKey;
                    return (
                      <button
                        key={iconKey}
                        type="button"
                        onClick={() => setNewAreaIcon(iconKey)}
                        aria-label={t('lifeAreas.modal.selectIcon', { icon: iconKey })}
                        className={`flex h-10 items-center justify-center rounded-xl border transition cursor-pointer ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-600'
                            : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <IconItem className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t('lifeAreas.modal.color')}
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {COLOR_NAMES.map((colorKey) => {
                    const colorMeta = LIFE_AREA_COLOR_CLASSES[colorKey];
                    const selected = newAreaColor === colorKey;
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => setNewAreaColor(colorKey)}
                        aria-label={t('lifeAreas.modal.selectColor', { color: colorKey })}
                        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition cursor-pointer ${
                          colorMeta.swatch
                        } ${
                          selected
                            ? 'border-slate-900 scale-110'
                            : 'border-transparent opacity-80 hover:opacity-100'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5 text-white stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewAreaOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={!newAreaName.trim()}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  {t('lifeAreas.modal.createBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
