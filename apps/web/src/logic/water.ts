import type { Profile } from '../data/types';
import { fmt1 } from '../lib/format';
import { tr } from '../lib/i18n';

// Daily drinking guide by body weight, the common practical rule of roughly
// 30-45 ml per kg depending on activity and climate (e.g. 30-35 ml/kg for
// sedentary adults in air-conditioned settings). It is a range, not a target to
// count; kidney or heart disease may need a different amount set by a doctor.
export type WaterActivity = 'low' | 'normal' | 'high';

export const WATER_ACTIVITY: Record<WaterActivity, { label: string; mlPerKg: number }> = tr({
  low: { label: 'Air-conditioned, mostly sitting', mlPerKg: 30 },
  normal: { label: 'Normal activity', mlPerKg: 35 },
  high: { label: 'Active, outdoors or sweat a lot', mlPerKg: 40 },
});

export const WATER_CUP_ML = 250;

/** Recommended range in ml: weight x factor to weight x (factor + 5). */
export function waterRangeMl(weightKg: number, activity: WaterActivity): [number, number] {
  const f = WATER_ACTIVITY[activity].mlPerKg;
  return [Math.round(weightKg * f), Math.round(weightKg * (f + 5))];
}

/** What to drink a day in ml, from and to: the person's own goal, else the guide. */
export function waterGoalMl(profile: Profile, weightKg: number): [number, number] | null {
  if (profile.screening.kidneyDisease) return null; // the doctor decides
  if (profile.waterMl !== undefined) return [profile.waterMl, profile.waterMl];
  return weightKg > 0 ? waterRangeMl(weightKg, profile.waterActivity ?? 'normal') : null;
}

/** "2.1–2.4" litres, or one number when both ends are the same. */
export const litres = (range: [number, number]) =>
  [...new Set(range.map((ml) => fmt1(ml / 1000)))].join('–');
