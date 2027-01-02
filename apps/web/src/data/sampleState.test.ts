import { describe, expect, it } from 'vitest';
import { isDemoLogin } from './demo';
import { sampleState } from './sampleState';

describe('sample account', () => {
  const s = sampleState(new Date(2026, 11, 29, 14, 0));
  it('holds months of believable records and nothing in the future', () => {
    expect(s.meals.length).toBeGreaterThan(400);
    expect(s.weights.length).toBeGreaterThan(40);
    expect(s.targets).toHaveLength(3);
    expect(s.meals.every((m) => m.date <= '2026-12-29' && m.nutrients.kcal > 0)).toBe(true);
    expect(new Set(s.meals.map((m) => m.id)).size).toBe(s.meals.length);
    const days = new Set(s.meals.map((m) => m.date)).size;
    const kcal = s.meals.reduce((a, m) => a + m.nutrients.kcal, 0) / days;
    expect(kcal).toBeGreaterThan(1200);
    expect(kcal).toBeLessThan(1900);
  });
  it('is the same on every visit', () => {
    expect(sampleState(new Date(2026, 11, 29, 14, 0))).toEqual(s);
  });
  it('opens with demo / demo only', () => {
    expect(isDemoLogin(' Demo', 'demo')).toBe(true);
    expect(isDemoLogin('demo', '')).toBe(false);
    expect(isDemoLogin('someone@example.com', 'demo')).toBe(false);
  });
});
