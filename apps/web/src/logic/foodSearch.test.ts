import { describe, expect, it } from 'vitest';
import { BUILT_IN_FOODS } from '../data/foods';
import { searchFoods } from './foodSearch';

const names = (q: string) => searchFoods(BUILT_IN_FOODS, q).map((f) => f.name.toLowerCase());

describe('searchFoods', () => {
  it('finds a dish by its English, Chinese or Malay name', () => {
    expect(names('nasi lemak').length).toBeGreaterThan(0);
    expect(names('椰浆饭').length).toBeGreaterThan(0);
    expect(names('telur rebus')).toContain('boiled egg');
  });

  it('puts names that start with the words first', () => {
    expect(names('boiled egg')[0]).toBe('boiled egg');
  });

  it('gives nothing for an empty or unknown search', () => {
    expect(names('  ')).toEqual([]);
    expect(names('zzzz')).toEqual([]);
  });
});
