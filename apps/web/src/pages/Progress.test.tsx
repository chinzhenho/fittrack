import { addDays } from '@fittrack/engine';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { ToastProvider } from '../components/Toast';
import { replaceState } from '../data/store';
import { emptyState, type Profile, type TargetVersion } from '../data/types';
import { localToday } from '../lib/dates';
import { Progress } from './Progress';

const profile: Profile = {
  formulaSex: 'female',
  birthDate: '1995-05-05',
  heightCm: 160,
  activityLevel: 'light',
  goal: 'weight_gain',
  ratePctPerWeek: 0.25,
  targetWeightKg: 55,
  goalStartDate: '2026-09-01',
  dietTags: [],
  screening: {
    pregnantOrLactating: false,
    eatingDisorderHistory: false,
    kidneyDisease: false,
  },
  hideNumbers: false,
  consentedAt: '2026-09-01T00:00:00Z',
};

function renderProgress(p: Profile = profile, extra = {}) {
  replaceState({ ...emptyState, profile: p, ...extra });
  render(
    <MemoryRouter initialEntries={['/progress']}>
      <ToastProvider>
        <Progress />
      </ToastProvider>
    </MemoryRouter>,
  );
}

afterEach(cleanup);

/** The figure under a label. */
const stat = (label: string) => screen.getByText(label).nextElementSibling?.textContent;

describe('My progress', () => {
  it('scenario A: a new user sees empty states, not made-up numbers', () => {
    renderProgress();
    expect(screen.getByRole('heading', { name: 'Progress' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Weight progress' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Log weight' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Calorie trends' })).toBeTruthy();
    expect(screen.getByRole('img', { name: '0 of 3 days' })).toBeTruthy();
    expect(screen.queryByText('kcal')).toBeNull();
  });

  it('scenario D: weight wording follows a gain goal', () => {
    const today = localToday();
    renderProgress(profile, {
      weights: [{ id: 'a', date: today, measuredAt: `${today}T07:00:00Z`, weightKg: 51.5 }],
      targets: [
        {
          id: 't',
          effectiveFrom: '2026-09-01',
          createdAt: '2026-09-01T00:00:00Z',
          reason: 'initial',
          formulaVersion: '1.0.0',
          weightKg: 50,
          bmrKcal: 1200,
          tdeeKcal: 1650,
          calorieFloorKcal: 1200,
          caloriesKcal: 1900,
          proteinG: 70,
          carbsG: 260,
          fatG: 55,
          clamps: [],
        },
      ],
    });
    expect(screen.getByText(/3.5 kg to go/)).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Way to the goal weight' })).toHaveProperty(
      'ariaValueNow',
      '30',
    );
    expect(stat('BMI')).toBe('20.1');
  });

  it('uses the Asian cut-offs for BMI', () => {
    // 60 kg at 160 cm: BMI 23.4, which is overweight from 23 up.
    renderProgress(profile, {
      weights: [{ id: 'a', date: localToday(), measuredAt: 'x', weightKg: 60 }],
    });
    expect(stat('BMI')).toBe('23.4');
  });

  it('compares the average with the target and shows a tapped bar', () => {
    const today = localToday();
    const meals = [1, 2, 3].map((ago) => ({
      id: String(ago),
      date: addDays(today, -ago),
      meal: 'lunch' as const,
      foodId: 'x',
      name: 'x',
      grams: 100,
      nutrients: { kcal: 2000, proteinG: 80, carbsG: 270, fatG: 60 },
      sourceRef: '',
      createdAt: '',
    }));
    const target = { caloriesKcal: 1900, proteinG: 70, carbsG: 260, fatG: 55 } as TargetVersion;
    renderProgress(profile, { meals, targets: [{ ...target, effectiveFrom: '2026-01-01', createdAt: '1' }] }); // prettier-ignore
    fireEvent.click(screen.getByRole('radio', { name: '30 days' }));
    expect(screen.getByText('Daily average · 100 kcal above target')).toBeTruthy();
    expect(screen.getByText('80')).toBeTruthy(); // protein, next to its target
    fireEvent.click(screen.getByRole('button', { name: 'Yesterday: 2,000 kcal' }));
    expect(screen.getByText('Yesterday · 100 kcal above target')).toBeTruthy();
  });

  it('shows the week from Monday to Sunday, and bars from the first day on', () => {
    const today = localToday();
    const meals = [
      {
        id: 'a',
        date: today,
        meal: 'lunch' as const,
        foodId: 'x',
        name: 'x',
        grams: 100,
        nutrients: { kcal: 700, proteinG: 30, carbsG: 90, fatG: 20 },
        sourceRef: '',
        createdAt: '',
      },
    ];
    renderProgress(profile, { meals });
    expect(screen.getByText('Mon').parentElement?.textContent).toBe('MonTueWedThuFriSatSun');
    expect(screen.getByText('Log food on 2 more days to see your average')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Today: 700 kcal' }));
    expect(screen.getByText('700')).toBeTruthy();
  });

  it('scenario G: hidden numbers keep the week but drop weight and calories', () => {
    renderProgress({ ...profile, hideNumbers: true });
    expect(screen.getByRole('heading', { name: 'This week' })).toBeTruthy();
    expect(screen.queryByText('Average calories a day')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Weight progress' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Weight log' })).toBeNull();
  });

  it('steps back through earlier weeks with the arrows', () => {
    renderProgress({ ...profile, hideNumbers: true });
    expect(screen.getByRole('heading', { name: 'This week' })).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Next week' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }));
    expect(screen.getByRole('heading', { name: 'Last week' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(screen.getByRole('heading', { name: 'This week' })).toBeTruthy();
  });
});
