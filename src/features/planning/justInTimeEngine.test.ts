import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  isGoalPeriodInFuture,
  resolveGoalLockStatus,
  applyJustInTimeLock,
  unlockGoalEarly,
} from './justInTimeEngine';
import type { Goal } from '../../types/khatwa';

function makeGoal(overrides: Partial<Goal> & Pick<Goal, 'id' | 'level'>): Goal {
  return {
    title: `Goal ${overrides.id}`,
    shortLabel: `G-${overrides.id}`,
    parentId: null,
    progress: 0,
    timeframe: 'May 2026',
    status: 'active',
    ...overrides,
  };
}

describe('justInTimeEngine', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('isGoalPeriodInFuture', () => {
    it('always returns false for vision and annual goals', () => {
      const ref = new Date(2026, 4, 10); // 2026-05-10
      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'v1', level: 'vision', timeframe: '2030-01-01' }),
          ref
        )
      ).toBe(false);
      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'a1', level: 'annual', timeframe: 'Just-in-time' }),
          ref
        )
      ).toBe(false);
    });

    it('detects future, current, and past ISO start dates accurately', () => {
      const ref = new Date(2026, 4, 10); // 2026-05-10

      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'w1', level: 'weekly', timeframe: '2026-05-09' }),
          ref
        )
      ).toBe(false);
      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'w2', level: 'weekly', timeframe: '2026-05-10' }),
          ref
        )
      ).toBe(false);
      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'w3', level: 'weekly', timeframe: '2026-05-11' }),
          ref
        )
      ).toBe(true);
    });

    it('evaluates monthly goals against referenceDate', () => {
      const ref = new Date(2026, 4, 10); // May 2026

      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'm1', level: 'monthly', timeframe: 'April 2026' }),
          ref
        )
      ).toBe(false);
      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'm2', level: 'monthly', timeframe: 'May 2026' }),
          ref
        )
      ).toBe(false);
      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'm3', level: 'monthly', timeframe: 'June 2026' }),
          ref
        )
      ).toBe(true);
      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'm4', level: 'monthly', timeframe: 'Jan 2027' }),
          ref
        )
      ).toBe(true);
    });

    it('evaluates weekly goals using fake timers when referenceDate is omitted', () => {
      vi.useFakeTimers();
      // May 10, 2026 -> Math.ceil(10 / 7) = Week 2
      vi.setSystemTime(new Date(2026, 4, 10, 12, 0, 0));

      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'w1', level: 'weekly', timeframe: 'Week 1' })
        )
      ).toBe(false);
      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'w2', level: 'weekly', timeframe: 'Week 2' })
        )
      ).toBe(false);
      expect(
        isGoalPeriodInFuture(
          makeGoal({ id: 'w3', level: 'weekly', timeframe: 'Week 3' })
        )
      ).toBe(true);
    });

    it('treats just-in-time placeholder timeframes as future for weekly/monthly goals', () => {
      const ref = new Date(2026, 4, 10);
      expect(
        isGoalPeriodInFuture(
          makeGoal({
            id: 'w1',
            level: 'weekly',
            timeframe: 'Unlocks when period starts',
          }),
          ref
        )
      ).toBe(true);
    });
  });

  describe('applyJustInTimeLock & resolveGoalLockStatus', () => {
    it('keeps all goals active when just-in-time locking is disabled', () => {
      const ref = new Date(2026, 4, 10);
      const goals: Goal[] = [
        makeGoal({ id: 'w1', level: 'weekly', timeframe: 'Week 4', status: 'locked' }),
        makeGoal({ id: 'm1', level: 'monthly', timeframe: 'Dec 2026', status: 'locked' }),
      ];

      const result = applyJustInTimeLock(goals, false, undefined, ref);
      expect(result.map((g) => g.status)).toEqual(['active', 'active']);
      // Input not mutated
      expect(goals[0].status).toBe('locked');
    });

    it('locks future weekly/monthly goals when enabled and respects unlockedGoalIds', () => {
      const ref = new Date(2026, 4, 10); // May 10, 2026 (Week 2)
      const goals: Goal[] = [
        makeGoal({ id: 'v1', level: 'vision', timeframe: '2030', status: 'active' }),
        makeGoal({ id: 'w1', level: 'weekly', timeframe: 'Week 2', status: 'active' }),
        makeGoal({ id: 'w2', level: 'weekly', timeframe: 'Week 4', status: 'active' }),
        makeGoal({ id: 'w3', level: 'weekly', timeframe: 'Week 4', status: 'active' }),
        makeGoal({ id: 'm1', level: 'monthly', timeframe: 'Aug 2026', status: 'active' }),
      ];

      const unlocked = new Set(['w3']);
      const result = applyJustInTimeLock(goals, true, unlocked, ref);

      expect(result.map((g) => g.status)).toEqual([
        'active', // v1
        'active', // w1 (current week)
        'locked', // w2 (future week)
        'active', // w3 (manually unlocked)
        'locked', // m1 (future month)
      ]);
    });

    it('keeps goals active if timeframe contains unlocked', () => {
      const ref = new Date(2026, 4, 10);
      const goal = makeGoal({
        id: 'w1',
        level: 'weekly',
        timeframe: 'Week 4 (Unlocked)',
        status: 'locked',
      });

      expect(resolveGoalLockStatus(goal, true, undefined, ref)).toBe('active');
    });
  });

  describe('unlockGoalEarly', () => {
    it('unlocks the target goal without breaking sibling goals', () => {
      const goals: Goal[] = [
        makeGoal({
          id: 'w1',
          level: 'weekly',
          timeframe: 'Unlocks when period starts',
          status: 'locked',
        }),
        makeGoal({
          id: 'w2',
          level: 'weekly',
          timeframe: 'Week 4',
          status: 'locked',
        }),
        makeGoal({
          id: 'm1',
          level: 'monthly',
          timeframe: 'June 2026 (Unlocked)',
          status: 'locked',
        }),
      ];

      const res1 = unlockGoalEarly(goals, 'w1');
      expect(res1.unlockedGoal?.status).toBe('active');
      expect(res1.unlockedGoal?.timeframe).toBe('Unlocked early');
      // Sibling goals preserved untouched
      expect(res1.goals[1]).toBe(goals[1]);
      expect(res1.goals[1].status).toBe('locked');

      const res2 = unlockGoalEarly(goals, 'w2');
      expect(res2.unlockedGoal?.status).toBe('active');
      expect(res2.unlockedGoal?.timeframe).toBe('Week 4 (Unlocked)');

      const res3 = unlockGoalEarly(goals, 'm1');
      expect(res3.unlockedGoal?.timeframe).toBe('June 2026 (Unlocked)');
    });

    it('returns null unlockedGoal when goalId is not found', () => {
      const goals: Goal[] = [
        makeGoal({ id: 'w1', level: 'weekly', status: 'locked' }),
      ];

      const res = unlockGoalEarly(goals, 'missing');
      expect(res.unlockedGoal).toBeNull();
      expect(res.goals[0]).toBe(goals[0]);
    });
  });
});
