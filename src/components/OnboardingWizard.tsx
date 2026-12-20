
import { useState } from 'react';
import { useI18n } from '../i18n/useI18n';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  Clock,
  Compass,
  HeartPulse,
  Layers,
  Loader2,
  Pencil,
  Rocket,
  Sparkles,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { KhatwaLogo } from './ui/KhatwaLogo';
import { generateRoadmapDraft } from '../services/khatwaAiService';
import type { Goal, GoalLevel, Task } from '../types/khatwa';

export type FocusAreaId =
  | 'career'
  | 'studies'
  | 'health'
  | 'business'
  | 'growth';

export type StartingLevel =
  | 'Starting from zero'
  | 'Already have basics'
  | 'Leveling up';

export type DailyTimeCommitment =
  | '15 min / day'
  | '30 min / day'
  | '1 hour / day'
  | '2+ hours / day';

interface OnboardingWizardProps {
  userName?: string;
  onSkip: () => Promise<void> | void;
  onComplete: (goals: Goal[], tasks: Task[]) => Promise<void> | void;
}

interface FocusAreaOption {
  id: FocusAreaId;
  label: string;
  subtitle: string;
  icon: typeof Briefcase;
  suggestions: string[];
  tagPrefix: string;
}

const FOCUS_AREAS: FocusAreaOption[] = [
  {
    id: 'career',
    label: 'Career & Tech',
    subtitle: 'Skills, engineering, portfolio, and roles',
    icon: Briefcase,
    suggestions: [
      'Become a Senior Software & AI Engineer',
      'Launch my own tech startup',
      'Land a remote international tech job',
    ],
    tagPrefix: 'Career',
  },
  {
    id: 'studies',
    label: 'Studies & Exams',
    subtitle: 'Degrees, certifications, and mastery',
    icon: BookOpen,
    suggestions: [
      'Graduate with top honors and research experience',
      'Pass my competitive entrance exam with confidence',
      'Earn a top international graduate scholarship',
    ],
    tagPrefix: 'Study',
  },
  {
    id: 'health',
    label: 'Health & Fitness',
    subtitle: 'Strength, energy, endurance, and recovery',
    icon: HeartPulse,
    suggestions: [
      'Run a half-marathon with strong, pain-free energy',
      'Build consistent strength training and nutrition habits',
      'Reach peak energy and athletic conditioning year-round',
    ],
    tagPrefix: 'Health',
  },
  {
    id: 'business',
    label: 'Business & Side Hustle',
    subtitle: 'Products, customers, and recurring revenue',
    icon: Rocket,
    suggestions: [
      'Grow a profitable digital product to $10k monthly revenue',
      'Build a sustainable consulting practice with loyal clients',
      'Launch an independent business that replaces my day job',
    ],
    tagPrefix: 'Venture',
  },
  {
    id: 'growth',
    label: 'Personal Growth',
    subtitle: 'Focus, languages, reading, and habits',
    icon: Compass,
    suggestions: [
      'Achieve fluency in a new language and read 25 books yearly',
      'Master calm deep work and daily creative consistency',
      'Build rock-solid financial discipline and life systems',
    ],
    tagPrefix: 'Growth',
  },
];

const STARTING_LEVELS: {
  id: StartingLevel;
  description: string;
  icon: typeof Sprout;
}[] = [
  {
    id: 'Starting from zero',
    description: 'Build clear fundamentals without overwhelm.',
    icon: Sprout,
  },
  {
    id: 'Already have basics',
    description: 'Turn existing knowledge into real projects.',
    icon: Layers,
  },
  {
    id: 'Leveling up',
    description: 'Sharpen execution, speed, and high-leverage output.',
    icon: TrendingUp,
  },
];

const DAILY_TIME_OPTIONS: DailyTimeCommitment[] = [
  '15 min / day',
  '30 min / day',
  '1 hour / day',
  '2+ hours / day',
];

interface DraftGoalItem {
  id: string;
  level: GoalLevel;
  label: string;
  title: string;
  shortLabel: string;
  timeframe: string;
  checked: boolean;
}

