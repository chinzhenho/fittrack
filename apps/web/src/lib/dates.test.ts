import { describe, expect, it } from 'vitest';
import { formatDay, pastDate } from './dates';

describe('dates long ago', () => {
  const today = '2027-01-02';
  it('say the year once the day alone could be mistaken for a recent one', () => {
    expect(formatDay('2026-12-20', today)).toBe('Sun, 20 Dec');
    expect(formatDay('2025-12-20', today)).toBe('20 Dec 2025');
    expect(pastDate('2026-11-01', today)).toBe('1 Nov');
    expect(pastDate('2025-11-01', today)).toBe('1 Nov 2025');
  });
});
