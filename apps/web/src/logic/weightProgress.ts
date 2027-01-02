import { addDays, daysBetween } from '@fittrack/engine';
import type { AppState, WeightEntry } from '../data/types';
import { latestWeight, startWeightKg } from './targets';

export interface WeightProgress {
  now: number | null;
  start: number | null;
  /** Not set while the goal is to stay at the same weight. */
  goalKg: number | undefined;
  /** Kilograms since the start, below zero when lighter. */
  change: number | null;
  reached: boolean;
  /** Way to the goal from 0 to 1; null when there is no way to measure it. */
  share: number | null;
}

/** Where the weight stands between the start and the goal, for losing and for gaining. */
export function weightProgress(s: AppState): WeightProgress {
  const goal = s.profile?.goal;
  const now = latestWeight(s.weights)?.weightKg ?? null;
  const start = startWeightKg(s);
  const goalKg = goal === 'maintain' ? undefined : s.profile?.targetWeightKg;
  const change = now !== null && start !== null ? now - start : null;
  const down = goal === 'fat_loss';
  const reached = now !== null && goalKg !== undefined && (down ? now <= goalKg : now >= goalKg);
  let share: number | null = null;
  if (reached) share = 1;
  else if (goalKg !== undefined && start !== null && change !== null) {
    // The goal may have been moved to the other side of the start weight.
    if (goalKg !== start && down === goalKg < start)
      share = Math.min(1, Math.max(0, change / (goalKg - start)));
  }
  return { now, start, goalKg, change, reached, share };
}

/** The weigh-in nearest to a week before `date`, from 5 to 14 days earlier. */
export function weighInWeekBefore(weights: WeightEntry[], date: string): WeightEntry | null {
  const off = (w: WeightEntry) => Math.abs(daysBetween(w.date, date) - 7);
  return (
    weights
      .filter((w) => w.date <= addDays(date, -5) && w.date >= addDays(date, -14))
      .sort((a, b) => off(a) - off(b) || b.date.localeCompare(a.date))[0] ?? null
  );
}

/**
 * The newest weigh-in of the last `days` days against an earlier one: a week before it for a
 * week, else the first of the period. Null without two weigh-ins to compare.
 */
export function weightChange(
  weights: WeightEntry[],
  today: string,
  days: number,
): { kg: number; since: string } | null {
  const start = addDays(today, 1 - days);
  const now = latestWeight(weights);
  if (!now || now.date < start) return null;
  const before =
    days <= 7
      ? weighInWeekBefore(weights, now.date)
      : (weights
          .filter((w) => w.date >= start && w.date < now.date)
          .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null);
  return before && { kg: now.weightKg - before.weightKg, since: before.date };
}
