import { supabase } from './supabase';
import type { GoalLevel } from '../types/khatwa';

export interface AIChatMessage {
  sender: 'ai' | 'user';
  text: string;
}

export interface AIChatResult {
  reply: string;
  detectedGoal?: string;
  insight?: string;
  source: 'edge' | 'fallback';
}

export interface RoadmapHorizonDraft {
  level: GoalLevel;
  title: string;
  shortLabel: string;
  timeframe: string;
  description: string;
}

export interface RoadmapDraftResult {
  summary: string;
  insight: string;
  horizons: RoadmapHorizonDraft[];
  source: 'edge' | 'fallback';
}

export interface WeeklyReviewResult {
  headline: string;
  summary: string;
  suggestions: string[];
  alignmentNote: string;
  source: 'edge' | 'fallback';
}

function summarizePhrase(input: string, maxWords = 5): string {
  const cleaned = input
    .trim()
    .replace(/^(i want to|my goal is to|build|launch|create)\s+/i, '')
    .replace(/[.!?]+$/, '');
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'Core Milestone';
  return words.slice(0, maxWords).join(' ');
}

function capitalize(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function buildFallbackChat(
  message: string,
  goalContext: string
): AIChatResult {
  const lower = message.toLowerCase();

  if (lower.includes('learning') || lower.includes('basics') || lower.includes('beginner')) {
    return {
      reply: `Starting from the basics gives us a clear runway. For "${goalContext}", I recommend pairing 30 minutes of deliberate practice with one small weekly build so momentum stays tangible.`,
      insight:
        'Your goal benefits from skill-first weekly milestones before scaling complexity.',
      source: 'fallback',
    };
  }

  if (lower.includes('already build') || lower.includes('projects') || lower.includes('experience')) {
    return {
      reply: `Since you already have building momentum, we can compress the early learning phase for "${goalContext}" and focus this month on validating a tight prototype with real users.`,
      insight:
        'Your technical readiness lets you skip basics and validate a focused MVP this month.',
      source: 'fallback',
    };
  }

  if (lower.includes('idea') || lower.includes('business') || lower.includes('customers')) {
    return {
      reply: `Having a concrete idea makes planning much sharper. Next, let's anchor "${goalContext}" to verifiable outcomes in Goal Analysis and map this week's first validation step.`,
      insight:
        'Anchor your idea with 2–3 measurable customer outcomes before committing to a full build.',
      source: 'fallback',
    };
  }

  const trimmed = message.trim();
  const looksLikeGoal = trimmed.split(/\s+/).length >= 3;
  const nextGoal = looksLikeGoal ? capitalize(trimmed.replace(/[.!?]+$/, '')) : goalContext;

  return {
    reply: `Got it — I've calibrated your plan around "${nextGoal}". Review the outcomes under Goal Analysis, then click "Build my roadmap" to generate a 4-horizon draft.`,
    detectedGoal: looksLikeGoal ? nextGoal : undefined,
    insight: `Breaking "${summarizePhrase(nextGoal, 6)}" into weekly shippable steps keeps your long-term vision realistic.`,
    source: 'fallback',
  };
}

function buildFallbackRoadmap(
  goalText: string,
  metrics: string[],
  startingPoint: string
): RoadmapDraftResult {
  const cleanGoal = capitalize(goalText.trim().replace(/[.!?]+$/, '')) ||
    'Build a successful software company';
  const shortTopic = capitalize(summarizePhrase(cleanGoal, 4));
  const primaryMetric = metrics[0] ?? 'first measurable milestone';
  const secondaryMetric = metrics[1] ?? 'consistent weekly execution';
  const startNote = startingPoint.trim()
    ? `tailored from "${summarizePhrase(startingPoint, 5)}"`
    : 'focused on immediate weekly momentum';

  return {
    summary: cleanGoal,
    insight: `Structured 4-horizon path ${startNote}, anchored to ${primaryMetric.toLowerCase()}.`,
    horizons: [
      {
        level: 'vision',
        title: cleanGoal,
        shortLabel: '5Y Vision',
        timeframe: '2026 - 2031',
        description: `Long-term direction centered on ${primaryMetric.toLowerCase()} and ${secondaryMetric.toLowerCase()}.`,
      },
      {
        level: 'annual',
        title: `2026 Milestone: ${shortTopic}`,
        shortLabel: '2026 Goal',
        timeframe: '2026',
        description: `Establish core foundations and prove ${primaryMetric.toLowerCase()} within the first year.`,
      },
      {
        level: 'monthly',
        title: `Dec Focus: Validate ${shortTopic}`,
        shortLabel: 'Dec',
        timeframe: 'December 2026',
        description: `Ship a focused milestone this month that directly advances ${primaryMetric.toLowerCase()}.`,
      },
      {
        level: 'weekly',
        title: `Week 2: First Step on ${shortTopic}`,
        shortLabel: 'Week 2',
        timeframe: 'Week 2 Objective',
        description: `Complete the smallest concrete deliverable (${startNote}) to build daily momentum.`,
      },
    ],
    source: 'fallback',
  };
}

function buildFallbackWeeklyReview(params: {
  completedCount: number;
  carriedOverCount: number;
  activeDays: number;
  incompleteTaskTitles: string[];
  activeMonthlyTitle?: string;
}): WeeklyReviewResult {
  const {
    completedCount,
    carriedOverCount,
    incompleteTaskTitles,
    activeMonthlyTitle,
  } = params;

  const monthlyRef = activeMonthlyTitle || 'your monthly goal';

  if (carriedOverCount === 0 && completedCount > 0) {
    return {
      headline: 'Strong momentum across your plan.',
      summary: `You completed all ${completedCount} scheduled tasks with zero carryover. Your current pace leaves clean headroom for your next milestone.`,
      suggestions: [
        'Keep 3–4 focused priority tasks per day',
        'Protect one 90-minute deep work block tomorrow',
        'Review your next weekly milestone on the Roadmap',
      ],
      alignmentNote: `${monthlyRef} is tracking right on pace.`,
      source: 'fallback',
    };
  }

  if (carriedOverCount > 2) {
    const firstTask = incompleteTaskTitles[0]
      ? `"${incompleteTaskTitles[0]}"`
      : 'your top priority task';
    return {
      headline: 'Your plan was slightly overloaded.',
      summary: `You completed ${completedCount} ${completedCount === 1 ? 'task' : 'tasks'}, while ${carriedOverCount} remained open. Trimming today's queue protects consistency without burning out.`,
      suggestions: [
        `Prioritize ${firstTask} first thing tomorrow`,
        `Roll over ${carriedOverCount} unfinished Today tasks to Wed (Dec 9)`,
        'Protect one 90-minute focus block for deep work',
      ],
      alignmentNote: `Rebalancing keeps ${monthlyRef} steadily on track.`,
      source: 'fallback',
    };
  }

  return {
    headline: 'Steady progress with a light carry-over.',
    summary: `You finished ${completedCount} ${completedCount === 1 ? 'task' : 'tasks'} and have ${carriedOverCount} open item${carriedOverCount === 1 ? '' : 's'} remaining. A clean rollover will reset tomorrow without losing momentum.`,
    suggestions: [
      'Keep 3 priority tasks for tomorrow',
      `Move ${carriedOverCount || 'remaining'} open Today task${carriedOverCount === 1 ? '' : 's'} to Wed (Dec 9)`,
      'Protect one 60–90 minute focus block',
    ],
    alignmentNote: `This keeps ${monthlyRef} on track.`,
    source: 'fallback',
  };
}

async function invokeEdgeFunction<T>(
  action: 'chat' | 'generate_roadmap' | 'weekly_review',
  payload: Record<string, unknown>
): Promise<T | null> {
  if (!supabase) {
    return null;
  }

  try {
    const { data, error } = await supabase.functions.invoke<T>('khatwa-ai', {
      body: { action, payload },
    });
    if (error || !data) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function sendChatMessage(params: {
  message: string;
  history: AIChatMessage[];
  goalContext: string;
}): Promise<AIChatResult> {
  const edgeData = await invokeEdgeFunction<{
    reply?: string;
    detectedGoal?: string;
    insight?: string;
  }>('chat', {
    message: params.message,
    history: params.history.slice(-6),
    goalContext: params.goalContext,
  });

  if (edgeData?.reply) {
    return {
      reply: edgeData.reply,
      detectedGoal: edgeData.detectedGoal,
      insight: edgeData.insight,
      source: 'edge',
    };
  }

  return buildFallbackChat(params.message, params.goalContext);
}

export async function generateRoadmapDraft(params: {
  goalText: string;
  metrics: string[];
  startingPoint: string;
}): Promise<RoadmapDraftResult> {
  const edgeData = await invokeEdgeFunction<{
    summary?: string;
    insight?: string;
    horizons?: RoadmapHorizonDraft[];
  }>('generate_roadmap', {
    goalText: params.goalText,
    metrics: params.metrics,
    startingPoint: params.startingPoint,
  });

  if (
    edgeData?.horizons &&
    Array.isArray(edgeData.horizons) &&
    edgeData.horizons.length === 4
  ) {
    return {
      summary: edgeData.summary ?? params.goalText,
      insight:
        edgeData.insight ??
        '4 strategic horizons structured from your goal and metrics.',
      horizons: edgeData.horizons,
      source: 'edge',
    };
  }

  return buildFallbackRoadmap(
    params.goalText,
    params.metrics,
    params.startingPoint
  );
}

export async function generateWeeklyReview(params: {
  completedCount: number;
  carriedOverCount: number;
  activeDays: number;
  incompleteTaskTitles: string[];
  goalsSummary: string;
  activeMonthlyTitle?: string;
}): Promise<WeeklyReviewResult> {
  const edgeData = await invokeEdgeFunction<{
    headline?: string;
    summary?: string;
    suggestions?: string[];
    alignmentNote?: string;
  }>('weekly_review', {
    completedCount: params.completedCount,
    carriedOverCount: params.carriedOverCount,
    activeDays: params.activeDays,
    incompleteTaskTitles: params.incompleteTaskTitles,
    goalsSummary: params.goalsSummary,
  });

  if (edgeData?.headline && Array.isArray(edgeData.suggestions)) {
    return {
      headline: edgeData.headline,
      summary: edgeData.summary ?? '',
      suggestions: edgeData.suggestions,
      alignmentNote:
        edgeData.alignmentNote ?? 'This keeps your monthly goal on track.',
      source: 'edge',
    };
  }

  return buildFallbackWeeklyReview(params);
}