interface DraftTaskItem {
  id: string;
  title: string;
  tag: string;
  checked: boolean;
}

function summarizeTopic(vision: string): string {
  const cleaned = vision
    .trim()
    .replace(
      /^(become a|become an|launch my own|land a|build a|grow a|achieve|pass my|graduate with|reach)\s+/i,
      ''
    )
    .replace(/[.!?]+$/, '');
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'Core Milestone';
  return words.slice(0, 5).join(' ');
}

function getTimeBudgetLabel(time: DailyTimeCommitment): {
  stepDuration: string;
  scopeNote: string;
} {
  switch (time) {
    case '15 min / day':
      return { stepDuration: '10-min', scopeNote: 'micro-step' };
    case '30 min / day':
      return { stepDuration: '15-min', scopeNote: 'focused block' };
    case '1 hour / day':
      return { stepDuration: '25-min', scopeNote: 'deep block' };
    case '2+ hours / day':
      return { stepDuration: '45-min', scopeNote: 'build sprint' };
  }
}

function buildSmartTemplatePlan(params: {
  focusArea: FocusAreaOption;
  vision: string;
  level: StartingLevel;
  dailyTime: DailyTimeCommitment;
}): { goals: DraftGoalItem[]; tasks: DraftTaskItem[] } {
  const { focusArea, vision, level, dailyTime } = params;
  const topic = summarizeTopic(vision);
  const { stepDuration } = getTimeBudgetLabel(dailyTime);

  const yearTitleByFocus: Record<FocusAreaId, string> = {
    career:
      level === 'Starting from zero'
        ? `Master core fundamentals & ship 3 projects toward ${topic}`
        : `Deliver high-impact portfolio & proof toward ${topic}`,
    studies: `Complete core syllabus milestones & mock benchmarks for ${topic}`,
    health: `Establish a 12-month training & recovery rhythm for ${topic}`,
    business: `Validate problem, ship v1, and win first paying customers for ${topic}`,
    growth: `Lock in daily keystone habits & measurable wins for ${topic}`,
  };

  const monthTitleByFocus: Record<FocusAreaId, string> = {
    career:
      level === 'Starting from zero'
        ? `Dec Sprint: Complete foundations & build 1 mini-project`
        : `Dec Sprint: Ship 1 measurable milestone for ${topic}`,
    studies: `Dec Sprint: Finish foundational units & first practice set`,
    health: `Dec Sprint: Complete 16 consistent training sessions`,
    business: `Dec Sprint: Validate idea with 5 target users & draft MVP`,
    growth: `Dec Sprint: Protect ${dailyTime} focus streak for 30 days`,
  };

  const weekTitleByFocus: Record<FocusAreaId, string> = {
    career:
      level === 'Leveling up'
        ? `Week 2: Design & build core deliverable`
        : `Week 2: Set up workspace & complete first milestone`,
    studies: `Week 2: Map study plan & finish Module 1 summary`,
    health: `Week 2: Lock in 3 baseline workouts & sleep routine`,
    business: `Week 2: Outline offer & talk to 3 prospective users`,
    growth: `Week 2: Build daily cue & complete first 5 sessions`,
  };

  const tasksByFocus: Record<FocusAreaId, string[]> = {
    career: [
      `Spend ${stepDuration} defining the exact roadmap for ${topic}`,
      `Complete one ${stepDuration} hands-on practice or code session`,
      `Write down 1 concrete skill gap to tackle this week`,
    ],
    studies: [
      `Spend ${stepDuration} breaking down the core exam or course topics`,
      `Complete one ${stepDuration} active recall or practice block`,
      `Organize notes and schedule tomorrow's review slot`,
    ],
    health: [
      `Complete a ${stepDuration} movement or mobility session today`,
      `Plan your next 3 training windows in your weekly calendar`,
      `Prep hydration and a balanced meal to support recovery`,
    ],
    business: [
      `Spend ${stepDuration} writing a 1-page problem & value brief`,
      `List 5 potential users or peers to ask for honest feedback`,
      `Ship one small visible step (${stepDuration}) on your prototype`,
    ],
    growth: [
      `Protect one distraction-free ${stepDuration} focus block today`,
      `Capture your top 3 priorities before ending the workday`,
      `Review one key insight and define tomorrow's opening step`,
    ],
  };

  const goals: DraftGoalItem[] = [
    {
      id: 'draft-vision',
      level: 'vision',
      label: '5-Year Vision',
      title: vision.trim(),
      shortLabel: '5Y Vision',
      timeframe: '2026 - 2031',
      checked: true,
    },
    {
      id: 'draft-annual',
      level: 'annual',
      label: '1-Year Milestone',
      title: yearTitleByFocus[focusArea.id],
      shortLabel: '2026 Goal',
      timeframe: '2026',
      checked: true,
    },
    {
      id: 'draft-monthly',
      level: 'monthly',
      label: 'Monthly Goal',
      title: monthTitleByFocus[focusArea.id],
      shortLabel: 'Dec',
      timeframe: 'December 2026',
      checked: true,
    },
    {
      id: 'draft-weekly',
      level: 'weekly',
      label: 'Weekly Focus',
      title: weekTitleByFocus[focusArea.id],
      shortLabel: 'Week 2',
      timeframe: 'Week 2 Objective',
      checked: true,
    },
  ];

  const tasks: DraftTaskItem[] = tasksByFocus[focusArea.id].map((title, idx) => ({
    id: `draft-task-${idx + 1}`,
    title,
    tag: `W2 - ${focusArea.tagPrefix}`,
    checked: true,
  }));

  return { goals, tasks };
}

