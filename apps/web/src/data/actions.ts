import { nutrientsFor } from '../logic/nutrition';
import type {
  AppState,
  Food,
  MealItem,
  MealType,
  Profile,
  TargetVersion,
  WeightEntry,
} from './types';

// Pure state transitions. Each takes the state and returns a new one; the UI wraps
// them with store.update(). IDs and timestamps are passed in so tests are deterministic.

export function completeOnboarding(
  s: AppState,
  profile: Profile,
  weight: WeightEntry,
  target: TargetVersion,
): AppState {
  return { ...s, profile, weights: [...s.weights, weight], targets: [...s.targets, target] };
}

export function saveProfile(s: AppState, profile: Profile, target: TargetVersion): AppState {
  return { ...s, profile, targets: [...s.targets, target] };
}

/** Profile changes that do not affect the calorie target (name, avatar, target weight). */
export function updateProfileDetails(s: AppState, profile: Profile): AppState {
  return { ...s, profile };
}

export function addTarget(s: AppState, target: TargetVersion): AppState {
  return { ...s, targets: [...s.targets, target] };
}

export function setLanguage(s: AppState, language: 'en' | 'zh'): AppState {
  return s.profile ? { ...s, profile: { ...s.profile, language } } : s;
}

export function setHideNumbers(s: AppState, hide: boolean): AppState {
  return s.profile ? { ...s, profile: { ...s.profile, hideNumbers: hide } } : s;
}

export function logFood(
  s: AppState,
  args: {
    id: string;
    date: string;
    meal: MealType;
    food: Food;
    grams: number;
    now: string;
    label?: string;
  },
): AppState {
  const label = args.label?.trim().slice(0, 20);
  const item: MealItem = {
    id: args.id,
    date: args.date,
    meal: args.meal,
    ...(label && { label }),
    foodId: args.food.id,
    name: args.food.name,
    ...(args.food.nameZh && { nameZh: args.food.nameZh }),
    grams: args.grams,
    nutrients: nutrientsFor(args.food.per100g, args.grams),
    sourceRef: args.food.sourceRef,
    createdAt: args.now,
  };
  return { ...s, meals: [...s.meals, item] };
}

/**
 * Changes the amount, meal or label of a logged item. Nutrients are a snapshot of the
 * food at logging time, so they are scaled linearly to the new amount.
 */
export function editMeal(
  s: AppState,
  id: string,
  change: { grams: number; meal: MealType; label?: string },
): AppState {
  return {
    ...s,
    meals: s.meals.map((m) => {
      if (m.id !== id) return m;
      const f = change.grams / m.grams;
      const n = m.nutrients;
      const nutrients = {
        kcal: n.kcal * f,
        proteinG: n.proteinG * f,
        carbsG: n.carbsG * f,
        fatG: n.fatG * f,
        ...(n.fiberG !== undefined && { fiberG: n.fiberG * f }),
        ...(n.sugarG !== undefined && { sugarG: n.sugarG * f }),
        ...(n.sodiumMg !== undefined && { sodiumMg: n.sodiumMg * f }),
      };
      const label = change.label?.trim().slice(0, 20);
      const next: MealItem = { ...m, grams: change.grams, meal: change.meal, nutrients };
      delete next.label;
      return {
        ...next,
        ...(change.meal === 'snack' && label ? { label } : {}),
      };
    }),
  };
}

/** Notes ids as deleted, or as brought back, for the next merge with another device. */
function mark(s: AppState, ids: string[], gone: boolean, now: number): AppState {
  if (ids.length === 0) return s;
  const at = gone ? now : -now;
  return { ...s, removed: { ...s.removed, ...Object.fromEntries(ids.map((id) => [id, at])) } };
}

export function removeMeal(s: AppState, id: string, now = Date.now()): AppState {
  return mark({ ...s, meals: s.meals.filter((m) => m.id !== id) }, [id], true, now);
}

export function restoreMeal(s: AppState, item: MealItem, now = Date.now()): AppState {
  if (s.meals.some((m) => m.id === item.id)) return s;
  return mark({ ...s, meals: [...s.meals, item] }, [item.id], false, now);
}

export function addCustomFood(s: AppState, food: Food): AppState {
  return { ...s, customFoods: [...s.customFoods, food] };
}

function toggle(list: string[], value: string, on: boolean): string[] {
  const without = list.filter((v) => v !== value);
  return on ? [...without, value] : without;
}

/**
 * Answer to "did you eat less, or forget some food?" for a low day: eating less
 * counts the day; forgotten food leaves it out of target checks.
 */
export function answerDayCheck(s: AppState, date: string, ateLess: boolean): AppState {
  return {
    ...s,
    completeDays: toggle(s.completeDays, date, ateLess),
    partialDays: toggle(s.partialDays ?? [], date, !ateLess),
  };
}

/** Records the weight for one day, replacing any earlier entry on that day. */
export function setWeightOn(s: AppState, entry: WeightEntry, now = Date.now()): AppState {
  const replaced = s.weights.filter((w) => w.date === entry.date && w.id !== entry.id);
  const next = { ...s, weights: [...s.weights.filter((w) => w.date !== entry.date), entry] };
  return mark(
    mark(
      next,
      replaced.map((w) => w.id),
      true,
      now,
    ),
    s.removed?.[entry.id] ? [entry.id] : [],
    false,
    now,
  );
}

export function removeWeight(s: AppState, id: string, now = Date.now()): AppState {
  return mark({ ...s, weights: s.weights.filter((w) => w.id !== id) }, [id], true, now);
}

export function keepTarget(s: AppState, date: string): AppState {
  return s.adaptiveKeptOn.includes(date)
    ? s
    : { ...s, adaptiveKeptOn: [...s.adaptiveKeptOn, date] };
}

/**
 * Removes every health record (food, weight, water, habits and their settings) but keeps
 * the profile, the plan with its target history, and the user's own foods.
 */
export function clearHealthRecords(s: AppState, now = Date.now()): AppState {
  return {
    ...mark(
      s,
      [...s.meals, ...s.weights].map((x) => x.id),
      true,
      now,
    ),
    meals: [],
    weights: [],
    completeDays: [],
    partialDays: [],
    dismissedInsights: [],
    adaptiveKeptOn: [],
    monthlyJoined: [],
  };
}
