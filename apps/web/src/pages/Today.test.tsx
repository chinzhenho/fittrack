import { addDays } from '@fittrack/engine';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { ToastProvider } from '../components/Toast';
import { getState, replaceState } from '../data/store';
import { emptyState, type Profile, type TargetVersion } from '../data/types';
import { localToday, shortDate } from '../lib/dates';
import { Today } from './Today';

const profile: Profile = {
  formulaSex: 'male',
  birthDate: '1996-01-01',
  heightCm: 175,
  activityLevel: 'light',
  goal: 'fat_loss',
  ratePctPerWeek: 0.5,
  targetWeightKg: 68,
  goalStartDate: '2026-10-01',
  dietTags: [],
  screening: {
    pregnantOrLactating: false,
    eatingDisorderHistory: false,
    kidneyDisease: false,
  },
  hideNumbers: false,
  consentedAt: '2026-10-01T00:00:00Z',
};

const target: TargetVersion = {
  id: 't',
  effectiveFrom: '2026-01-01',
  createdAt: '1',
  reason: 'initial',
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
};

const renderToday = (path = '/today') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <Today />
      </ToastProvider>
    </MemoryRouter>,
  );

afterEach(cleanup);

describe('Today weight card', () => {
  const open = (
    weights: { id: string; date: string; weightKg: number }[],
    p = profile,
    path = '/today',
  ) => {
    replaceState({
      ...emptyState,
      profile: p,
      targets: [target],
      weights: weights.map((w) => ({ ...w, measuredAt: `${w.date}T07:00:00Z` })),
    });
    renderToday(path);
  };
  const today = localToday();
  const todays = () => getState().weights.filter((w) => w.date === today);

  it('asks for today’s weight without filling in the last one, then shows it with the week', () => {
    open([{ id: 'w', date: addDays(today, -8), weightKg: 75 }]);
    expect(screen.getByText(/^Last recorded: 75 kg/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: "Log today's weight" }));
    const field = screen.getByLabelText<HTMLInputElement>('Weight');
    expect(field.value).toBe('');
    // − and + start from the last weight.
    for (let i = 0; i < 3; i++)
      fireEvent.click(screen.getByRole('button', { name: 'Decrease Weight' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save weight' }));
    expect(todays().map((w) => w.weightKg)).toEqual([74.7]);
    expect(screen.getByText('↓ 0.3 kg')).toBeTruthy();
    expect(screen.getByText('6.7 kg to go')).toBeTruthy();

    // Changing today's weigh-in replaces it instead of adding a second one.
    fireEvent.click(screen.getByRole('button', { name: 'Update weight' }));
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '74.2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save weight' }));
    expect(todays().map((w) => w.weightKg)).toEqual([74.2]);
  });

  it('shows no comparison without an earlier weigh-in', () => {
    open([{ id: 'w', date: today, weightKg: 75 }]);
    expect(screen.queryByText(/^since /)).toBeNull();
    expect(screen.queryByRole('img', { name: 'Weight in the last 7 days' })).toBeNull();
  });

  it('draws the week only from three different days on', () => {
    const line = () => screen.queryByRole('img', { name: 'Weight in the last 7 days' });
    const day = (ago: number, id = `w${ago}`) => ({ id, date: addDays(today, -ago), weightKg: 75 });
    open([day(0), day(0, 'again'), day(1)]);
    expect(line()).toBeNull();
    cleanup();
    open([day(0), day(1), day(3)]);
    expect(line()).toBeTruthy();
  });

  it('shows the weight of an earlier day, or adds one to that day', () => {
    const day = addDays(today, -2);
    open([{ id: 'w', date: today, weightKg: 75 }], profile, `/today?date=${day}`);
    expect(screen.getByText('No record this day')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: "Add this day's weight" }));
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '74.6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save weight' }));
    expect(getState().weights.find((w) => w.date === day)?.weightKg).toBe(74.6);
    expect(screen.getByRole('heading', { name: `Weight on ${shortDate(day)}` })).toBeTruthy();
    expect(screen.getByText('74.6')).toBeTruthy();
  });

  it('keeps every weight out of sight while numbers are hidden', () => {
    open([{ id: 'w', date: today, weightKg: 73.4 }], { ...profile, hideNumbers: true });
    expect(screen.getByText('Weighed today')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Update weight' }));
    expect(screen.getByLabelText<HTMLInputElement>('Weight').value).toBe('');
    expect(document.body.textContent).not.toContain('73.4');
  });

  it('works out a new target after the goal weight is reached', () => {
    replaceState({
      ...emptyState,
      profile,
      targets: [target],
      weights: [{ id: 'w', date: localToday(), measuredAt: 'x', weightKg: 67 }],
    });
    renderToday();
    fireEvent.click(screen.getByRole('button', { name: 'Recalculate target' }));
    expect(getState().targets.map((x) => x.weightKg)).toEqual([75, 67]);
  });

  it('opens today when the address holds a date that does not exist', () => {
    replaceState({ ...emptyState, profile, targets: [target] });
    renderToday('/today?date=2026-02-31');
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeTruthy();
  });
});
