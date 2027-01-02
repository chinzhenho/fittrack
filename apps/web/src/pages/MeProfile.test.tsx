import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../components/Toast';
import { getState, replaceState } from '../data/store';
import { emptyState, type Profile, type TargetVersion } from '../data/types';
import { GoalWeightSheet } from '../components/GoalWeightSheet';
import { Me } from './Me';

// jsdom can't load images or draw on a canvas: the editor answers straight away.
vi.mock('../components/AvatarCropper', () => ({
  AvatarCropper: ({ onDone }: { onDone: (url: string) => void }) => (
    <button type="button" onClick={() => onDone('data:image/jpeg;base64,AVATAR')}>
      Done
    </button>
  ),
}));

const profile: Profile = {
  formulaSex: 'male',
  birthDate: '1996-01-01',
  heightCm: 175,
  activityLevel: 'light',
  goal: 'fat_loss',
  ratePctPerWeek: 0.5,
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

const meal = {
  id: 'm1',
  date: '2026-10-02',
  meal: 'lunch' as const,
  foodId: 'f',
  name: 'Chicken rice',
  grams: 300,
  nutrients: { kcal: 600, proteinG: 30, carbsG: 80, fatG: 15 },
  sourceRef: 'test',
  createdAt: '2026-10-02T12:00:00Z',
};

function renderProfile(withTarget = false, path = '/me/profile', who = profile) {
  replaceState({
    ...emptyState,
    profile: who,
    targets: withTarget ? [target] : [],
    meals: [meal],
    weights: [{ id: 'w', date: '2026-10-01', measuredAt: 'x', weightKg: 75 }],
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <Routes>
          <Route path="/me/profile" element={<Me mode="profile" />} />
          <Route path="/me/plan" element={<Me mode="plan" />} />
          <Route path="/me/targets" element={<Me mode="targets" />} />
          <Route path="/me" element={<p>me page</p>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('edit profile', () => {
  it('profile page has only nickname and avatar, saved without a new calorie target', async () => {
    renderProfile();
    expect(screen.queryByLabelText('Height')).toBeNull();
    fireEvent.change(screen.getByLabelText('Nickname'), { target: { value: ' Alex ' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Change picture' })[0]!);
    const ready = screen.getByRole<HTMLButtonElement>('button', { name: 'Avatar 3' });
    await waitFor(() => expect(ready.disabled).toBe(false));
    fireEvent.click(ready);
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('me page');
    const s = getState();
    expect(s.profile).toMatchObject({ nickname: 'Alex', avatarFace: { hair: 'hijab' } });
    expect(s.profile?.avatarPhoto).toMatch(/^data:image\/svg/);
    expect(s.targets).toHaveLength(0);
  });

  it('an avatar is put together, kept with its choices, and replaced by a photo', async () => {
    renderProfile();
    fireEvent.click(screen.getAllByRole('button', { name: 'Change picture' })[0]!);
    const make = screen.getByRole<HTMLButtonElement>('button', { name: /Make your avatar/ });
    await waitFor(() => expect(make.disabled).toBe(false));
    fireEvent.click(make);
    const before = screen.getByAltText<HTMLImageElement>('Your avatar').src;
    fireEvent.click(screen.getByRole('button', { name: 'Glasses' }));
    fireEvent.click(screen.getByRole('button', { name: 'Glasses 3' }));
    expect(screen.getByAltText<HTMLImageElement>('Your avatar').src).not.toBe(before);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('me page');
    expect(getState().profile?.avatarFace?.glasses).toBe('square');
    expect(getState().targets).toHaveLength(0);
  });

  it('a photo from the album becomes the picture after saving', async () => {
    renderProfile();
    fireEvent.click(screen.getAllByRole('button', { name: 'Change picture' })[0]!);
    const photo = new File(['x'], 'me.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText('Choose from album'), { target: { files: [photo] } });
    fireEvent.click(screen.getByRole('button', { name: 'Done' })); // the round editor
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('me page');
    expect(getState().profile?.avatarPhoto).toBe('data:image/jpeg;base64,AVATAR');
  });

  it('the target weight has one place: its own pop-up, which checks the number', async () => {
    renderProfile(false, '/me/plan');
    expect(screen.queryByLabelText('Target weight')).toBeNull();
    render(
      <ToastProvider>
        <GoalWeightSheet onClose={() => undefined} />
      </ToastProvider>,
    );
    const field = await screen.findByLabelText('Target weight', { selector: 'input' });
    const save = screen.getByRole('button', { name: 'Save target weight' }) as HTMLButtonElement;
    fireEvent.change(field, { target: { value: '80' } });
    expect(save.disabled).toBe(true); // above today's weight, while losing
    fireEvent.change(field, { target: { value: '40' } });
    expect(save.disabled).toBe(true); // underweight
    fireEvent.change(field, { target: { value: '68' } });
    fireEvent.click(save);
    expect(getState().profile?.targetWeightKg).toBe(68);
    expect(getState().targets).toHaveLength(0);
  });

  it('drops a target weight that no longer fits a changed goal, and says so', async () => {
    renderProfile(false, '/me/plan', { ...profile, targetWeightKg: 68 });
    fireEvent.click(screen.getByRole('radio', { name: /muscle/i }));
    expect(screen.getByText(/does not fit this goal/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('me page');
    expect(getState().profile?.goal).toBe('muscle_gain');
    expect(getState().profile?.targetWeightKg).toBeUndefined();
  });

  it('recalculates the target when height changes', async () => {
    renderProfile(false, '/me/plan');
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '180' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('me page');
    expect(getState().profile?.heightCm).toBe(180);
    expect(getState().targets).toHaveLength(1);
  });

  it('scenario E: shows old and new targets and keeps the plan when asked', async () => {
    renderProfile(true, '/me/plan');
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '180' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    const compare = screen.getByRole('region', { name: 'Old and new targets' });
    expect(compare.textContent).toContain('1,960 kcal');
    fireEvent.click(screen.getByRole('button', { name: 'Keep current plan' }));
    await screen.findByText('me page');
    expect(getState().profile?.heightCm).toBe(175);
    expect(getState().targets).toHaveLength(1);
  });

  it('a target typed in stays while the new details are saved', async () => {
    renderProfile(true, '/me/plan');
    act(() => replaceState({ ...getState(), targets: [{ ...target, manual: true }] }));
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '180' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep my target' }));
    await screen.findByText('me page');
    expect(getState().profile?.heightCm).toBe(180);
    expect(getState().targets).toHaveLength(1);
  });

  it('scenario E: confirming a goal change adds a target and keeps history and food records', async () => {
    renderProfile(true, '/me/plan');
    fireEvent.click(screen.getByRole('radio', { name: /Maintain/ }));
    fireEvent.click(screen.getByRole('radio', { name: /^Moderate/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update target' }));
    await screen.findByText('me page');
    const s = getState();
    expect(s.profile?.goal).toBe('maintain');
    expect(s.targets.map((t) => t.reason)).toEqual(['initial', 'profile_change']);
    expect(s.targets[1]!.caloriesKcal).not.toBe(1960);
    expect(s.meals).toEqual([meal]);
  });

  it('explains the current target with the Mifflin–St Jeor steps', () => {
    renderProfile(true, '/me/targets');
    expect(screen.queryByText(/Basal metabolic rate/)).toBeNull(); // not on the page itself
    fireEvent.click(screen.getByRole('button', { name: 'How this is calculated' }));
    fireEvent.click(screen.getByRole('button', { name: 'View calculation details' }));
    expect(screen.getByText(/Basal metabolic rate \(BMR\): 1,700 kcal/)).toBeTruthy();
    expect(screen.getByText(/\(TDEE\): 2,340 kcal/)).toBeTruthy();
    expect(screen.getByText(/Safety floor: 1,700 kcal/)).toBeTruthy();
  });

  it('own targets are kept as a new version, with a word when they do not add up', () => {
    renderProfile(true, '/me/targets');
    fireEvent.click(screen.getByRole('button', { name: 'Adjust targets' }));
    const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Save changes' });
    fireEvent.change(screen.getByLabelText('Daily calories'), { target: { value: '1200' } });
    expect(save.disabled).toBe(true); // under the safety floor of 1,700
    fireEvent.change(screen.getByLabelText('Daily calories'), { target: { value: '2200' } });
    fireEvent.click(screen.getByRole('button', { name: /^Set carbs to/ }));
    expect(screen.queryByText(/add up to/)).toBeNull();
    fireEvent.change(screen.getByLabelText('Water'), { target: { value: '2500' } });
    fireEvent.click(save);
    const s = getState();
    expect(s.targets).toHaveLength(2);
    expect(s.targets[1]).toMatchObject({ caloriesKcal: 2200, manual: true, bmrKcal: 1700 });
    expect(s.profile?.waterMl).toBe(2500);
    expect(screen.getByText(/^Set by you on/)).toBeTruthy();
  });

  it('changing only the water adds no new calorie target', () => {
    renderProfile(true, '/me/targets');
    fireEvent.click(screen.getByRole('button', { name: 'Adjust targets' }));
    fireEvent.change(screen.getByLabelText('Water'), { target: { value: '2000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(getState().targets).toHaveLength(1);
    expect(getState().profile?.waterMl).toBe(2000);
  });
});
