import { describe, expect, it } from 'vitest';
import { clearHealthRecords, removeMeal, removeWeight, restoreMeal, setWeightOn } from './actions';
import { decideSync, mergeStates } from './merge';
import { emptyState, type AppState, type MealItem, type Profile, type WeightEntry } from './types';

const profile = { goal: 'maintain' } as Profile;
const w = (id: string, kg: number, date = `2026-10-0${id}`): WeightEntry => ({
  id,
  date,
  measuredAt: `${date}T0${id}:00:00Z`,
  weightKg: kg,
});
const state = (patch: Partial<AppState>): AppState => ({ ...emptyState, profile, ...patch });

describe('decideSync', () => {
  const U = 'user-1';
  it('uploads local data to an empty account', () => {
    expect(decideSync(state({ ownerId: null }), null, U, true, null)).toBe('push_local');
    expect(decideSync(emptyState, null, U, false, null)).toBe('nothing');
  });
  it('downloads the cloud copy to a fresh device', () => {
    expect(decideSync(emptyState, state({ updatedAt: 'b' }), U, false, 'a')).toBe('use_cloud');
  });
  it("replaces another account's leftovers with the cloud copy", () => {
    expect(decideSync(state({ ownerId: 'other' }), state({}), U, true, 'a')).toBe('use_cloud');
  });
  it("never uploads another account's leftovers into an empty account", () => {
    expect(decideSync(state({ ownerId: 'other' }), null, U, true, null)).toBe('clear');
    expect(decideSync(state({ ownerId: 'other' }), null, U, false, 'a')).toBe('clear');
  });
  it('merges guest data into an existing account', () => {
    expect(decideSync(state({ ownerId: null }), state({}), U, true, 'a')).toBe('merge');
  });
  it('uses last-write-wins when only one side changed', () => {
    expect(
      decideSync(state({ ownerId: U, updatedAt: 'a' }), state({ updatedAt: 'b' }), U, false, 'a'),
    ).toBe('use_cloud');
    expect(
      decideSync(state({ ownerId: U, updatedAt: 'b' }), state({ updatedAt: 'a' }), U, false, 'a'),
    ).toBe('nothing');
    expect(
      decideSync(state({ ownerId: U, updatedAt: 'b' }), state({ updatedAt: 'a' }), U, true, 'a'),
    ).toBe('push_local');
  });
  it('merges when another device saved since, even if this one changed last', () => {
    expect(
      decideSync(state({ ownerId: U, updatedAt: 'c' }), state({ updatedAt: 'b' }), U, true, 'a'),
    ).toBe('merge');
  });
  it('keeps both when the other device has a slow clock', () => {
    expect(
      decideSync(state({ ownerId: U, updatedAt: 'c' }), state({ updatedAt: 'b' }), U, false, 'c'),
    ).toBe('merge');
  });
  it('merges when both sides changed', () => {
    expect(
      decideSync(state({ ownerId: U, updatedAt: 'a' }), state({ updatedAt: 'b' }), U, true, 'a'),
    ).toBe('merge');
  });
});

describe('mergeStates', () => {
  it('keeps records from both sides and the newer profile', () => {
    const older = state({
      updatedAt: '2026-10-11',
      weights: [w('1', 70), w('2', 71)],
      completeDays: ['2026-10-10'],
    });
    const newerProfile = { goal: 'fat_loss' } as Profile;
    const newer = state({
      updatedAt: '2026-10-12',
      profile: newerProfile,
      weights: [w('2', 72), w('3', 73)],
      completeDays: ['2026-10-11'],
    });
    const m = mergeStates(newer, older);
    expect(m.profile).toBe(newerProfile);
    expect(m.weights.map((x) => [x.id, x.weightKg])).toEqual([
      ['1', 70],
      ['2', 72],
      ['3', 73],
    ]);
    expect(m.completeDays).toEqual(['2026-10-10', '2026-10-11']);
    expect(m.updatedAt).toBe('2026-10-12');
  });

  it('keeps one weigh-in a day, the later one, when two devices logged the same day', () => {
    const a = state({ updatedAt: 'a', weights: [w('5', 70.2, '2026-10-12')] });
    const b = state({ updatedAt: 'b', weights: [w('3', 71, '2026-10-12')] });
    expect(mergeStates(a, b).weights.map((x) => x.weightKg)).toEqual([70.2]);
  });

  const lunch = { id: 'm1', date: '2026-10-12', createdAt: '2026-10-12T05:00:00Z' } as MealItem;

  it('keeps a deleted meal deleted, and one brought back with Undo', () => {
    const before = state({ updatedAt: 'a', meals: [lunch] });
    const deleted = { ...removeMeal(before, 'm1', 100), updatedAt: 'b' };
    const other = { ...before, updatedAt: 'c' };
    expect(mergeStates(deleted, other).meals).toEqual([]);
    expect(mergeStates(other, deleted).meals).toEqual([]);
    const undone = { ...restoreMeal(deleted, lunch, 200), updatedAt: 'd' };
    expect(mergeStates(undone, { ...deleted, updatedAt: 'e' }).meals).toEqual([lunch]);
  });

  it('keeps the corrected weight of a past day', () => {
    const before = state({ updatedAt: 'a', weights: [w('8', 80, '2026-10-12')] });
    const fixed = setWeightOn(before, w('7', 70, '2026-10-12'), 100);
    const m = mergeStates({ ...fixed, updatedAt: 'b' }, { ...before, updatedAt: 'c' });
    expect(m.weights.map((x) => x.weightKg)).toEqual([70]);
  });

  it('moves a weigh-in to another day without losing it', () => {
    const before = state({ updatedAt: 'a', weights: [w('8', 80, '2026-10-12')] });
    const moved = setWeightOn(removeWeight(before, '8', 100), w('8', 80, '2026-10-11'), 100);
    const m = mergeStates({ ...moved, updatedAt: 'c' }, { ...before, updatedAt: 'b' });
    expect(m.weights.map((x) => x.date)).toEqual(['2026-10-11']);
  });

  it('keeps cleared records cleared', () => {
    const before = state({ updatedAt: 'a', meals: [lunch], weights: [w('8', 80, '2026-10-12')] });
    const m = mergeStates(
      { ...clearHealthRecords(before, 100), updatedAt: 'b' },
      { ...before, updatedAt: 'c' },
    );
    expect([m.meals, m.weights]).toEqual([[], []]);
  });
});
