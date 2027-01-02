import { describe, expect, it } from 'vitest';
import { BUILT_IN_FOODS } from '../data/foods';
import { EXTRA_FOODS } from '../data/foodsExtra';
import type { Food } from '../data/types';
import { choiceOf, portionChoices, portionText, seenPortion, servingPortion } from './portions';

const ai = (name: string): Food => ({
  id: `ai-${name}`,
  name,
  nameEn: name,
  aliases: [],
  per100g: { kcal: 100, proteinG: 5, carbsG: 10, fatG: 4 },
  source: 'ai',
  sourceRef: '',
});
const say = (name: string, grams: number, unit?: 'piece' | 'stick', count?: number) => {
  const p = seenPortion({ grams, ...(unit && { unit }), ...(count && { count }) }, ai(name));
  return portionText(p, p.count, name);
};

describe('amounts in words', () => {
  it('uses the unit the AI saw, and offers whole ones when there are many', () => {
    expect(say('Chicken satay', 120, 'stick', 6)).toBe('6 sticks');
    const p = seenPortion({ grams: 120, unit: 'stick', count: 6 }, ai('Chicken satay'));
    expect(portionChoices(p)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(choiceOf(p, 60)).toBe(3);
    expect(choiceOf(p, 65)).toBeUndefined();
  });

  it('falls back to the name, and to less or more when no unit fits', () => {
    expect(say('White rice', 200)).toBe('1 bowl');
    expect(say('Iced lemon tea', 300)).toBe('1 glass');
    expect(say('Mixed vegetables', 90)).toBe('Normal');
  });

  it('counts a food added by hand in its own serving', () => {
    const one = (name: string) => {
      const f = [...BUILT_IN_FOODS, ...EXTRA_FOODS].find((x) => x.name === name)!;
      const p = servingPortion(f);
      expect(p.per * p.count).toBeCloseTo(f.servings![0]!.grams, 5);
      return portionText(p, p.count, name);
    };
    expect(one('Kopi O')).toBe('1 cup');
    expect(one('Cucumber')).toBe('5 slices');
    expect(one('Fried egg')).toBe('1 piece');
    expect(one('Sambal')).toBe('1 serving');
  });
});
