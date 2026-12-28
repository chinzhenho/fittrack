import { addDays } from '@fittrack/engine';
import { describe, expect, it } from 'vitest';
import { editMeal, logFood, setWeightOn } from '../data/actions';
import { BUILT_IN_FOODS, SEED_FOODS } from '../data/foods';
import { emptyState, type AppState, type Profile } from '../data/types';
import { nutrientsFor, sumNutrients, validateCustomFood } from './nutrition';
import { needsRecompute, startWeightKg, targetAdvice, targetOn } from './targets';

const rice = SEED_FOODS.find((f) => f.id === 'usda-168878')!;
const chicken = SEED_FOODS.find((f) => f.id === 'usda-171477')!;

const profile: Profile = {
  formulaSex: 'male',
  birthDate: '1996-01-01',
  heightCm: 175,
  activityLevel: 'light',
  goal: 'fat_loss',
  ratePctPerWeek: 0.5,
  goalStartDate: '2026-10-01',
  dietTags: [],
  screening: {
    pregnantOrLactating: false,
    eatingDisorderHistory: false,
    kidneyDisease: false,
  },
  hideNumbers: false,
  consentedAt: '2026-10-01T00:00:00.000Z',
};

const base: AppState = { ...emptyState, profile };

describe('nutrition', () => {
  it('scales per-100 g values by grams (spec 5.5)', () => {
    const n = nutrientsFor(rice.per100g, 150);
    expect(n.kcal).toBeCloseTo(195, 10);
    expect(n.proteinG).toBeCloseTo(4.035, 10);
    expect(n.carbsG).toBeCloseTo(42.3, 10);
    expect(n.sodiumMg).toBeCloseTo(1.5, 10);
  });

  it('snapshots nutrients when logging and sums a day', () => {
    let s = logFood(base, {
      id: 'a',
      date: '2026-10-11',
      meal: 'lunch',
      food: rice,
      grams: 200,
      now: 't1',
    });
    s = logFood(s, {
      id: 'b',
      date: '2026-10-11',
      meal: 'lunch',
      food: chicken,
      grams: 100,
      now: 't2',
    });
    const total = sumNutrients(s.meals);
    expect(total.kcal).toBeCloseTo(260 + 165, 10);
    expect(total.proteinG).toBeCloseTo(5.38 + 31, 10);
    expect(s.meals[0]?.sourceRef).toBe('USDA FDC 168878');
  });

  it('validates label values per 100 g', () => {
    const ok = { kcal: 450, proteinG: 10, carbsG: 60, fatG: 20 };
    expect(validateCustomFood('Biskut', ok)).toEqual([]);
    expect(validateCustomFood(' ', ok)).toEqual(['name']);
    expect(validateCustomFood('x', { ...ok, kcal: 901 })).toEqual(['kcal']);
    expect(validateCustomFood('x', { ...ok, fatG: -1 })).toEqual(['macro']);
    expect(validateCustomFood('x', { ...ok, carbsG: 80 })).toEqual(['macroSum']);
    expect(validateCustomFood('x', { ...ok, sodiumMg: -5 })).toEqual(['sodium']);
  });

  it('editMeal rescales the nutrient snapshot and can move the item', () => {
    let s = logFood(emptyState, {
      id: 'm',
      date: '2026-10-12',
      meal: 'lunch',
      food: chicken,
      grams: 100,
      now: 't',
    });
    s = editMeal(s, 'm', { grams: 250, meal: 'snack', label: ' 宵夜 ' });
    const m = s.meals[0]!;
    expect(m).toMatchObject({ grams: 250, meal: 'snack', label: '宵夜' });
    expect(m.nutrients.kcal).toBeCloseTo(412.5, 10);
    expect(m.nutrients.proteinG).toBeCloseTo(77.5, 10);
    s = editMeal(s, 'm', { grams: 100, meal: 'dinner' });
    expect(s.meals[0]).not.toHaveProperty('label');
    expect(s.meals[0]!.nutrients.kcal).toBeCloseTo(165, 10);
  });

  it('setWeightOn keeps one weight per day', () => {
    const w = (id: string, date: string, kg: number) => ({
      id,
      date,
      measuredAt: date,
      weightKg: kg,
    });
    let s = setWeightOn(emptyState, w('a', '2026-10-11', 70));
    s = setWeightOn(s, w('b', '2026-10-12', 69.5));
    s = setWeightOn(s, w('c', '2026-10-12', 69.2));
    expect(s.weights.map((x) => [x.id, x.weightKg])).toEqual([
      ['a', 70],
      ['c', 69.2],
    ]);
  });

  it('logs an optional trimmed label for 其他 entries', () => {
    const food = SEED_FOODS[0]!;
    const base = {
      id: 'm1',
      date: '2026-10-12',
      meal: 'snack' as const,
      food,
      grams: 100,
      now: 'x',
    };
    expect(logFood(emptyState, { ...base, label: '  下午茶 ' }).meals[0]?.label).toBe('下午茶');
    expect(logFood(emptyState, { ...base, label: '   ' }).meals[0]).not.toHaveProperty('label');
    expect(logFood(emptyState, base).meals[0]).not.toHaveProperty('label');
  });

  it('built-in foods are internally consistent', () => {
    expect(new Set(BUILT_IN_FOODS.map((f) => f.id)).size).toBe(BUILT_IN_FOODS.length);
    for (const f of BUILT_IN_FOODS) {
      const { proteinG, carbsG, fatG, kcal } = f.per100g;
      expect(proteinG + carbsG + fatG).toBeLessThanOrEqual(100);
      // Atwater 4/4/9 estimate stays within 15% of the database energy value.
      expect(Math.abs(4 * proteinG + 4 * carbsG + 9 * fatG - kcal) / kcal).toBeLessThan(0.15);
      for (const sv of f.servings ?? []) expect(sv.grams).toBeGreaterThan(0);
    }
  });

  it('SG FoodID serving matches its published per-serving energy', () => {
    // F05100089 nasi lemak (fish set): 349 g serving, 95.99% edible, 207 kcal/100 g.
    const f = BUILT_IN_FOODS.find((x) => x.id === 'sg-F05100089')!;
    expect(f.servings![0]!.grams).toBe(335.01);
    expect(nutrientsFor(f.per100g, 335.01).kcal).toBeCloseTo(693.47, 1);
  });
});

