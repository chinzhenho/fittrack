import type { AppState, WeightEntry } from './types';

// Combines two copies of the state when both changed (e.g. guest data on this phone
// plus an existing cloud account, or edits on two devices while one was offline).
// Records are merged by id so nothing logged on either side is lost; for the profile
// and same-id records the copy with the later updatedAt wins.
// Deleted meals and weigh-ins stay deleted (state.removed), whichever copy still has them.

function byId<T extends { id: string }>(older: T[], newer: T[]): T[] {
  const map = new Map<string, T>();
  for (const x of older) map.set(x.id, x);
  for (const x of newer) map.set(x.id, x);
  return [...map.values()];
}

function union(a: string[], b: string[]): string[] {
  return [...new Set([...a, ...b])].sort();
}

/** What was deleted or brought back on either side; the later step counts. */
function joinRemoved(a: AppState, b: AppState): Record<string, number> {
  const out = { ...a.removed };
  for (const [id, at] of Object.entries(b.removed ?? {}))
    if (Math.abs(at) >= Math.abs(out[id] ?? 0)) out[id] = at;
  return out;
}

/** Only one weigh-in a day counts: of two from the same day, the later one. */
function onePerDay(weights: WeightEntry[]): WeightEntry[] {
  const map = new Map<string, WeightEntry>();
  for (const w of weights) {
    const other = map.get(w.date);
    if (!other || other.measuredAt <= w.measuredAt) map.set(w.date, w);
  }
  return [...map.values()];
}

export function mergeStates(a: AppState, b: AppState): AppState {
  const [older, newer] = a.updatedAt <= b.updatedAt ? [a, b] : [b, a];
  const removed = joinRemoved(older, newer);
  const kept = (x: { id: string }) => !((removed[x.id] ?? 0) > 0);
  return {
    schemaVersion: 1,
    updatedAt: newer.updatedAt,
    ownerId: newer.ownerId ?? older.ownerId,
    profile: newer.profile ?? older.profile,
    targets: byId(older.targets, newer.targets),
    customFoods: byId(older.customFoods, newer.customFoods),
    meals: byId(older.meals, newer.meals).filter(kept),
    weights: onePerDay(byId(older.weights, newer.weights).filter(kept)),
    completeDays: union(older.completeDays, newer.completeDays),
    partialDays: union(older.partialDays ?? [], newer.partialDays ?? []),
    dismissedInsights: union(older.dismissedInsights ?? [], newer.dismissedInsights ?? []),
    adaptiveKeptOn: union(older.adaptiveKeptOn ?? [], newer.adaptiveKeptOn ?? []),
    monthlyJoined: union(older.monthlyJoined ?? [], newer.monthlyJoined ?? []),
    ...(Object.keys(removed).length > 0 && { removed }),
  };
}

export type SyncDecision = 'use_cloud' | 'push_local' | 'merge' | 'nothing' | 'clear';

/**
 * What to do when signing in or reopening the app.
 * localDirty: this browser has changes not yet saved to the cloud.
 * syncedAt: updatedAt of the copy both sides last agreed on. A cloud copy with another time
 * was changed by another device since, so saving over it would lose what was logged there.
 */
export function decideSync(
  local: AppState,
  cloud: AppState | null,
  userId: string,
  localDirty: boolean,
  syncedAt: string | null,
): SyncDecision {
  const localHasData = local.profile !== null;
  // Another account's leftovers on a shared device never go into this one.
  if (localHasData && local.ownerId !== null && local.ownerId !== userId)
    return cloud ? 'use_cloud' : 'clear';
  if (!cloud) return localHasData ? 'push_local' : 'nothing';
  if (!localHasData) return 'use_cloud';
  if (local.ownerId === null) return 'merge'; // guest data meets an existing account
  if (cloud.updatedAt === syncedAt) return localDirty ? 'push_local' : 'nothing';
  // Clocks differ between devices, so an older time can still be a later change: keep both.
  return !localDirty && cloud.updatedAt > local.updatedAt ? 'use_cloud' : 'merge';
}
