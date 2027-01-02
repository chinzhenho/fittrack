import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { getState, replaceState } from '../data/store';
import { emptyState, type Profile, type TargetVersion } from '../data/types';

// The whole app on real browser history: every way into a page leads back out the same way.
const profile: Profile = {
  formulaSex: 'male',
  birthDate: '1996-01-01',
  heightCm: 175,
  activityLevel: 'light',
  goal: 'fat_loss',
  ratePctPerWeek: 0.5,
  goalStartDate: '2026-10-01',
  dietTags: [],
  screening: { pregnantOrLactating: false, eatingDisorderHistory: false, kidneyDisease: false },
  hideNumbers: false,
  consentedAt: '2026-10-01T00:00:00Z',
};
const target: TargetVersion = {
  id: 't1',
  effectiveFrom: '2026-10-01',
  createdAt: '2026-10-01T00:00:00Z',
  reason: 'initial',
  formulaVersion: '1.0.0',
  weightKg: 75,
  bmrKcal: 1700,
  tdeeKcal: 2340,
  calorieFloorKcal: 1700,
  caloriesKcal: 1960,
  proteinG: 120,
  carbsG: 220,
  fatG: 55,
  clamps: [],
};

beforeEach(() => {
  replaceState({
    ...emptyState,
    profile,
    targets: [target],
    weights: [{ id: 'w', date: '2026-10-01', measuredAt: '2026-10-01T07:00:00Z', weightKg: 75 }],
  });
});
afterEach(cleanup);

const open = (path: string) => {
  window.history.pushState(null, '', path);
  render(<App />);
};
const link = async (name: string | RegExp) =>
  fireEvent.click((await screen.findAllByRole('link', { name }))[0]!);
const back = () => fireEvent.click(screen.getByRole('button', { name: 'Back' }));
const title = (name: string) => screen.findByRole('heading', { level: 1, name });

describe('going back', () => {
  it('climbs out of Me and Help one page at a time', async () => {
    open('/me');
    await link('Help & support');
    await link('How we calculate');
    await title('How we calculate');
    back();
    await title('Help & support');
    back();
    await title('Me');
  });

  it('sets, changes and removes the target weight right on Today, Progress and Me', async () => {
    const goal = () => getState().profile?.targetWeightKg;
    const enter = (kg: string) => {
      fireEvent.change(screen.getByLabelText('Target weight', { selector: 'input' }), {
        target: { value: kg },
      });
      return screen.getByRole<HTMLButtonElement>('button', { name: 'Save target weight' });
    };
    open('/today');
    fireEvent.click(await screen.findByRole('button', { name: 'Set a target weight' }));
    expect(enter('80').disabled).toBe(true); // losing fat: not above the weight of today
    expect(enter('50').disabled).toBe(true); // a BMI under 18.5
    fireEvent.click(enter('68'));
    expect(goal()).toBe(68);
    fireEvent.click(screen.getByRole('button', { name: 'Goal 68 kg. Change target weight' }));
    fireEvent.click(enter('67'));
    expect(goal()).toBe(67);
    cleanup();

    open('/progress');
    fireEvent.click(await screen.findByRole('button', { name: 'Change target weight' }));
    fireEvent.click(enter('66'));
    expect(goal()).toBe(66);
    cleanup();

    open('/me');
    fireEvent.click((await screen.findAllByRole('button', { name: /^Target weight/ }))[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Remove target weight' }));
    expect(goal()).toBeUndefined();
    expect(getState().targets).toHaveLength(1); // the daily calories stay as they were
  });

  it('opens the weight log on its own page and returns to Me', async () => {
    open('/me/settings'); // an old link: settings are part of Me now
    await link(/^Weight log/);
    await title('Weight log');
    back();
    await title('Me');
  });

  it('closes an open food before it leaves the page', async () => {
    open('/today');
    fireEvent.click(screen.getAllByRole('link', { name: /Log food|Add food/ })[0]!);
    await title('Add food');
    fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }));
    back();
    await title('Add food');
    expect(screen.getByLabelText('Search food')).toBeTruthy();
    back();
    await title('Today');
  });

  it('a page opened directly goes to the page it belongs to', async () => {
    window.history.replaceState(null, '', '/me/report');
    render(<App />);
    back();
    await title('Privacy & data');
  });
});
