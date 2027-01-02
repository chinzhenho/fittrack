import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../components/Toast';
import { getState, replaceState } from '../data/store';
import { emptyState, type Profile } from '../data/types';
import { BUILT_IN_FOODS } from '../data/foods';
import { AddFood } from './AddFood';
import { analyzeFoodPhoto } from '../data/aiPhoto';
import { setPendingPhoto } from '../data/pendingPhoto';
import type * as AiPhotoModule from '../data/aiPhoto';
import type * as AuthModule from '../data/auth';

vi.mock('../data/auth', async (original) => ({
  ...(await original<typeof AuthModule>()),
  useAuth: () => ({ status: 'signedIn', user: { email: 'a@example.com' } }),
}));

vi.mock('../data/aiPhoto', async (original) => ({
  ...(await original<typeof AiPhotoModule>()),
  analyzeFoodPhoto: vi.fn(() =>
    Promise.resolve({
      ok: true,
      remaining: 7,
      result: {
        isFood: true,
        confidence: 'high',
        model: 'gemini-test',
        items: [
          {
            name: 'Nasi lemak (fried fish)',
            grams: 335,
            matchId: 'sg-F05100089',
            nutrients: { kcal: 600, proteinG: 25, carbsG: 70, fatG: 25 },
          },
          {
            name: 'Iced Milo',
            grams: 300,
            nutrients: { kcal: 180, proteinG: 5, carbsG: 30, fatG: 4 },
          },
        ],
      },
    }),
  ),
}));

const SIGNAL = expect.any(AbortSignal) as AbortSignal;

URL.createObjectURL = () => 'blob:test';
URL.revokeObjectURL = () => undefined;

beforeEach(() => {
  replaceState(emptyState);
  localStorage.clear();
});
afterEach(cleanup);

