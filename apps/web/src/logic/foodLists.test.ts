import { describe, expect, it } from 'vitest';
import type { MealItem, MealType } from '../data/types';
import { eatenTogether, foodKey, frequentFoods, pastMeals, recentFoods } from './foodLists';

let n = 0;
const item = (name: string, date: string, meal: MealType = 'dinner', grams = 100): MealItem => ({
  id: `m${++n}`,
  date,
  meal,
  foodId: `ai-${name}`,
  name,
  grams,
  nutrients: { kcal: grams, proteinG: 1, carbsG: 1, fatG: 1 },
  sourceRef: 'AI photo estimate (x)',
  createdAt: `${date}T10:00:${String(n).padStart(2, '0')}Z`,
});

describe('food lists', () => {
  it('sees one food in names the AI words differently, and keeps real differences', () => {
    const names = [
      'Cherry tomatoes and salad',
      'Tomato salad and garnish',
      'Tomatoes and salad',
      'Tomatoes and salad vegetables',
    ];
    expect(new Set(names.map((x) => foodKey(`ai-${x}`, x))).size).toBe(1);
    const key = (x: string) => foodKey(`ai-${x}`, x);
    expect(key('Chicken fried rice')).not.toBe(key('Egg fried rice'));
    expect(key('Mixed vegetables')).toBe('ai-Mixed vegetables');
    expect(foodKey('usda-1', 'Tomatoes')).toBe('usda-1');
  });

  it('lists recent foods once and counts days, not entries, for frequent ones', () => {
    const meals = [
      item('Laksa', '2027-01-01'),
      item('Tomato salad', '2026-12-30'),
      item('Tomatoes and salad', '2026-12-31'),
      item('Kopi', '2027-01-01', 'breakfast'),
      item('Kopi', '2027-01-01', 'snack'),
    ];
    expect(recentFoods(meals, [], 'Last time').map((f) => f.name)).toEqual([
      'Kopi',
      'Laksa',
      'Tomatoes and salad',
    ]);
    expect(frequentFoods(meals, [], 'Last time').map((f) => f.name)).toEqual([
      'Tomatoes and salad',
    ]);
  });

  it('offers whole meals of two foods or more, newest first, each set of foods once', () => {
    const meals = [
      item('Rice', '2026-12-30', 'lunch'),
      item('Fish', '2026-12-30', 'lunch'),
      item('Fish', '2026-12-31', 'dinner', 50),
      item('Rice', '2026-12-31', 'dinner', 80),
      item('Rice', '2026-12-31', 'dinner', 20),
      item('Toast', '2027-01-01', 'breakfast'),
    ];
    const list = pastMeals(meals, [], 'Last time');
    expect(list.map((m) => m.date)).toEqual(['2026-12-31']);
    expect(list[0]!.items.map((x) => x.grams)).toEqual([50, 100]);
  });

  it('knows what is usually had with a food, from two meals on', () => {
    const meals = [
      ...['2026-12-29', '2026-12-30', '2026-12-31'].flatMap((d) => [
        item('Roti canai', d, 'breakfast'),
        item('Teh tarik', d, 'breakfast'),
      ]),
      item('Dhal', '2026-12-29', 'breakfast'),
      item('Dhal', '2026-12-30', 'breakfast'),
      item('Banana', '2026-12-31', 'breakfast'),
      item('Laksa', '2026-12-30', 'lunch'),
      item('Laksa', '2026-12-31', 'lunch'),
    ];
    const [roti] = recentFoods([meals[0]!], [], '');
    expect(eatenTogether([roti!], meals, [], 'Last time').map((f) => f.name)).toEqual([
      'Teh tarik',
      'Dhal',
    ]);
  });
});
