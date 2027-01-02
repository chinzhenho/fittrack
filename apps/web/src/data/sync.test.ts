import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { removeMeal } from './actions';
import { emptyState, type AppState, type MealItem } from './types';

// One cloud row, as another device sees it too.
const cloud = vi.hoisted(() => ({ state: null as unknown, full: 0, looks: 0 }));

vi.mock('./auth', () => {
  const user = { id: 'u1' };
  return {
    getAuth: () => ({ status: 'signedIn', user }),
    onAuthChange: (l: () => void) => {
      l();
      return () => {};
    },
  };
});
vi.mock('./supabase', () => ({
  supabase: {
    from: () => ({
      select: (cols: string) => ({
        eq: () => ({
          maybeSingle: () => {
            const state = cloud.state as AppState;
            if (cols === 'state') {
              cloud.full++;
              return Promise.resolve({ data: { state }, error: null });
            }
            cloud.looks++;
            return Promise.resolve({ data: { at: state.updatedAt }, error: null });
          },
        }),
      }),
      upsert: (row: { state: unknown }) => {
        cloud.state = row.state;
        return Promise.resolve({ error: null });
      },
    }),
  },
}));

const meal = { id: 'm1', date: '2027-01-02', meal: 'lunch', name: 'Kopi O' } as MealItem;
let visible: DocumentVisibilityState = 'visible';

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visible);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('shows what another device deleted, without a refresh', async () => {
  const first = {
    ...emptyState,
    ownerId: 'u1',
    updatedAt: '2027-01-02T10:00:00.000Z',
    profile: { nickname: 'A' },
    meals: [meal],
  } as unknown as AppState;
  cloud.state = first;
  const { startSync } = await import('./sync');
  const { getState } = await import('./store');
  startSync();
  await vi.advanceTimersByTimeAsync(100);
  expect(getState().meals).toHaveLength(1);

  // Nothing new: only the time is asked for, never the whole copy.
  const full = cloud.full;
  await vi.advanceTimersByTimeAsync(20_000);
  expect(cloud.looks).toBe(4);
  expect(cloud.full).toBe(full);

  // The other device deletes the meal while this page is hidden, then it is shown.
  cloud.state = { ...removeMeal(first, 'm1'), updatedAt: '2027-01-02T10:05:00.000Z' };
  visible = 'hidden';
  await vi.advanceTimersByTimeAsync(20_000);
  expect(cloud.looks).toBe(4);
  visible = 'visible';
  await vi.advanceTimersByTimeAsync(5_100);
  expect(getState().meals).toHaveLength(0);
  expect((cloud.state as AppState).meals).toHaveLength(0);
});