function renderAdd(path = '/diary/add?meal=lunch&date=2026-10-13') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <Routes>
          <Route path="/diary/add" element={<AddFood />} />
          <Route path="/today" element={<p>diary</p>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('AI photo logging', () => {
  it('analyses a photo from the camera button as soon as consent is given', async () => {
    vi.mocked(analyzeFoodPhoto).mockClear();
    const photo = new File(['x'], 'snap.jpg', { type: 'image/jpeg' });
    setPendingPhoto(photo);
    renderAdd();
    expect(analyzeFoodPhoto).not.toHaveBeenCalled(); // waits for consent
    fireEvent.click(screen.getByLabelText('I understand, analyse my photo'));
    await screen.findByText('Iced Milo');
    expect(analyzeFoodPhoto).toHaveBeenCalledWith(photo, undefined, SIGNAL);
  });

  it('looks at an album photo straight away too', async () => {
    vi.mocked(analyzeFoodPhoto).mockClear();
    const photo = new File(['x'], 'album.jpg', { type: 'image/jpeg' });
    setPendingPhoto(photo, '', 'album');
    renderAdd();
    fireEvent.click(screen.getByLabelText('I understand, analyse my photo'));
    await screen.findByText('Iced Milo');
    expect(analyzeFoodPhoto).toHaveBeenCalledWith(photo, undefined, SIGNAL);
  });

  it('offers Try again with the same photo when the AI is busy', async () => {
    vi.mocked(analyzeFoodPhoto).mockClear();
    vi.mocked(analyzeFoodPhoto).mockResolvedValueOnce({
      ok: false,
      error: 'unavailable',
      reason: 'limit-secret-wrong',
    });
    const photo = new File(['x'], 'snap.jpg', { type: 'image/jpeg' });
    setPendingPhoto(photo, 'kopi O');
    renderAdd();
    fireEvent.click(screen.getByLabelText('I understand, analyse my photo'));
    const again = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.getByText(/limit-secret-wrong/)).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Add food');
    fireEvent.click(again);
    await screen.findByText('Iced Milo');
    expect(analyzeFoodPhoto).toHaveBeenCalledTimes(2);
    expect(analyzeFoodPhoto).toHaveBeenLastCalledWith(photo, 'kopi O', SIGNAL);
  });

  it('re-analyses the same photo with the user note', async () => {
    vi.mocked(analyzeFoodPhoto).mockClear();
    const photo = new File(['x'], 'snap.jpg', { type: 'image/jpeg' });
    setPendingPhoto(photo);
    renderAdd();
    fireEvent.click(screen.getByLabelText('I understand, analyse my photo'));
    await screen.findByText('Iced Milo');
    const again = screen.getByRole('button', { name: /Re-analyse/ }) as HTMLButtonElement;
    expect(again.disabled).toBe(true); // needs a note first
    fireEvent.change(screen.getByLabelText('Note for the AI'), {
      target: { value: 'only half the rice' },
    });
    fireEvent.click(again);
    await screen.findByText('Iced Milo');
    expect(analyzeFoodPhoto).toHaveBeenLastCalledWith(photo, 'only half the rice', SIGNAL);
    expect(analyzeFoodPhoto).toHaveBeenCalledTimes(2);
  });

  it('asks once for consent, then logs the checked items with edited amounts', async () => {
    render(
      <MemoryRouter initialEntries={['/diary/add?meal=lunch&date=2026-10-13']}>
        <ToastProvider>
          <Routes>
            <Route path="/diary/add" element={<AddFood />} />
            <Route path="/today" element={<p>diary</p>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );
    expect(screen.queryByLabelText('Choose from album')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Scan food/ }));
    fireEvent.click(screen.getByLabelText('I understand, start using AI snaps'));
    const photo = new File(['x'], 'food.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText('Choose from album'), { target: { files: [photo] } });
    await screen.findByText('Iced Milo');
    expect(analyzeFoodPhoto).toHaveBeenLastCalledWith(photo, undefined, SIGNAL);
    // Drink: halve the amount. Nasi lemak stays at the database serving.
    fireEvent.click(screen.getByRole('button', { name: /^Iced Milo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Enter exact grams' }));
    fireEvent.change(screen.getByLabelText(/Exact amount/), { target: { value: '150' } });
    // 693.45 (SG FoodID) + 90 (AI estimate, 180 kcal per 300 g, halved)
    expect(screen.getByText('about 783 kcal')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add to Lunch' }));

    const meals = getState().meals;
    expect(meals).toHaveLength(2);
    expect(meals[0]).toMatchObject({ foodId: 'sg-F05100089', grams: 335, date: '2026-10-13' });
    expect(meals[0]?.nutrients.kcal).toBeCloseTo(693.45, 10);
    expect(meals[1]).toMatchObject({ name: 'Iced Milo', grams: 150 });
    expect(meals[1]?.nutrients.kcal).toBeCloseTo(90, 10);
    expect(localStorage.getItem('fittrack:aiPhotoConsent')).toBe('1');
  });

  it('changes a food in everyday units, without grams, and leaves out what was not eaten', async () => {
    setPendingPhoto(new File(['x'], 'snap.jpg', { type: 'image/jpeg' }));
    renderAdd();
    fireEvent.click(screen.getByLabelText('I understand, analyse my photo'));
    await screen.findByText('Iced Milo');
    expect(screen.queryByText(/^about \d+ g/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Iced Milo.*1 glass/ }));
    fireEvent.click(screen.getByLabelText('1½'));
    expect(screen.getByText('1½ glasses')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Nasi lemak.*1 plate/ }));
    fireEvent.click(screen.getByRole('button', { name: "Didn't eat this" }));
    expect(screen.getByText('Left out')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add to Lunch' }));
    expect(getState().meals.map((m) => [m.name, m.grams])).toEqual([['Iced Milo', 450]]);
  });

  it('shows no calories while numbers are hidden', async () => {
    replaceState({ ...emptyState, profile: { hideNumbers: true } as Profile });
    setPendingPhoto(new File(['x'], 'snap.jpg', { type: 'image/jpeg' }));
    renderAdd();
    expect(screen.queryByText(/kcal/)).toBeNull();
    fireEvent.click(screen.getByLabelText('I understand, analyse my photo'));
    await screen.findByText('Iced Milo');
    fireEvent.click(screen.getByRole('button', { name: /^Iced Milo/ }));
    expect(screen.queryByText(/kcal/)).toBeNull();
  });

  it('takes the part that was eaten off everything, and adds what the photo hides', async () => {
    setPendingPhoto(new File(['x'], 'snap.jpg', { type: 'image/jpeg' }));
    renderAdd();
    fireEvent.click(screen.getByLabelText('I understand, analyse my photo'));
    await screen.findByText('Iced Milo');
    fireEvent.click(screen.getByLabelText('½'));
    // Added to what was on the table, so the part that was eaten counts for it too.
    fireEvent.click(screen.getByRole('button', { name: 'Add a missing food' }));
    fireEvent.change(screen.getByLabelText('Search food'), { target: { value: 'curry gravy' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Curry gravy' }));
    expect(screen.queryByLabelText('Search food')).toBeNull(); // closed again
    fireEvent.click(screen.getByRole('button', { name: 'Add to Lunch' }));
    expect(getState().meals.map((m) => [m.name, m.grams])).toEqual([
      ['Nasi lemak (fried fish set)', 167.5],
      ['Iced Milo', 150],
      ['Curry gravy', 23.5],
    ]);
  });

  it('logs an earlier meal again, all foods at once, in half portions', () => {
    const egg = BUILT_IN_FOODS.find((f) => f.name === 'Boiled egg')!;
    const rice = BUILT_IN_FOODS.find((f) => f.name === 'White rice (cooked)')!;
    const meals = [egg, rice].map((f, i) => ({
      id: `m${i}`,
      date: '2026-10-12',
      meal: 'dinner' as const,
      foodId: f.id,
      name: f.name,
      grams: 100,
      nutrients: f.per100g,
      sourceRef: f.sourceRef,
      createdAt: `2026-10-12T10:0${i}:00Z`,
    }));
    replaceState({ ...emptyState, meals });
    renderAdd();
    fireEvent.click(screen.getByRole('button', { name: 'Whole meals' }));
    fireEvent.click(screen.getByRole('button', { name: /^Add .*Dinner/ }));
    fireEvent.click(screen.getByLabelText('½'));
    fireEvent.click(screen.getByRole('button', { name: 'Add to Lunch' }));
    expect(
      getState()
        .meals.slice(2)
        .map((m) => [m.name, m.meal, m.grams]),
    ).toEqual([
      ['Boiled egg', 'lunch', 50],
      ['White rice (cooked)', 'lunch', 50],
    ]);
  });

  it('can be cancelled while the AI is looking; a late answer changes nothing', async () => {
    let answer: (v: Awaited<ReturnType<typeof analyzeFoodPhoto>>) => void = () => {};
    vi.mocked(analyzeFoodPhoto).mockReturnValueOnce(new Promise((r) => (answer = r)));
    setPendingPhoto(new File(['x'], 'album.jpg', { type: 'image/jpeg' }), 'laksa', 'album');
    renderAdd();
    fireEvent.click(screen.getByLabelText('I understand, analyse my photo'));
    expect(await screen.findByRole('heading', { name: 'Analyzing Photo' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    answer({ ok: false, error: 'unavailable' });
    await Promise.resolve();
    expect(screen.getByRole('heading', { name: 'Add food' })).toBeTruthy();
    expect(screen.queryByText('AI is currently busy')).toBeNull();
  });

  it('ticks a found food, logs it in the chosen portion size, and can undo it', () => {
    renderAdd();
    fireEvent.change(screen.getByLabelText('Search food'), { target: { value: 'boiled egg' } });
    const plus = screen.getByRole('button', { name: 'Add Boiled egg' });
    fireEvent.click(plus);
    expect(plus.getAttribute('aria-pressed')).toBe('true');
    expect(getState().meals).toEqual([]); // nothing is logged before the button below
    const add = () => fireEvent.click(screen.getByRole('button', { name: /^Add to Lunch/ }));
    fireEvent.click(screen.getByLabelText('2x'));
    add();
    const meal = getState().meals[0]!;
    expect(meal).toMatchObject({ name: 'Boiled egg', meal: 'lunch', date: '2026-10-13' });
    const egg = BUILT_IN_FOODS.find((f) => f.name === 'Boiled egg')!;
    expect(meal.grams).toBeCloseTo((egg.servings?.[0]?.grams ?? 100) * 2, 1);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(getState().meals).toEqual([]);
  });
});
