import { addDays } from '@fittrack/engine';
import { describe, expect, it } from 'vitest';
import { emptyState, type AppState, type MealItem, type Profile } from '../data/types';
import { goalDate, intakeAverage, intakeThisWeek } from './progressPeriods';

const today = '2026-12-29';
const meal = (date: string, kcal: number): MealItem => ({
  id: date + kcal,
  date,
  meal: 'lunch',
  foodId: 'x',
  name: 'x',
  grams: 100,
  nutrients: { kcal, proteinG: 25, carbsG: 50, fatG: 100 / 9 },
  sourceRef: '',
  createdAt: '',
});
const profile = {
  goal: 'fat_loss',
  ratePctPerWeek: 0.5,
  targetWeightKg: 68,
} as Profile;
const state = (weights: [number, number][], p: Partial<Profile> = {}): AppState => ({
  ...emptyState,
  profile: { ...profile, ...p },
  weights: weights.map(([ago, weightKg]) => ({
    id: String(ago),
    date: addDays(today, -ago),
    measuredAt: `${addDays(today, -ago)}T07:00:00Z`,
    weightKg,
  })),
});

describe('average intake', () => {
  it('averages logged days without the unfinished today, and splits the energy into 100%', () => {
    const s = {
      ...emptyState,
      meals: [meal(today, 400), meal('2026-12-27', 600), meal('2026-12-26', 700)],
    };
    const r = intakeAverage(s, today, 7, 1);
    expect(r.avg?.kcal).toBe(650);
    expect(r.days).toBe(2);
    expect(r.logged).toBe(3); // today is logged, but does not count in the average yet
    expect(r.split).toEqual({ protein: 25, carbs: 50, fat: 25 });
    expect(r.bars.map((b) => b.kcal)).toEqual([null, null, null, 700, 600, null, 400]);
  });

  it('puts days together in longer steps and knows their dates', () => {
    const s = { ...emptyState, meals: [meal(today, 400), meal('2026-12-27', 600)] };
    const { bars } = intakeAverage(s, today, 28, 7);
    expect(bars).toHaveLength(4);
    expect(bars[3]).toEqual({ from: '2026-12-23', to: today, kcal: 600 });
  });

  it('shows the calendar week from Monday to Sunday', () => {
    // 2026-12-29 is a Tuesday; the Sunday before belongs to last week.
    const s = {
      ...emptyState,
      meals: [meal(today, 400), meal('2026-12-28', 600), meal('2026-12-27', 900)],
    };
    const r = intakeThisWeek(s, today);
    expect(r.bars.map((b) => b.kcal)).toEqual([600, 400, null, null, null, null, null]);
    expect([r.bars[0]?.from, r.bars[6]?.to]).toEqual(['2026-12-28', '2027-01-03']);
    expect(r).toMatchObject({ avg: { kcal: 600 }, days: 1, logged: 2 });
    expect(intakeThisWeek(s, '2027-01-04')).toMatchObject({ avg: null, logged: 0 });
  });

  it('uses today when nothing else was logged', () => {
    const r = intakeAverage({ ...emptyState, meals: [meal(today, 400)] }, today, 7, 1);
    expect(r).toMatchObject({ avg: { kcal: 400 }, days: 1 });
  });

  it('has nothing to show without food, and leaves older days out', () => {
    const r = intakeAverage({ ...emptyState, meals: [meal('2026-12-01', 400)] }, today, 7, 1);
    expect(r).toMatchObject({ avg: null, split: null, days: 0 });
    expect(r.bars.every((b) => b.kcal === null)).toBe(true);
  });
});

describe('estimated goal date', () => {
  it('follows the weigh-ins once there are enough of them', () => {
    // 0.1 kg a day down, 2 kg to go: 20 days.
    const r = goalDate(state([[20, 72], [14, 71.4], [7, 70.7], [0, 70]]), today); // prettier-ignore
    expect(r).toEqual({ kind: 'date', date: '2027-01-18' });
  });

  it('waits for enough weigh-ins', () => {
    expect(goalDate(state([[0, 70]]), today)).toEqual({ kind: 'early' });
  });

  it('gives no date when the weight moves away, and knows a reached or missing goal', () => {
    const up = state([[20, 70], [14, 70.5], [7, 71], [0, 71.5]]); // prettier-ignore
    expect(goalDate(up, today)).toEqual({ kind: 'away' });
    expect(goalDate(state([[0, 67]]), today)).toEqual({ kind: 'reached' });
    expect(goalDate(state([[0, 70]], { goal: 'maintain' }), today)).toBeNull();
  });
});
