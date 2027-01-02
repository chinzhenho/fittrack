import { addDays, daysBetween } from '@fittrack/engine';
import type { AppState } from '../data/types';
import { energySplit, mealsOn, sumNutrients } from './nutrition';
import { latestWeight } from './targets';
import { mondayOf } from './weekly';

export interface IntakeAverage {
  /** Averages a day, over days with any food logged; null when nothing was logged. */
  avg: { kcal: number; proteinG: number; carbsG: number; fatG: number } | null;
  /** Share of the energy from protein, carbs and fat, in whole % that add up to 100. */
  split: { protein: number; carbs: number; fat: number } | null;
  /** Days behind the average. */
  days: number;
  /** Days with food logged, today included. */
  logged: number;
  /** Average kcal of the logged days in each step of the period, oldest first. */
  bars: { from: string; to: string; kcal: number | null }[];
}

/**
 * What was eaten on average in the last `days` days, in steps of `step` days. Today is still
 * going on and would pull the average down, so it only counts when it is the only logged day.
 */
export function intakeAverage(
  s: AppState,
  today: string,
  days: number,
  step: number,
): IntakeAverage {
  const eaten = Array.from({ length: days }, (_, back) => {
    const meals = mealsOn(s.meals, addDays(today, -back));
    return meals.length ? sumNutrients(meals) : null;
  });
  const onlyToday = eaten.slice(1).every((d) => d === null);
  const counted = eaten.map((d, back) => (back === 0 && !onlyToday ? null : d));
  const bars: IntakeAverage['bars'] = [];
  // Counted back from today, so the newest step is always a whole one.
  for (let back = 0; back < days; back += step) {
    const end = Math.min(back + step, days);
    const list = (step === 1 ? eaten : counted).slice(back, end).filter((d) => d !== null);
    bars.unshift({
      from: addDays(today, 1 - end),
      to: addDays(today, -back),
      kcal: list.length ? list.reduce((a, d) => a + d.kcal, 0) / list.length : null,
    });
  }
  const list = counted.filter((d) => d !== null);
  const logged = eaten.filter((d) => d !== null).length;
  if (list.length === 0) return { avg: null, split: null, days: 0, logged, bars };
  const sum = sumNutrients(list.map((nutrients) => ({ nutrients })));
  const avg = {
    kcal: sum.kcal / list.length,
    proteinG: sum.proteinG / list.length,
    carbsG: sum.carbsG / list.length,
    fatG: sum.fatG / list.length,
  };
  return { avg, split: energySplit(avg), days: list.length, logged, bars };
}

/** The calendar week of today, Monday to Sunday; the days still to come have no food. */
export function intakeThisWeek(s: AppState, today: string): IntakeAverage {
  const monday = mondayOf(today);
  const r = intakeAverage(s, today, daysBetween(monday, today) + 1, 1);
  for (let i = r.bars.length; i < 7; i++) {
    const date = addDays(monday, i);
    r.bars.push({ from: date, to: date, kcal: null });
  }
  return r;
}

/** 'early': too few weigh-ins for a date; 'away': the weight does not move towards the goal. */
export type GoalDate =
  { kind: 'date'; date: string } | { kind: 'early' } | { kind: 'away' } | { kind: 'reached' };

const WINDOW_DAYS = 28;
const LONGEST_DAYS = 3 * 365;

/**
 * When the target weight would be reached at the present pace: a straight line through the
 * weigh-ins of the last four weeks, once there are 4 of them over 2 weeks; 'early' until then. 'away' when the weight stands still, moves the other way or needs over 3 years.
 */
export function goalDate(s: AppState, today: string): GoalDate | null {
  const p = s.profile;
  const now = latestWeight(s.weights)?.weightKg;
  if (!p || p.targetWeightKg === undefined || p.goal === 'maintain' || now === undefined)
    return null;
  const left = p.targetWeightKg - now;
  const down = p.goal === 'fat_loss';
  if (down ? left >= 0 : left <= 0) return { kind: 'reached' };

  const start = addDays(today, -WINDOW_DAYS);
  const pts = s.weights
    .filter((w) => w.date >= start && w.date <= today)
    .map((w) => ({ x: daysBetween(start, w.date), y: w.weightKg }));
  const xs = pts.map((q) => q.x);
  if (pts.length < 4 || Math.max(...xs) - Math.min(...xs) < 14) return { kind: 'early' };
  const mx = xs.reduce((a, b) => a + b, 0) / pts.length;
  const my = pts.reduce((a, q) => a + q.y, 0) / pts.length;
  const perDay =
    pts.reduce((a, q) => a + (q.x - mx) * (q.y - my), 0) /
    pts.reduce((a, q) => a + (q.x - mx) ** 2, 0);
  const days = Math.ceil(left / perDay);
  if (!Number.isFinite(days) || days <= 0 || days > LONGEST_DAYS) return { kind: 'away' };
  return { kind: 'date', date: addDays(today, days) };
}
