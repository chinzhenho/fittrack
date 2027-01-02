import { describe, expect, it } from 'vitest';
import { computePlan, type Goal, type PlanInput } from '../src/index';

// The formulas written a second time, straight from the published rules and without the
// engine's own constants, so a slip in one of the two shows up as a difference.
const ACT = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725, extra: 1.9 } as const;
const PROTEIN: Record<Goal, number> = {
  fat_loss: 1.6,
  maintain: 1.2,
  muscle_gain: 1.6,
  weight_gain: 1.4,
};
const near = (n: number) => Math.floor(n + 0.5 + 1e-9);

function second(i: {
  sex: 'male' | 'female';
  age: number;
  cm: number;
  kg: number;
  act: keyof typeof ACT;
  goal: Goal;
  rate: number;
}) {
  const bmr = 10 * i.kg + 6.25 * i.cm - 5 * i.age + (i.sex === 'male' ? 5 : -161);
  const burn = bmr * ACT[i.act];
  const perDay = (i.kg * i.rate * 0.01 * 7700) / 7;
  const floor = Math.max(bmr, i.sex === 'male' ? 1500 : 1200);
  let kcal: number;
  if (i.goal === 'maintain') kcal = near(burn / 10) * 10;
  else if (i.goal !== 'fat_loss') kcal = near((burn + Math.min(perDay, 500)) / 10) * 10;
  else if (floor >= burn) kcal = near(burn / 10) * 10;
  else {
    const wish = Math.max(burn - Math.min(perDay, burn / 4), floor);
    kcal = near(wish / 10) * 10;
    if (kcal < floor) kcal = Math.ceil(floor / 10 - 1e-9) * 10;
  }
  const bmi = i.kg / (i.cm / 100) ** 2;
  const refKg = bmi >= 27.5 ? 25 * (i.cm / 100) ** 2 : i.kg;
  const protein = near(Math.min(near(PROTEIN[i.goal] * refKg), (kcal * 0.35) / 4));
  let fat = near((kcal * 0.25) / 9);
  let carbs = near((kcal - protein * 4 - fat * 9) / 4);
  if (carbs < 130) {
    const less = Math.max(near((kcal * 0.2) / 9), Math.floor((kcal - protein * 4 - 520) / 9));
    if (less < fat) {
      fat = less;
      carbs = near((kcal - protein * 4 - fat * 9) / 4);
    }
  }
  return { bmr, burn, kcal, protein, fat, carbs };
}

const plan = (p: Partial<PlanInput>) => {
  const r = computePlan({
    formulaSex: 'male',
    birthDate: '1996-01-01',
    onDate: '2026-12-30',
    heightCm: 175,
    weightKg: 75,
    activityLevel: 'light',
    goal: 'fat_loss',
    ...p,
  });
  if (!r.ok) throw new Error(r.reason);
  return r.plan;
};

describe('worked by hand', () => {
  it('man, 30, 175 cm, 75 kg, light, losing 0.5% a week', () => {
    const p = plan({});
    expect(p.bmrKcal).toBeCloseTo(1698.75); // 750 + 1093.75 - 150 + 5
    expect(p.tdeeKcal).toBeCloseTo(2335.78, 2); // x 1.375
    expect(p.appliedDeltaKcal).toBeCloseTo(-412.5); // 0.375 kg x 7700 / 7
    expect(p.caloriesKcal).toBe(1920);
    expect(p.macros).toMatchObject({ proteinG: 120, fatG: 53, carbsG: 241 });
  });
  it('woman, 25, 160 cm, 48 kg, sitting, gaining 0.25% a week', () => {
    const p = plan({
      formulaSex: 'female',
      birthDate: '2001-01-01',
      heightCm: 160,
      weightKg: 48,
      activityLevel: 'sedentary',
      goal: 'weight_gain',
    });
    expect(p.bmrKcal).toBeCloseTo(1194);
    expect(p.tdeeKcal).toBeCloseTo(1432.8);
    expect(p.appliedDeltaKcal).toBeCloseTo(132); // 0.12 kg x 7700 / 7
    expect(p.caloriesKcal).toBe(1560);
    expect(p.macros).toMatchObject({ proteinG: 67, fatG: 43, carbsG: 226 });
  });
});

describe('against the second version', () => {
  it('agrees for every combination, and grams add up to the calories', () => {
    const rates: Record<Goal, number[]> = {
      fat_loss: [0.25, 0.5, 0.75, 1],
      maintain: [0],
      muscle_gain: [0.1, 0.25, 0.5],
      weight_gain: [0.25, 0.5],
    };
    const wrong: unknown[] = [];
    let compared = 0;
    for (const sex of ['male', 'female'] as const)
      for (const age of [18, 30, 47, 65, 88])
        for (const cm of [145, 158, 170, 183, 200])
          for (const kg of [42, 51.3, 60, 68.4, 80, 97.7, 130])
            for (const act of Object.keys(ACT) as (keyof typeof ACT)[])
              for (const goal of Object.keys(rates) as Goal[])
                for (const rate of rates[goal]) {
                  if (goal === 'fat_loss' && kg / (cm / 100) ** 2 < 18.5) continue;
                  const p = plan({
                    formulaSex: sex,
                    birthDate: `${2026 - age}-01-01`,
                    heightCm: cm,
                    weightKg: kg,
                    activityLevel: act,
                    goal,
                    ratePctPerWeek: rate,
                  });
                  const b = second({ sex, age, cm, kg, act, goal, rate });
                  compared++;
                  const { proteinG, fatG, carbsG } = p.macros;
                  const sum = proteinG * 4 + carbsG * 4 + fatG * 9;
                  if (
                    Math.abs(p.bmrKcal - b.bmr) > 0.001 ||
                    Math.abs(p.tdeeKcal - b.burn) > 0.001 ||
                    p.caloriesKcal !== b.kcal ||
                    proteinG !== b.protein ||
                    fatG !== b.fat ||
                    carbsG !== b.carbs ||
                    Math.abs(sum - p.caloriesKcal) > 2
                  )
                    wrong.push({ sex, age, cm, kg, act, goal, rate, p, b });
                }
    expect(wrong.slice(0, 3)).toEqual([]);
    expect(compared).toBeGreaterThan(10_000);
  });
});
