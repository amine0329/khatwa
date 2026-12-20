import { describe, it, expect } from 'vitest';
import { recalculateGoalsProgress } from './progressCascade';
import type { Goal, Task } from '../../types/khatwa';

function makeGoal(overrides: Partial<Goal> & Pick<Goal, 'id' | 'level'>): Goal {
  return {
    title: `Goal ${overrides.id}`,
    shortLabel: `G-${overrides.id}`,
    parentId: null,
    progress: 0,
    timeframe: '2026',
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

describe('recalculateGoalsProgress', () => {
  it('handles empty goals and empty tasks without crashing or producing NaN', () => {
    expect(recalculateGoalsProgress([], [])).toEqual([]);

    const goals = [
      makeGoal({ id: 'v1', level: 'vision', progress: 50 }),
      makeGoal({ id: 'w1', level: 'weekly', parentId: 'v1', progress: 80 }),
    ];
    const result = recalculateGoalsProgress(goals, []);

    expect(result).toHaveLength(2);
    expect(result[0].progress).toBe(0);
    expect(result[1].progress).toBe(0);
    expect(Number.isNaN(result[0].progress)).toBe(false);
    expect(Number.isNaN(result[1].progress)).toBe(false);
  });

  it('cascades task completion bottom-up from weekly -> monthly -> annual -> vision', () => {
    const goals: Goal[] = [
      makeGoal({ id: 'v1', level: 'vision' }),
      makeGoal({ id: 'a1', level: 'annual', parentId: 'v1' }),
      makeGoal({ id: 'm1', level: 'monthly', parentId: 'a1' }),
      makeGoal({ id: 'w1', level: 'weekly', parentId: 'm1' }),
      makeGoal({ id: 'w2', level: 'weekly', parentId: 'm1' }),
    ];

    const tasks: Task[] = [
      makeTask({ id: 't1', goalId: 'w1', completed: true }),
      makeTask({ id: 't2', goalId: 'w1', completed: true }),
      makeTask({ id: 't3', goalId: 'w2', completed: false }),
      makeTask({ id: 't4', goalId: 'w2', completed: false }),
    ];

    const result = recalculateGoalsProgress(goals, tasks);
    const byId = new Map(result.map((g) => [g.id, g]));

    expect(byId.get('w1')?.progress).toBe(100);
    expect(byId.get('w2')?.progress).toBe(0);
    expect(byId.get('m1')?.progress).toBe(50);
    expect(byId.get('a1')?.progress).toBe(50);
    expect(byId.get('v1')?.progress).toBe(50);
  });

  it('rounds partial task completion and averages child goals accurately', () => {
    const goals: Goal[] = [
      makeGoal({ id: 'm1', level: 'monthly' }),
      makeGoal({ id: 'w1', level: 'weekly', parentId: 'm1' }),
      makeGoal({ id: 'w2', level: 'weekly', parentId: 'm1' }),
      makeGoal({ id: 'w3', level: 'weekly', parentId: 'm1' }),
    ];

    const tasks: Task[] = [
      // w1: 1/3 -> 33%
      makeTask({ id: 't1', goalId: 'w1', completed: true }),
      makeTask({ id: 't2', goalId: 'w1', completed: false }),
      makeTask({ id: 't3', goalId: 'w1', completed: false }),
      // w2: 2/3 -> 67%
      makeTask({ id: 't4', goalId: 'w2', completed: true }),
      makeTask({ id: 't5', goalId: 'w2', completed: true }),
      makeTask({ id: 't6', goalId: 'w2', completed: false }),
      // w3: 1/3 -> 33%
      makeTask({ id: 't7', goalId: 'w3', completed: true }),
      makeTask({ id: 't8', goalId: 'w3', completed: false }),
      makeTask({ id: 't9', goalId: 'w3', completed: false }),
    ];

    const result = recalculateGoalsProgress(goals, tasks);
    const byId = new Map(result.map((g) => [g.id, g]));

    expect(byId.get('w1')?.progress).toBe(33);
    expect(byId.get('w2')?.progress).toBe(67);
    expect(byId.get('w3')?.progress).toBe(33);
    // (33 + 67 + 33) / 3 = 44.33 -> 44
    expect(byId.get('m1')?.progress).toBe(44);
  });

  it('ignores unlinked tasks without affecting existing goals', () => {
    const goals: Goal[] = [
      makeGoal({ id: 'w1', level: 'weekly' }),
    ];
    const tasks: Task[] = [
      makeTask({ id: 't1', goalId: 'w1', completed: true }),
      makeTask({ id: 't2', goalId: 'non-existent-goal', completed: false }),
      makeTask({ id: 't3', goalId: '', completed: false }),
    ];

    const result = recalculateGoalsProgress(goals, tasks);
    expect(result[0].progress).toBe(100);
  });

  it('uses clamped targetValue/currentValue for leaf goals without tasks', () => {
    const goals: Goal[] = [
      makeGoal({ id: 'a1', level: 'annual', targetValue: 10, currentValue: 4 }),
      makeGoal({ id: 'a2', level: 'annual', targetValue: 10, currentValue: 15 }),
      makeGoal({ id: 'a3', level: 'annual', targetValue: 10, currentValue: -3 }),
    ];

    const result = recalculateGoalsProgress(goals, []);
    expect(result[0].progress).toBe(40);
    expect(result[1].progress).toBe(100);
    expect(result[2].progress).toBe(0);
  });

  it('does not mutate input goals or unexpected fields', () => {
    const originalGoal = makeGoal({
      id: 'w1',
      level: 'weekly',
      title: 'Keep Exact Title',
      shortLabel: 'KET',
      timeframe: 'Week 1',
      status: 'locked',
      lifeAreaId: 'area-1',
      progress: 10,
    });
    const originalTask = makeTask({
      id: 't1',
      goalId: 'w1',
      completed: true,
    });

    const goalsSnapshot = [{ ...originalGoal }];
    const tasksSnapshot = [{ ...originalTask }];

    const result = recalculateGoalsProgress(goalsSnapshot, tasksSnapshot);

    // Input array element is not mutated
    expect(originalGoal.progress).toBe(10);
    expect(result[0]).not.toBe(goalsSnapshot[0]);

    // All non-progress fields are preserved untouched
    expect(result[0]).toEqual({
      ...originalGoal,
      progress: 100,
    });
  });
});
