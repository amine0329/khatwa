import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Code2,
  Compass,
  Lightbulb,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { BaseKey } from '../../i18n/translations';
import {
  generateRoadmapDraft,
  sendChatMessage,
  type AIChatMessage,
  type RoadmapDraftResult,
  type RoadmapHorizonDraft,
} from '../../services/khatwaAiService';
import type { Goal, Task } from '../../types/khatwa';

interface AIPageProps {
  goals: Goal[];
  tasks: Task[];
  onAcceptRoadmap: (horizons: RoadmapHorizonDraft[]) => void;
  onApplyWeeklyAdjustments: (incompleteTueTaskIds: string[]) => void;
  onNotify: (msg: string) => void;
}

interface DialogueMessage extends AIChatMessage {
  id: string;
  textKey?: BaseKey;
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
      description:
        'Create a useful product, earn paying customers, and grow sustainably.',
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

const DEFAULT_METRICS = ['A product people use', 'Paying customers'];

export function AIPage({
  goals,
  tasks: _tasks,
  onAcceptRoadmap,
  onApplyWeeklyAdjustments: _onApplyWeeklyAdjustments,
  onNotify: _onNotify,
}: AIPageProps) {
  const { t, lang } = useI18n();
  const activeVisionGoal = goals.find((g) => g.level === 'vision');

  const [prompt, setPrompt] = useState('');
  const [goalText, setGoalText] = useState(
    activeVisionGoal?.title ?? 'Build a successful software company'
  );
  const [startingPoint, setStartingPoint] = useState('');
  const [messages, setMessages] = useState<DialogueMessage[]>([
    {
      id: 'init-1',
      sender: 'ai',
      text: "Let's turn your long-term ambition into a realistic plan. What are you working toward?",
      textKey: 'ai.initialMsg1',
    },
    {
      id: 'init-2',
      sender: 'user',
      text: 'Build my own software company within 5 years.',
      textKey: 'ai.initialMsg2',
    },
    {
      id: 'init-3',
      sender: 'ai',
      text: 'Good direction. To make the roadmap useful, I need to understand your starting point. Where are you right now?',
      textKey: 'ai.initialMsg3',
    },
  ]);

  const [hasUserReplied, setHasUserReplied] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [draft, setDraft] = useState<RoadmapDraftResult>(DEFAULT_DRAFT);
  const [draftLoading, setDraftLoading] = useState(false);
  const [showBlueprintInline, setShowBlueprintInline] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const quickReplies = useMemo(
    () => [
      {
        id: 'idea',
        icon: Lightbulb,
        title: t('ai.choice.idea.title'),
        hint: t('ai.choice.idea.hint'),
        promptText: 'I have a business idea',
      },
      {
        id: 'build',
        icon: Code2,
        title: t('ai.choice.build.title'),
        hint: t('ai.choice.build.hint'),
        promptText: 'I can already build projects',
      },
      {
        id: 'basics',
        icon: Compass,
        title: t('ai.choice.basics.title'),
        hint: t('ai.choice.basics.hint'),
        promptText: "I'm learning the basics",
      },
    ],
    [t]
  );

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, chatLoading, showBlueprintInline]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen]);

  const handleSend = async (rawText: string, displayLabel?: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || chatLoading) return;

    const visibleUserText = (displayLabel ?? trimmed).trim();
    const userMsg: DialogueMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: visibleUserText,
    };

    const nextHistory: DialogueMessage[] = [...messages, userMsg];
    setMessages(nextHistory);
    setPrompt('');
    setHasUserReplied(true);
    setStartingPoint(visibleUserText);
    setChatLoading(true);

    let effectiveGoal = goalText;

    try {
      const apiHistory: AIChatMessage[] = nextHistory.map((m) => ({
        sender: m.sender,
        text: m.textKey ? t(m.textKey) : m.text,
      }));

      const res = await sendChatMessage({
        message: trimmed,
        history: apiHistory,
        goalContext: goalText,
      });

      if (res.detectedGoal) {
        effectiveGoal = res.detectedGoal;
        setGoalText(res.detectedGoal);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: res.reply,
        },
      ]);

      setDraftLoading(true);
      try {
        const generated = await generateRoadmapDraft({
          goalText: effectiveGoal,
          metrics: DEFAULT_METRICS,
          startingPoint: visibleUserText,
        });
        setDraft(generated);
        setShowBlueprintInline(true);
      } finally {
        setDraftLoading(false);
      }
    } finally {
      setChatLoading(false);
    }
  };

  const visionHorizon =
    draft.horizons.find((h) => h.level === 'vision') ?? draft.horizons[0];
  const annualHorizon = draft.horizons.find((h) => h.level === 'annual');
  const monthlyHorizon = draft.horizons.find((h) => h.level === 'monthly');
  const weeklyHorizon = draft.horizons.find((h) => h.level === 'weekly');

  return (
    <div
      className={`relative w-full min-h-full flex-1 flex flex-col bg-transparent border-0 rounded-none shadow-none ${
        lang === 'ar' ? 'font-arabic' : ''
      }`}
    >
      {/* Subtle Edge-less Radial Glow (pointer-events-none, fades to transparent before edges) */}
      <div className="ambient-stage" aria-hidden="true">
        <div className="ambient-glow" />
      </div>

      {/* Pure Conversation-First Workspace */}
      <div className="relative z-10 w-full max-w-[820px] mx-auto px-4 sm:px-8 flex-1 flex flex-col justify-between min-h-[calc(100vh-7rem)] bg-transparent border-0 rounded-none shadow-none">
        {/* Centered Ambient Hero Header */}
        <header className="relative text-center pt-2 sm:pt-4 pb-6 sm:pb-8">
          <div className="hero-halo" aria-hidden="true" />
          <div className="relative z-10 flex flex-col items-center">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-subtle mb-4">
              <span className="text-[11.5px] font-semibold tracking-wide text-indigo-600 dark:text-violet-200">
                {t('ai.eyebrowBrand')}
              </span>
              <span className="w-px h-3 bg-slate-300 dark:bg-white/15" />
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-slate-700 dark:text-white/90">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="live-dot-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                </span>
                <span>{t('ai.proactiveOn')}</span>
              </span>
            </div>

            <h1 className="font-display text-[34px] sm:text-[42px] font-bold tracking-tight leading-none bg-gradient-to-b from-slate-900 via-slate-800 to-indigo-700 dark:from-white dark:via-white dark:to-violet-200/80 bg-clip-text text-transparent mb-2.5">
              {t('ai.title')}
            </h1>
            <p className="text-[15px] text-slate-600 dark:text-[#b4bcd4] max-w-md">
              {t('ai.subtitle')}
            </p>
          </div>
        </header>

        {/* Floating Dialogue Stream */}
        <div
          ref={chatScrollRef}
          className="flex-1 space-y-6 pb-8 overflow-y-auto"
        >
          {messages.map((msg) => {
            const displayText = msg.textKey ? t(msg.textKey) : msg.text;
            if (msg.sender === 'ai') {
              return (
                <div
                  key={msg.id}
                  className="group flex items-start gap-3.5 max-w-[92%] sm:max-w-[82%] fade-in-up"
                >
                  <div className="ai-orb w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-white">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="border-s border-transparent group-hover:border-violet-400/40 ps-3.5 -ms-1 transition-colors">
                    <div className="text-[10.5px] font-semibold tracking-[0.14em] uppercase text-indigo-600 dark:text-violet-300/90 mb-1.5">
                      {t('ai.senderAi')}
                    </div>
                    <p
                      dir="auto"
                      className="text-[15.5px] leading-[1.68] text-slate-800 dark:text-white/95 m-0 [unicode-bidi:plaintext]"
                    >
                      {displayText}
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex flex-col items-end fade-in-up">
                <div className="text-[10.5px] font-semibold tracking-[0.14em] uppercase text-indigo-700/85 dark:text-[#c7d2fe]/90 mb-1.5 me-2">
                  {t('ai.senderUser')}
                </div>
                <div className="my-goal-bubble max-w-[86%] sm:max-w-[74%] rounded-[22px] rounded-se-md px-5 py-3.5 text-[15px] leading-relaxed text-slate-900 dark:text-white font-medium">
                  <p dir="auto" className="m-0 [unicode-bidi:plaintext]">
                    {displayText}
                  </p>
                </div>
              </div>
            );
          })}

          {(chatLoading || draftLoading) && (
            <div className="flex items-start gap-3 fade-in-up">
              <div className="ai-orb w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-white">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="pt-1">
                <div className="text-[10.5px] font-semibold tracking-[0.12em] uppercase text-indigo-600 dark:text-violet-300/90 mb-1.5">
                  {t('ai.senderAi')}
                </div>
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl glass-subtle">
                  <span className="typing-dot w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-violet-300" />
                  <span className="typing-dot w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-violet-300" />
                  <span className="typing-dot w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-violet-300" />
                </div>
              </div>
            </div>
          )}

          {/* 3 Tactile Quick-Reply Choice Cards */}
          {!hasUserReplied && !chatLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 sm:ps-11 fade-in-up">
              {quickReplies.map((q) => {
                const Icon = q.icon;
                return (
                  <button
                    key={q.id}
                    type="button"
                    disabled={chatLoading}
                    onClick={() => void handleSend(q.promptText, q.title)}
                    className="choice-card text-start rounded-2xl p-4 flex flex-col gap-2.5 group cursor-pointer disabled:opacity-50"
                  >
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/10 dark:bg-violet-500/15 border border-indigo-400/20 dark:border-violet-300/20 flex items-center justify-center text-indigo-600 dark:text-violet-300 group-hover:text-white group-hover:bg-indigo-600 dark:group-hover:bg-violet-500/35 transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div
                        dir="auto"
                        className="text-[13.5px] font-semibold text-slate-900 dark:text-white leading-snug mb-0.5 [unicode-bidi:plaintext]"
                      >
                        {q.title}
                      </div>
                      <div
                        dir="auto"
                        className="text-[11.5px] text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-violet-200/80 transition-colors [unicode-bidi:plaintext]"
                      >
                        {q.hint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Inline "Blueprint Ready" Artifact Card */}
          {showBlueprintInline && !chatLoading && !draftLoading && (
            <div className="sm:ps-11 fade-in-up">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setIsModalOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsModalOpen(true);
                  }
                }}
                className="glass-panel cursor-pointer rounded-2xl p-5 border-violet-400/25 hover:border-violet-400/50 transition-all group"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                  <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-violet-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>{t('ai.blueprint.ready')}</span>
                  </div>
                  <span className="text-[12px] font-medium text-indigo-600 dark:text-violet-300 group-hover:text-indigo-800 dark:group-hover:text-white inline-flex items-center gap-1.5 transition-colors">
                    <span>{t('ai.blueprint.openPreview')}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12.5px]">
                  <div className="rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.03] border border-slate-900/[0.06] dark:border-white/[0.06] p-3">
                    <div className="text-[10.5px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      {t('ai.blueprint.vision')}
                    </div>
                    <div
                      dir="auto"
                      className="font-semibold text-slate-900 dark:text-white truncate [unicode-bidi:plaintext]"
                    >
                      {visionHorizon?.title ?? goalText}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.03] border border-slate-900/[0.06] dark:border-white/[0.06] p-3">
                    <div className="text-[10.5px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      {t('ai.blueprint.horizon')}
                    </div>
                    <div
                      dir="auto"
                      className="font-semibold text-slate-800 dark:text-white/90 truncate [unicode-bidi:plaintext]"
                    >
                      {visionHorizon?.timeframe ?? '2026 - 2031'}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.03] border border-slate-900/[0.06] dark:border-white/[0.06] p-3">
                    <div className="text-[10.5px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      {t('ai.blueprint.month1Focus')}
                    </div>
                    <div
                      dir="auto"
                      className="font-semibold text-emerald-600 dark:text-emerald-300 truncate [unicode-bidi:plaintext]"
                    >
                      {monthlyHorizon?.title ?? draft.summary}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Anchored Floating Command Dock */}
        <div className="pt-2 pb-1 mt-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend(prompt);
            }}
            className="composer-shell rounded-[20px] p-2.5 ps-4 flex items-center gap-3"
          >
            <Sparkles className="w-4 h-4 text-indigo-500 dark:text-violet-300/85 shrink-0" />
            <input
              type="text"
              dir="auto"
              autoComplete="off"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t('ai.inputPlaceholder')}
              className="flex-1 bg-transparent border-0 outline-none text-[14px] text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-[#9ca5c2] min-w-0 py-1.5 [unicode-bidi:plaintext]"
            />
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-slate-900/[0.05] dark:bg-white/[0.07] border border-slate-900/[0.1] dark:border-white/[0.14] text-[10.5px] font-medium text-slate-600 dark:text-[#b4bcd4] shrink-0">
              {t('ai.enterHint')}
            </span>
            <button
              type="submit"
              disabled={chatLoading || !prompt.trim()}
              aria-label={t('ai.sendAria')}
              className="btn-electric w-10 h-10 rounded-[14px] flex items-center justify-center text-white shrink-0 disabled:opacity-45 cursor-pointer"
            >
              <Send className="w-4 h-4 rtl:-scale-x-100" />
            </button>
          </form>
          <p className="text-center text-[11.5px] text-slate-600 dark:text-[#9ea7c2] mt-2.5">
            {t('ai.composerCaption')}
          </p>
        </div>
      </div>

      {/* Blueprint Preview Modal */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-3xl max-w-xl w-full p-6 sm:p-7 relative fade-in-up border border-slate-200 dark:border-white/15"
          >
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              aria-label={t('common.close')}
              className="absolute top-5 end-5 w-8 h-8 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.06] hover:bg-slate-900/[0.1] dark:hover:bg-white/[0.12] flex items-center justify-center text-slate-600 dark:text-slate-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 dark:bg-violet-500/15 border border-indigo-400/25 dark:border-violet-400/25 text-[11px] font-medium text-indigo-700 dark:text-violet-200 mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>{t('ai.modal.badge')}</span>
            </div>

            <h3
              dir="auto"
              className="font-display text-xl font-bold text-slate-900 dark:text-white mb-1 [unicode-bidi:plaintext]"
            >
              {draft.summary}
            </h3>
            <p className="text-[13px] text-slate-600 dark:text-slate-400 mb-5">
              {t('ai.modal.subtitle')}
            </p>

            <div className="space-y-3">
              {/* Vision */}
              <div className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.035] border border-slate-900/[0.07] dark:border-white/[0.08] p-4">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-violet-300 mb-1">
                  {t('ai.modal.visionLabel')}
                </div>
                <div
                  dir="auto"
                  className="text-[14.5px] font-semibold text-slate-900 dark:text-white [unicode-bidi:plaintext]"
                >
                  {visionHorizon?.title ?? goalText}
                </div>
                {visionHorizon?.description && (
                  <p
                    dir="auto"
                    className="mt-1 text-[12.5px] text-slate-600 dark:text-slate-400 [unicode-bidi:plaintext]"
                  >
                    {visionHorizon.description}
                  </p>
                )}
              </div>

              {/* Starting Point + Horizon */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.03] border border-slate-900/[0.06] dark:border-white/[0.07] p-3.5">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    {t('ai.modal.startingPoint')}
                  </div>
                  <div
                    dir="auto"
                    className="text-[13px] font-medium text-emerald-600 dark:text-emerald-300 [unicode-bidi:plaintext]"
                  >
                    {startingPoint || t('ai.modal.inDiscovery')}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.03] border border-slate-900/[0.06] dark:border-white/[0.07] p-3.5">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    {t('ai.modal.horizonLabel')}
                  </div>
                  <div
                    dir="auto"
                    className="text-[13px] font-medium text-slate-800 dark:text-white/90 [unicode-bidi:plaintext]"
                  >
                    {visionHorizon?.timeframe ?? '2026 - 2031'}
                  </div>
                </div>
              </div>

              {/* Highlighted Month 1 Focus + Weekly/Annual Breakdown */}
              <div className="rounded-2xl bg-indigo-500/[0.07] dark:bg-violet-500/[0.09] border border-indigo-400/25 dark:border-violet-400/25 p-4">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-violet-200 mb-1">
                  {t('ai.modal.month1Heading')}
                </div>
                <div
                  dir="auto"
                  className="text-[13.5px] font-semibold text-slate-900 dark:text-white mb-2 [unicode-bidi:plaintext]"
                >
                  {monthlyHorizon?.title ?? draft.summary}
                </div>
                <ul className="space-y-1.5 text-[12.5px] text-slate-700 dark:text-slate-400">
                  {annualHorizon && (
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-violet-400 mt-1.5 shrink-0" />
                      <span dir="auto" className="[unicode-bidi:plaintext]">
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          {annualHorizon.shortLabel}:
                        </strong>{' '}
                        {annualHorizon.title}
                      </span>
                    </li>
                  )}
                  {monthlyHorizon?.description && (
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-violet-400 mt-1.5 shrink-0" />
                      <span dir="auto" className="[unicode-bidi:plaintext]">
                        {monthlyHorizon.description}
                      </span>
                    </li>
                  )}
                  {weeklyHorizon && (
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 mt-1.5 shrink-0" />
                      <span dir="auto" className="[unicode-bidi:plaintext]">
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          {weeklyHorizon.shortLabel || t('ai.modal.weekAction')}:
                        </strong>{' '}
                        {weeklyHorizon.title}
                      </span>
                    </li>
                  )}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-[13px] font-medium text-slate-700 dark:text-slate-400 bg-slate-900/[0.05] dark:bg-white/[0.05] hover:bg-slate-900/[0.1] dark:hover:bg-white/[0.1] border border-slate-900/[0.08] dark:border-white/[0.08] cursor-pointer"
              >
                {t('common.close')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onAcceptRoadmap(draft.horizons);
                  setIsModalOpen(false);
                }}
                className="btn-electric px-4 py-2 rounded-xl text-[13px] font-semibold text-white cursor-pointer"
              >
                {t('ai.modal.saveBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
