import { describe, it, expect, vi, afterEach } from 'vitest';
import { calculateWeeklyReview } from './weeklyReview';
import type { Goal, LifeArea, Task } from '../../types/khatwa';

function makeArea(overrides: Partial<LifeArea> & Pick<LifeArea, 'id' | 'name'>): LifeArea {
  return {
    icon: 'Briefcase',
    color: 'indigo',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeGoal(overrides: Partial<Goal> & Pick<Goal, 'id' | 'level'>): Goal {
  return {
    title: `Goal ${overrides.id}`,
    shortLabel: `G-${overrides.id}`,
    parentId: null,
    progress: 0,
    timeframe: 'Week 1',
    status: 'active',
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> & Pick<Task, 'id' | 'goalId'>): Task {
  return {
    title: `Task ${overrides.id}`,
    tag: 'work',
    completed: false,
    isFocus: false,
    dayKey: 'mon',
    ...overrides,
  };
}

describe('calculateWeeklyReview', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('handles empty inputs safely with zero division guards and null fallbacks', () => {
    const summary = calculateWeeklyReview({
      tasks: [],
      goals: [],
      lifeAreas: [],
      weeklyReviewDay: 'friday',
      now: new Date(2026, 11, 16), // Wednesday Dec 16, 2026
    });

    expect(summary.completedTasks).toBe(0);
    expect(summary.totalTasks).toBe(0);
    expect(summary.remainingTasks).toBe(0);
    expect(summary.completionRate).toBe(0);
    expect(Number.isNaN(summary.completionRate)).toBe(false);
    expect(summary.plannedMinutes).toBe(0);
    expect(summary.completedMinutes).toBe(0);
    expect(summary.hasDurationData).toBe(false);
    expect(summary.topLifeArea).toBeNull();
    expect(summary.activeGoalsAvgProgress).toBeNull();
    expect(summary.weekStart).toBe('monday');
    expect(summary.isEmpty).toBe(true);
  });

  it('calculates completionRate, remainingTasks, and durationMinutes accurately', () => {
    const tasks: Task[] = [
      makeTask({ id: 't1', goalId: 'g1', completed: true, durationMinutes: 30 }),
      makeTask({ id: 't2', goalId: 'g1', completed: true }), // missing duration
      makeTask({ id: 't3', goalId: 'g1', completed: false, durationMinutes: 45 }),
      makeTask({ id: 't4', goalId: 'g1', completed: true, durationMinutes: -10 }), // invalid ignored
      makeTask({ id: 't5', goalId: 'g1', completed: false, durationMinutes: Number.NaN }), // NaN ignored
    ];

    const summary = calculateWeeklyReview({
      tasks,
      goals: [],
      lifeAreas: [],
      weeklyReviewDay: 'sunday',
      weekStart: 'saturday',
      now: new Date(2026, 11, 20),
    });

    expect(summary.totalTasks).toBe(5);
    expect(summary.completedTasks).toBe(3);
    expect(summary.remainingTasks).toBe(2);
    expect(summary.completionRate).toBe(60);
    expect(summary.plannedMinutes).toBe(75);
    expect(summary.completedMinutes).toBe(30);
    expect(summary.hasDurationData).toBe(true);
    expect(summary.weekStart).toBe('saturday');
    expect(summary.isEmpty).toBe(false);
  });

  it('selects topLifeArea by completed task count and preserves custom name untouched', () => {
    const lifeAreas: LifeArea[] = [
      makeArea({ id: 'a1', name: 'Deep Work & Craft' }),
      makeArea({ id: 'a2', name: 'الصحة واللياقة' }),
    ];
    const goals: Goal[] = [
      makeGoal({ id: 'g1', level: 'weekly', lifeAreaId: 'a1' }),
      makeGoal({ id: 'g2', level: 'weekly', lifeAreaId: 'a2' }),
    ];
    const tasks: Task[] = [
      makeTask({ id: 't1', goalId: 'g1', completed: true }),
      makeTask({ id: 't2', goalId: 'g2', completed: true }),
      makeTask({ id: 't3', goalId: 'g2', completed: true }),
      makeTask({ id: 't4', goalId: 'g1', completed: false }),
    ];

    const summary = calculateWeeklyReview({
      tasks,
      goals,
      lifeAreas,
      weeklyReviewDay: 'friday',
      now: new Date(2026, 11, 16),
    });

    expect(summary.topLifeArea).toEqual({
      id: 'a2',
      name: 'الصحة واللياقة',
      completedCount: 2,
    });
  });

  it('falls back to highest-progress active goal for topLifeArea when no tasks are completed', () => {
    const lifeAreas: LifeArea[] = [
      makeArea({ id: 'a1', name: 'Career' }),
      makeArea({ id: 'a2', name: 'Health' }),
    ];
    const goals: Goal[] = [
      makeGoal({ id: 'g1', level: 'weekly', lifeAreaId: 'a1', status: 'active', progress: 25 }),
      makeGoal({ id: 'g2', level: 'weekly', lifeAreaId: 'a2', status: 'active', progress: 80 }),
      makeGoal({ id: 'g3', level: 'weekly', lifeAreaId: 'a1', status: 'locked', progress: 100 }),
    ];

    const summary = calculateWeeklyReview({
      tasks: [makeTask({ id: 't1', goalId: 'g1', completed: false })],
      goals,
      lifeAreas,
      weeklyReviewDay: 'friday',
      now: new Date(2026, 11, 16),
    });

    expect(summary.topLifeArea).toEqual({
      id: 'a2',
      name: 'Health',
      completedCount: 0,
    });
  });

  it('computes activeGoalsAvgProgress only from active weekly goals', () => {
    const goals: Goal[] = [
      makeGoal({ id: 'w1', level: 'weekly', status: 'active', progress: 25 }),
      makeGoal({ id: 'w2', level: 'weekly', status: 'active', progress: 50 }),
      makeGoal({ id: 'w3', level: 'weekly', status: 'locked', progress: 100 }),
      makeGoal({ id: 'm1', level: 'monthly', status: 'active', progress: 90 }),
    ];

    const summary = calculateWeeklyReview({
      tasks: [],
      goals,
      lifeAreas: [],
      weeklyReviewDay: 'friday',
      now: new Date(2026, 11, 16),
    });

    // (25 + 50) / 2 = 37.5 -> 38
    expect(summary.activeGoalsAvgProgress).toBe(38);
  });

  it('computes isReviewDay and nextReviewDate for friday and sunday before, on, and after review day', () => {
    // Wednesday Dec 16, 2026 (before Friday Dec 18 and Sunday Dec 20)
    const wednesday = new Date(2026, 11, 16);
    const wedFri = calculateWeeklyReview({
      tasks: [],
      goals: [],
      lifeAreas: [],
      weeklyReviewDay: 'friday',
      now: wednesday,
    });
    expect(wedFri.isReviewDay).toBe(false);
    expect(wedFri.nextReviewDate).toEqual(new Date(2026, 11, 18));

    const wedSun = calculateWeeklyReview({
      tasks: [],
      goals: [],
      lifeAreas: [],
      weeklyReviewDay: 'sunday',
      now: wednesday,
    });
    expect(wedSun.isReviewDay).toBe(false);
    expect(wedSun.nextReviewDate).toEqual(new Date(2026, 11, 20));

    // On Friday Dec 18, 2026
    const friday = new Date(2026, 11, 18);
    const friFri = calculateWeeklyReview({
      tasks: [],
      goals: [],
      lifeAreas: [],
      weeklyReviewDay: 'friday',
      now: friday,
    });
    expect(friFri.isReviewDay).toBe(true);
    expect(friFri.nextReviewDate).toEqual(new Date(2026, 11, 18));

    // Saturday Dec 19, 2026 (after Friday -> next Friday is Dec 25)
    const saturday = new Date(2026, 11, 19);
    const satFri = calculateWeeklyReview({
      tasks: [],
      goals: [],
      lifeAreas: [],
      weeklyReviewDay: 'friday',
      now: saturday,
    });
    expect(satFri.isReviewDay).toBe(false);
    expect(satFri.nextReviewDate).toEqual(new Date(2026, 11, 25));

    // On Sunday Dec 20, 2026 using fake timers (default `now`)
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 20, 10, 0, 0));
    const sunSun = calculateWeeklyReview({
      tasks: [],
      goals: [],
      lifeAreas: [],
      weeklyReviewDay: 'sunday',
    });
    expect(sunSun.isReviewDay).toBe(true);
    expect(sunSun.nextReviewDate).toEqual(new Date(2026, 11, 20));

    // Monday Dec 21, 2026 (after Sunday -> next Sunday is Dec 27)
    vi.setSystemTime(new Date(2026, 11, 21, 10, 0, 0));
    const monSun = calculateWeeklyReview({
      tasks: [],
      goals: [],
      lifeAreas: [],
      weeklyReviewDay: 'sunday',
    });
    expect(monSun.isReviewDay).toBe(false);
    expect(monSun.nextReviewDate).toEqual(new Date(2026, 11, 27));
  });
});
