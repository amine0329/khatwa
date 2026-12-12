import { useMemo, useState } from 'react';
import {
  Sparkles,
  Send,
  CheckCircle2,
  Circle,
  ArrowRight,
  Check,
  Plus,
  Loader2,
  Pencil,
} from 'lucide-react';
import {
  generateRoadmapDraft,
  generateWeeklyReview,
  sendChatMessage,
  type AIChatMessage,
  type RoadmapDraftResult,
  type RoadmapHorizonDraft,
  type WeeklyReviewResult,
} from '../../services/khatwaAiService';
import type { Goal, Task } from '../../types/khatwa';

type AIView = 'assistant' | 'analysis' | 'draft' | 'review';

interface AIPageProps {
  goals: Goal[];
  tasks: Task[];
  onAcceptRoadmap: (horizons: RoadmapHorizonDraft[]) => void;
  onApplyWeeklyAdjustments: (incompleteTueTaskIds: string[]) => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_DRAFT: RoadmapDraftResult = {
  summary: 'Build a successful software company',
  insight: '4 strategic horizons • Review and edit before accepting.',
  source: 'fallback',
  horizons: [
    {
      level: 'vision',
      title: 'Build a successful software company',
      shortLabel: '5Y Vision',
      timeframe: '2026 - 2031',
      description: 'Create a useful product, earn paying customers, and grow sustainably.',
    },
    {
      level: 'annual',
      title: '2026 Foundation & First Users',
      shortLabel: '2026 Goal',
      timeframe: '2026',
      description: 'Validate a focused problem and ship an MVP people rely on.',
    },
    {
      level: 'monthly',
      title: 'Dec Focus: Interactive Prototype',
      shortLabel: 'Dec',
      timeframe: 'December 2026',
      description: 'Build and test the core workflow with early target users.',
    },
    {
      level: 'weekly',
      title: 'Week 2: Core Screens & Happy Path',
      shortLabel: 'Week 2',
      timeframe: 'Week 2 Objective',
      description: 'Finish the core screens and run an initial usability pass.',
    },
  ],
};

export function AIPage({
  goals,
  tasks,
  onAcceptRoadmap,
  onApplyWeeklyAdjustments,
  onNotify,
}: AIPageProps) {
  const activeVisionGoal = goals.find((g) => g.level === 'vision');
  const activeMonthlyGoal = goals.find(
    (g) => g.level === 'monthly' && g.status === 'active'
  );

  const [view, setView] = useState<AIView>('assistant');
  const [prompt, setPrompt] = useState('');
  const [goalText, setGoalText] = useState(
    activeVisionGoal?.title ?? 'Build a successful software company'
  );
  const [startingPoint, setStartingPoint] = useState('');
  const [analysisInsight, setAnalysisInsight] = useState(
    'Your goal is ambitious and meaningful. It needs measurable milestones before we can estimate a realistic path.'
  );
  const [messages, setMessages] = useState<AIChatMessage[]>([
    {
      sender: 'ai',
      text: "Let's turn your long-term ambition into a realistic plan. What are you working toward?",
    },
    {
      sender: 'user',
      text: 'Build my own software company within 5 years.',
    },
    {
      sender: 'ai',
      text: 'Good direction. To make the roadmap useful, I need to understand your starting point. Where are you right now?',
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  const [metrics, setMetrics] = useState([
    { id: 'm1', label: 'A product people use', checked: true },
    { id: 'm2', label: 'Paying customers', checked: true },
  ]);
  const [newMetricText, setNewMetricText] = useState('');
  const [showMetricInput, setShowMetricInput] = useState(false);

  const [draft, setDraft] = useState<RoadmapDraftResult>(DEFAULT_DRAFT);
  const [draftLoading, setDraftLoading] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const [reviewLoading, setReviewLoading] = useState(false);
  const [customReview, setCustomReview] = useState<WeeklyReviewResult | null>(null);

  const completedCount = useMemo(
    () => tasks.filter((t) => t.completed).length,
    [tasks]
  );
  const incompleteTueTasks = useMemo(
    () => tasks.filter((t) => t.dayKey === 'tue' && !t.completed),
    [tasks]
  );
  const activeDaysCount = useMemo(() => {
    const days = new Set(tasks.filter((t) => t.completed).map((t) => t.dayKey));
    return days.size;
  }, [tasks]);

  const fallbackReview: WeeklyReviewResult = useMemo(() => {
    const carriedCount = incompleteTueTasks.length;
    const monthlyTitle = activeMonthlyGoal?.title ?? 'your monthly goal';
    if (carriedCount === 0 && completedCount > 0) {
      return {
        headline: 'Strong momentum across your plan.',
        summary: `You completed ${completedCount} tasks with zero Today carry-over. Your current pace leaves clean headroom for your next milestone.`,
        suggestions: [
          'Keep 3–4 focused priority tasks per day',
          'Protect one 90-minute deep work block tomorrow',
          'Preview your next milestone on the Roadmap',
        ],
        alignmentNote: `${monthlyTitle} is tracking right on pace.`,
        source: 'fallback',
      };
    }

    return {
      headline:
        carriedCount > 2
          ? 'Your plan was slightly overloaded.'
          : 'Steady progress with open items to carry forward.',
      summary: `You completed ${completedCount} ${completedCount === 1 ? 'task' : 'tasks'}, and ${carriedCount} ${carriedCount === 1 ? 'task remains' : 'tasks remain'} open for Today. Rolling them cleanly to tomorrow keeps your cadence realistic.`,
      suggestions: [
        'Keep 3 priority tasks for tomorrow',
        `Move ${carriedCount || 'remaining'} incomplete Today ${carriedCount === 1 ? 'task' : 'tasks'} to Wed (Dec 9)`,
        'Protect one 90-minute focus block',
      ],
      alignmentNote: `This keeps ${monthlyTitle} on track.`,
      source: 'fallback',
    };
  }, [completedCount, incompleteTueTasks.length, activeMonthlyGoal?.title]);

  const activeReview = customReview ?? fallbackReview;

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || chatLoading) return;

    const updatedHistory: AIChatMessage[] = [
      ...messages,
      { sender: 'user', text: trimmed },
    ];
    setMessages(updatedHistory);
    setPrompt('');
    setStartingPoint(trimmed);
    setChatLoading(true);

    try {
      const res = await sendChatMessage({
        message: trimmed,
        history: updatedHistory,
        goalContext: goalText,
      });

      setMessages((prev) => [...prev, { sender: 'ai', text: res.reply }]);
      if (res.detectedGoal) {
        setGoalText(res.detectedGoal);
      }
      if (res.insight) {
        setAnalysisInsight(res.insight);
      }
    } finally {
      setChatLoading(false);
    }
  };

  const handleAddMetric = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMetricText.trim();
    if (!trimmed) return;

    setMetrics((prev) => [
      ...prev,
      { id: `m-${Date.now()}`, label: trimmed, checked: true },
    ]);
    setNewMetricText('');
    setShowMetricInput(false);
  };

  const handleBuildRoadmap = async () => {
    if (draftLoading) return;
    setDraftLoading(true);
    setEditingIndex(null);

    try {
      const selectedMetrics = metrics
        .filter((m) => m.checked)
        .map((m) => m.label);

      const generated = await generateRoadmapDraft({
        goalText,
        metrics: selectedMetrics,
        startingPoint,
      });

      setDraft(generated);
      setView('draft');
    } finally {
      setDraftLoading(false);
    }
  };

  const handleOpenWeeklyReview = async () => {
    setView('review');
    setReviewLoading(true);
    try {
      const goalsSummary = goals
        .filter((g) => g.status === 'active')
        .map((g) => `${g.shortLabel}: ${g.title} (${g.progress}%)`)
        .join(' | ');

      const result = await generateWeeklyReview({
        completedCount,
        carriedOverCount: incompleteTueTasks.length,
        activeDays: activeDaysCount,
        incompleteTaskTitles: incompleteTueTasks.map((t) => t.title),
        goalsSummary,
        activeMonthlyTitle: activeMonthlyGoal?.title,
      });

      setCustomReview(result);
    } finally {
      setReviewLoading(false);
    }
  };

  const handleTabClick = (nextView: AIView) => {
    if (nextView === 'review') {
      void handleOpenWeeklyReview();
      return;
    }
    setView(nextView);
  };

  const handleUpdateHorizon = (
    index: number,
    field: 'title' | 'description',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      horizons: prev.horizons.map((h, i) =>
        i === index ? { ...h, [field]: value } : h
      ),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
        {[
          { id: 'assistant', label: '1. AI Assistant' },
          { id: 'analysis', label: '2. Goal Analysis' },
          { id: 'draft', label: '3. Roadmap Draft' },
          { id: 'review', label: '4. Weekly Review' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabClick(tab.id as AIView)}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              view === tab.id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {view === 'assistant' && (
        <div className="space-y-5">
          <header>
            <p className="text-xs font-semibold text-indigo-600">Khatwa • AI</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">AI Assistant</h1>
            <p className="mt-1 text-sm text-slate-500">A planning partner that thinks ahead.</p>
          </header>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Proactive planning is on</span>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`rounded-2xl p-3.5 text-sm ${
                  msg.sender === 'user'
                    ? 'ml-auto max-w-md bg-indigo-50 text-indigo-950'
                    : 'max-w-lg bg-slate-50 text-slate-800'
                }`}
              >
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  {msg.sender === 'user' ? 'My Goal' : 'Khatwa AI'}
                </p>
                <p>{msg.text}</p>
              </div>
            ))}

            {chatLoading && (
              <div className="flex max-w-lg items-center gap-2 rounded-2xl bg-slate-50 p-3.5 text-xs font-medium text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                <span>Thinking through your plan...</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              {[
                "I'm learning the basics",
                'I can already build projects',
                'I have a business idea',
              ].map((chip) => (
                <button
                  key={chip}
                  disabled={chatLoading}
                  onClick={() => void handleSend(chip)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:opacity-50 cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend(prompt);
            }}
            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your goal or ask Khatwa anything..."
              className="flex-1 px-3 py-2 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={chatLoading || !prompt.trim()}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {view === 'analysis' && (
        <div className="space-y-4">
          <header>
            <p className="text-xs font-semibold text-indigo-600">Khatwa • AI</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Understand your goal</h1>
            <p className="mt-1 text-sm text-slate-500">A clearer goal creates a stronger plan.</p>
          </header>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-2">
            <label
              htmlFor="goal-analysis-input"
              className="block text-[11px] font-bold tracking-wider text-slate-400 uppercase"
            >
              5-YEAR VISION
            </label>
            <input
              id="goal-analysis-input"
              type="text"
              value={goalText}
              onChange={(e) => setGoalText(e.target.value)}
              placeholder="Enter your long-term goal..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-base font-bold text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white"
            />
            <p className="text-xs text-slate-500">
              Edit your vision directly or refine it in AI Assistant before generating your roadmap.
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Khatwa insight</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-800">{analysisInsight}</p>
            <div className="mt-3 flex gap-2">
              <span className="rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-600">
                LONG-TERM
              </span>
              <span className="rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-600">
                NEEDS MILESTONES
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Define outcomes you can verify.</h3>
              <button
                type="button"
                onClick={() => setShowMetricInput((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add metric</span>
              </button>
            </div>

            {metrics.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  setMetrics((prev) =>
                    prev.map((item) =>
                      item.id === m.id ? { ...item, checked: !item.checked } : item
                    )
                  )
                }
                className="flex w-full items-center justify-between rounded-xl border border-slate-100 p-2.5 text-left text-sm transition hover:border-slate-200 cursor-pointer"
              >
                <span className="flex items-center gap-2 font-medium text-slate-800">
                  {m.checked ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-300" />
                  )}
                  {m.label}
                </span>
                <span className="text-xs font-semibold text-emerald-600">
                  {m.checked ? 'Included' : 'Tap to include'}
                </span>
              </button>
            ))}

            {showMetricInput && (
              <form onSubmit={handleAddMetric} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newMetricText}
                  onChange={(e) => setNewMetricText(e.target.value)}
                  placeholder="e.g., 10 active beta testers"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-indigo-600"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Add
                </button>
              </form>
            )}
          </div>

          <button
            type="button"
            disabled={draftLoading || !goalText.trim()}
            onClick={() => void handleBuildRoadmap()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {draftLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{draftLoading ? 'Building your roadmap...' : 'Build my roadmap'}</span>
          </button>
        </div>
      )}

      {view === 'draft' && (
        <div className="space-y-4">
          <header>
            <p className="text-xs font-semibold text-indigo-600">Khatwa • AI</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Your 4-horizon direction</h1>
            <p className="mt-1 text-sm text-slate-500">A custom draft, built around your goal.</p>
          </header>

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
            <p className="text-[11px] font-bold tracking-wider text-indigo-600 uppercase">
              AI-GENERATED DRAFT
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">{draft.summary}</h2>
            <p className="text-xs text-slate-500">{draft.insight}</p>
          </div>

          <div className="space-y-2.5">
            {draft.horizons.map((item, idx) => {
              const isEditing = editingIndex === idx;
              const stepNum = String(idx + 1).padStart(2, '0');

              return (
                <div key={`${item.level}-${idx}`} className="rounded-2xl border border-slate-200/90 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-600">
                      <span>{stepNum}</span>
                      <span className="text-slate-400 uppercase">{item.level}</span>
                      <span className="text-slate-400">• {item.timeframe}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingIndex(isEditing ? null : idx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>{isEditing ? 'Done' : 'Edit milestone'}</span>
                    </button>
                  </div>

                  {isEditing ? (
                    <div className="mt-2.5 space-y-2">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => handleUpdateHorizon(idx, 'title', e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-600"
                      />
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          handleUpdateHorizon(idx, 'description', e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-600 outline-none focus:border-indigo-600"
                      />
                    </div>
                  ) : (
                    <>
                      <p className="mt-1.5 text-sm font-bold text-slate-900">{item.title}</p>
                      <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={() => onAcceptRoadmap(draft.horizons)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <span>Accept roadmap</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView('assistant')}
              className="w-full rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Adjust with AI
            </button>
          </div>
        </div>
      )}

      {view === 'review' && (
        <div className="space-y-4">
          <header className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-indigo-600">Khatwa • AI</p>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">Weekly review</h1>
              <p className="mt-1 text-sm text-slate-500">A useful reset, not a judgement.</p>
            </div>
            {reviewLoading && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Analyzing...</span>
              </span>
            )}
          </header>

          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 text-center">
            <div>
              <p className="text-2xl font-bold text-emerald-600">{completedCount}</p>
              <p className="text-xs text-slate-500">Tasks done</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-indigo-600">{incompleteTueTasks.length}</p>
              <p className="text-xs text-slate-500">Carried over</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{activeDaysCount}</p>
              <p className="text-xs text-slate-500">Days active</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">{activeReview.headline}</h2>
            <p className="mt-1 text-xs text-slate-600">{activeReview.summary}</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">Make next week more realistic</h3>
            {activeReview.suggestions.map((tip) => (
              <div key={tip} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{tip}</span>
              </div>
            ))}
            <div className="mt-3 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
              {activeReview.alignmentNote}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (incompleteTueTasks.length === 0) {
                onNotify('All Today tasks are already complete or scheduled ahead!');
                return;
              }
              onApplyWeeklyAdjustments(incompleteTueTasks.map((t) => t.id));
            }}
            className="w-full rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
          >
            Apply suggested changes
          </button>
        </div>
      )}
    </div>
  );
}
