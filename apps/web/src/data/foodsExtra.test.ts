import { expect, it } from 'vitest';
import { BUILT_IN_FOODS } from './foods';
import { EXTRA_FOODS } from './foodsExtra';

it('has each food once, with energy that fits the nutrients', () => {
  const all = [...BUILT_IN_FOODS, ...EXTRA_FOODS];
  expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
  for (const f of EXTRA_FOODS) {
    const { kcal, proteinG, carbsG, fatG } = f.per100g;
    expect(Math.abs(4 * proteinG + 4 * carbsG + 9 * fatG - kcal), f.name).toBeLessThan(
      Math.max(5, kcal * 0.15), // USDA counts ketchup with its own factors
    );
  }
});