describe('targets', () => {
  const t = (id: string, effectiveFrom: string, createdAt: string) => ({
    id,
    effectiveFrom,
    createdAt,
    reason: 'initial' as const,
    formulaVersion: '1.0.0',
    weightKg: 75,
    bmrKcal: 1698.75,
    tdeeKcal: 2335.78,
    calorieFloorKcal: 1698.75,
    caloriesKcal: 1920,
    proteinG: 120,
    carbsG: 241,
    fatG: 53,
    clamps: [],
  });

  it('start weight is the first weight ever entered, not a corrected weigh-in', () => {
    let s: AppState = {
      ...base,
      profile: { ...profile, goalStartDate: '2026-10-01' },
      targets: [
        t('a', '2026-10-01', '1'),
        { ...t('b', '2026-10-20', '2'), weightKg: 70, reason: 'profile_change' as const },
      ],
    };
    s = setWeightOn(s, { id: 'w', date: '2026-10-01', measuredAt: 'x', weightKg: 74 });
    expect(startWeightKg(s)).toBe(75); // from the initial target, not the 74 correction
    expect(startWeightKg({ ...emptyState })).toBeNull();
    expect(
      startWeightKg({
        ...emptyState,
        weights: [{ id: 'x', date: 'd', measuredAt: 'm', weightKg: 80 }],
      }),
    ).toBe(80);
  });

  it('picks the newest version in force on a date', () => {
    const targets = [
      t('a', '2026-10-01', '1'),
      t('b', '2026-10-05', '2'),
      t('c', '2026-10-05', '3'),
    ];
    expect(targetOn(targets, '2026-10-04')?.id).toBe('a');
    expect(targetOn(targets, '2026-10-06')?.id).toBe('c');
    expect(targetOn(targets, '2026-09-01')?.id).toBe('a');
    expect(targetOn([], '2026-10-01')).toBeNull();
  });

  it('suggests recomputing after a 2 kg trend change', () => {
    let s: AppState = { ...base, targets: [t('a', '2026-10-01', '1')] };
    s = setWeightOn(s, {
      id: 'w1',
      date: '2026-10-01',
      measuredAt: '2026-10-01T01:00:00Z',
      weightKg: 75,
    });
    expect(needsRecompute(s, '2026-10-01')).toBe(false);
    for (let i = 2; i <= 30; i++) {
      const d = `2026-10-${String(i).padStart(2, '0')}`;
      s = setWeightOn(s, { id: `w${i}`, date: d, measuredAt: `${d}T01:00:00Z`, weightKg: 72 });
    }
    expect(needsRecompute(s, '2026-10-30')).toBe(true);
  });

  it('gives one piece of advice: real logs win over the formula, and keeping settles it', () => {
    const today = '2026-11-20';
    let s: AppState = { ...base, targets: [t('a', '2026-10-01', '1')] };
    for (let i = 0; i <= 50; i++) {
      const d = addDays('2026-10-01', i);
      s = setWeightOn(s, {
        id: `w${i}`,
        date: d,
        measuredAt: `${d}T01:00:00Z`,
        weightKg: 75 - i * 0.08,
      });
    }
    // Weight only: the formula should be run again.
    expect(targetAdvice(s, today)?.kind).toBe('recompute');
    for (let i = 0; i <= 50; i++) {
      for (const meal of ['breakfast', 'lunch', 'dinner'] as const) {
        const date = addDays('2026-10-01', i);
        s = logFood(s, { id: `${i}${meal}`, date, meal, food: rice, grams: 400, now: date });
      }
    }
    // Enough food logs too: the suggestion from the logs replaces it.
    expect(needsRecompute(s, today)).toBe(true);
    expect(targetAdvice(s, today)?.kind).toBe('suggest');
    // Kept the target: nothing more to say for two weeks.
    expect(targetAdvice({ ...s, adaptiveKeptOn: [today] }, today)).toBeNull();
    // Numbers hidden: the suggestion card is not on Progress, so only the plain notice.
    const hidden = { ...s, profile: { ...profile, hideNumbers: true } };
    expect(targetAdvice(hidden, today)?.kind).toBe('recompute');
  });
});