export function OnboardingWizard({
  userName,
  onSkip,
  onComplete,
}: OnboardingWizardProps) {
  const { t } = useI18n();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [focusAreaId, setFocusAreaId] = useState<FocusAreaId>('career');
  const [visionText, setVisionText] = useState('');
  const [startingLevel, setStartingLevel] =
    useState<StartingLevel>('Already have basics');
  const [dailyTime, setDailyTime] =
    useState<DailyTimeCommitment>('30 min / day');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [draftGoals, setDraftGoals] = useState<DraftGoalItem[]>([]);
  const [draftTasks, setDraftTasks] = useState<DraftTaskItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const selectedFocus =
    FOCUS_AREAS.find((f) => f.id === focusAreaId) ?? FOCUS_AREAS[0];

  const progressPct = step * 25;

  const handleGeneratePreview = async () => {
    setStep(4);
    setIsGenerating(true);
    setEditingId(null);

    const effectiveVision =
      visionText.trim() || selectedFocus.suggestions[0];
    if (!visionText.trim()) {
      setVisionText(effectiveVision);
    }

    const templatePlan = buildSmartTemplatePlan({
      focusArea: selectedFocus,
      vision: effectiveVision,
      level: startingLevel,
      dailyTime,
    });

    try {
      const [aiDraft] = await Promise.all([
        generateRoadmapDraft({
          goalText: effectiveVision,
          metrics: [
            `Focus area: ${selectedFocus.label}`,
            `Daily commitment: ${dailyTime}`,
          ],
          startingPoint: startingLevel,
        }),
        new Promise((resolve) => setTimeout(resolve, 450)),
      ]);

      if (aiDraft.source === 'edge' && aiDraft.horizons.length === 4) {
        const labelByLevel: Record<GoalLevel, string> = {
          vision: '5-Year Vision',
          annual: '1-Year Milestone',
          monthly: 'Monthly Goal',
          weekly: 'Weekly Focus',
        };
        const mergedGoals: DraftGoalItem[] = aiDraft.horizons.map((h, i) => ({
          id: `draft-edge-${i}`,
          level: h.level,
          label: labelByLevel[h.level],
          title: h.title,
          shortLabel: h.shortLabel,
          timeframe: h.timeframe,
          checked: true,
        }));
        setDraftGoals(mergedGoals);
      } else {
        setDraftGoals(templatePlan.goals);
      }
      setDraftTasks(templatePlan.tasks);
    } catch {
      setDraftGoals(templatePlan.goals);
      setDraftTasks(templatePlan.tasks);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConfirmJourney = async () => {
    const selectedGoalDrafts = draftGoals.filter((g) => g.checked && g.title.trim());
    const selectedTaskDrafts = draftTasks.filter((t) => t.checked && t.title.trim());

    if (selectedGoalDrafts.length === 0) return;

    setIsSaving(true);
    try {
      const goalsToSave: Goal[] = [];
      let previousGoalId: string | null = null;

      for (const item of selectedGoalDrafts) {
        const id = crypto.randomUUID();
        goalsToSave.push({
          id,
          title: item.title.trim(),
          shortLabel: item.shortLabel,
          level: item.level,
          parentId: previousGoalId,
          progress: 0,
          timeframe: item.timeframe,
          status: 'active',
        });
        previousGoalId = id;
      }

      const targetWeeklyGoal =
        goalsToSave.find((g) => g.level === 'weekly') ??
        goalsToSave[goalsToSave.length - 1];

      const tasksToSave: Task[] = selectedTaskDrafts.map((item) => ({
        id: crypto.randomUUID(),
        title: item.title.trim(),
        goalId: targetWeeklyGoal.id,
        tag: item.tag,
        completed: false,
        isFocus: true,
        dayKey: 'tue',
      }));

      await onComplete(goalsToSave, tasksToSave);
    } finally {
      setIsSaving(false);
    }
  };

  const hasSelectedGoal = draftGoals.some((g) => g.checked && g.title.trim());

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <KhatwaLogo size="sm" />
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Khatwa
            </span>
          </div>

          <button
            type="button"
            onClick={() => void onSkip()}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 cursor-pointer"
          >
            {t('onboarding.skip')}
          </button>
        </div>

        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-indigo-600">{t('onboarding.stepOf', { step, total: 4 })}</span>
            <span className="text-slate-400">{progressPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="mt-6 flex-1 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-8">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-indigo-600">
                  {userName ? `Welcome, ${userName}` : 'Welcome to Khatwa'}
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  What is your #1 priority right now?
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Choose one primary focus area to anchor your roadmap.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {FOCUS_AREAS.map((area) => {
                  const Icon = area.icon;
                  const isSelected = focusAreaId === area.id;
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => setFocusAreaId(area.id)}
                      className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50/60'
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-indigo-50 text-indigo-600'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          {area.label}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {area.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-indigo-600">
                  {selectedFocus.label}
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  Where do you want to be in 5 years?
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Write your big-picture goal or pick a quick suggestion below.
                </p>
              </div>

              <div>
                <label
                  htmlFor="onboarding-vision-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Your 5-Year Vision
                </label>
                <input
                  id="onboarding-vision-input"
                  type="text"
                  value={visionText}
                  onChange={(e) => setVisionText(e.target.value)}
                  placeholder={selectedFocus.suggestions[0]}
                  autoFocus
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-600"
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-500">
                  Quick suggestions for {selectedFocus.label}:
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedFocus.suggestions.map((suggestion) => {
                    const isActive = visionText.trim() === suggestion;
                    return (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setVisionText(suggestion)}
                        className={`rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                          isActive
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
                        }`}
                      >
                        {suggestion}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-indigo-600">
                  Calibrate your pace
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  How much time can you invest daily?
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  We will size your weekly focus and today&apos;s first steps to fit your schedule.
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-700">
                  Current starting point
                </p>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {STARTING_LEVELS.map((item) => {
                    const Icon = item.icon;
                    const isSelected = startingLevel === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setStartingLevel(item.id)}
                        className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                            : 'border-slate-200 bg-white hover:border-indigo-200'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${
                            isSelected ? 'text-indigo-600' : 'text-slate-400'
                          }`}
                        />
                        <p className="mt-2 text-xs font-bold text-slate-900">
                          {item.id}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {item.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-700">
                  Daily time commitment
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {DAILY_TIME_OPTIONS.map((option) => {
                    const isSelected = dailyTime === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setDailyTime(option)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                            : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Personalized Plan</span>
                </div>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  Your Personalized Khatwa Roadmap
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Review, uncheck, or customize any goal or step before starting.
                </p>
              </div>

              {isGenerating ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 py-14 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                  <p className="text-sm font-semibold text-slate-800">
                    Building your Khatwa roadmap...
                  </p>
                  <p className="text-xs text-slate-500">
                    Connecting your 5-year vision to today&apos;s {dailyTime} steps
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                      4-Horizon Goal Thread
                    </h2>
                    {draftGoals.map((goal) => {
                      const isEditing = editingId === goal.id;
                      return (
                        <div
                          key={goal.id}
                          className={`flex items-start gap-3 rounded-2xl border p-3.5 transition ${
                            goal.checked
                              ? 'border-slate-200 bg-white'
                              : 'border-slate-200/70 bg-slate-50 opacity-60'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setDraftGoals((prev) =>
                                prev.map((g) =>
                                  g.id === goal.id ? { ...g, checked: !g.checked } : g
                                )
                              )
                            }
                            aria-label={`Include ${goal.label}`}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition cursor-pointer ${
                              goal.checked
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {goal.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                                {goal.label} • {goal.timeframe}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingId(isEditing ? null : goal.id)
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
                              >
                                <Pencil className="h-3 w-3" />
                                <span>{isEditing ? 'Done' : 'Edit'}</span>
                              </button>
                            </div>
                            {isEditing ? (
                              <input
                                type="text"
                                value={goal.title}
                                onChange={(e) =>
                                  setDraftGoals((prev) =>
                                    prev.map((g) =>
                                      g.id === goal.id
                                        ? { ...g, title: e.target.value }
                                        : g
                                    )
                                  )
                                }
                                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-600"
                              />
                            ) : (
                              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                                {goal.title}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2.5">
                    <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                      Today&apos;s First 3 Steps ({dailyTime})
                    </h2>
                    {draftTasks.map((task) => {
                      const isEditing = editingId === task.id;
                      return (
                        <div
                          key={task.id}
                          className={`flex items-start gap-3 rounded-2xl border p-3.5 transition ${
                            task.checked
                              ? 'border-emerald-200/80 bg-emerald-50/30'
                              : 'border-slate-200/70 bg-slate-50 opacity-60'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setDraftTasks((prev) =>
                                prev.map((t) =>
                                  t.id === task.id ? { ...t, checked: !t.checked } : t
                                )
                              )
                            }
                            aria-label={`Include task ${task.title}`}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition cursor-pointer ${
                              task.checked
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {task.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 border border-slate-200/70">
                                {task.tag}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingId(isEditing ? null : task.id)
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
                              >
                                <Pencil className="h-3 w-3" />
                                <span>{isEditing ? 'Done' : 'Edit'}</span>
                              </button>
                            </div>
                            {isEditing ? (
                              <input
                                type="text"
                                value={task.title}
                                onChange={(e) =>
                                  setDraftTasks((prev) =>
                                    prev.map((t) =>
                                      t.id === task.id
                                        ? { ...t, title: e.target.value }
                                        : t
                                    )
                                  )
                                }
                                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 outline-none focus:border-indigo-600"
                              />
                            ) : (
                              <p className="mt-1 text-sm font-medium text-slate-900">
                                {task.title}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {!hasSelectedGoal && (
                    <p className="text-xs font-medium text-red-600">
                      Please keep at least one goal selected to anchor your roadmap.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
            {step > 1 ? (
              <button
                type="button"
                disabled={isGenerating || isSaving}
                onClick={() => setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 rtl:-scale-x-100" />
                <span>{t('onboarding.back')}</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 && (
              <button
                type="button"
                disabled={step === 2 && !visionText.trim()}
                onClick={() => setStep((prev) => (prev + 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <span>{t('onboarding.next')}</span>
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={() => void handleGeneratePreview()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
              >
                <span>Generate My Roadmap</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 4 && (
              <button
                type="button"
                disabled={isGenerating || isSaving || !hasSelectedGoal}
                onClick={() => void handleConfirmJourney()}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isSaving ? 'Saving...' : 'Start My Journey'}</span>
                {!isSaving && <ArrowRight className="h-4 w-4" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
