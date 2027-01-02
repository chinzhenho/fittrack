import { addDays } from '@fittrack/engine';
import { describe, expect, it } from 'vitest';
import { emptyState, type AppState, type Profile, type TargetVersion } from '../data/types';
import { weighInWeekBefore, weightProgress } from './weightProgress';

const today = '2026-12-29';
const at = (ago: number, weightKg: number) => ({
  id: String(ago),
  date: addDays(today, -ago),
  measuredAt: `${addDays(today, -ago)}T07:00:00Z`,
  weightKg,
});
const state = (goal: Profile['goal'], goalKg: number | undefined, now: number): AppState => ({
  ...emptyState,
  profile: { goal, ...(goalKg !== undefined && { targetWeightKg: goalKg }) } as Profile,
  targets: [{ reason: 'initial', createdAt: '1', weightKg: 60 } as TargetVersion],
  weights: [at(0, now)],
});

describe('way to the goal weight', () => {
  it('works for losing and for gaining', () => {
    expect(weightProgress(state('fat_loss', 50, 57))).toMatchObject({ change: -3, share: 0.3 });
    expect(weightProgress(state('weight_gain', 70, 63))).toMatchObject({ change: 3, share: 0.3 });
  });

  it('a move away from the goal is no progress, and a reached goal is all of it', () => {
    expect(weightProgress(state('fat_loss', 50, 62)).share).toBe(0);
    expect(weightProgress(state('fat_loss', 50, 49))).toMatchObject({ reached: true, share: 1 });
  });

  it('measures nothing without a goal or with one on the other side of the start', () => {
    expect(weightProgress(state('fat_loss', undefined, 57)).share).toBeNull();
    expect(weightProgress(state('maintain', 50, 57)).goalKg).toBeUndefined();
    expect(weightProgress(state('fat_loss', 65, 70)).share).toBeNull();
  });
});

describe('weigh-in a week before', () => {
  it('takes the nearest one, not only the exact day', () => {
    expect(weighInWeekBefore([at(0, 60), at(3, 61), at(9, 62), at(12, 63)], today)?.weightKg).toBe(
      62,
    );
    expect(weighInWeekBefore([at(6, 61), at(8, 62)], today)?.weightKg).toBe(61);
  });

  it('has none when the others are too new or too old', () => {
    expect(weighInWeekBefore([at(0, 60), at(3, 61), at(30, 64)], today)).toBeNull();
  });
});
