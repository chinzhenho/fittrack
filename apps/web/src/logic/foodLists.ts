import type { Food, MealItem, MealType } from '../data/types';

/** Words that do not make it another dish: "Cherry tomatoes and salad" is a tomato salad. */
const SMALL_WORDS = new Set(
  'a and the with of some fresh cherry sliced plain cooked side garnish vegetable piece small large mixed'.split(
    ' ',
  ),
);

const singular = (w: string) =>
  /(tomato|potato)es$/.test(w) ? w.slice(0, -2) : w.length > 3 ? w.replace(/([^s])s$/, '$1') : w;

/**
 * The same for names the AI words a little differently from photo to photo. Only for its own
 * estimates: foods from the database and typed ones are told apart by their id.
 */
export function foodKey(id: string, name: string): string {
  if (!id.startsWith('ai-')) return id;
  const words = name
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .map(singular)
    .filter((w) => w && !SMALL_WORDS.has(w));
  return words.length > 0 ? `ai:${[...new Set(words)].sort().join(' ')}` : id;
}

/** The food behind a logged item, so that AI estimates can be logged again too. */
export function foodOfMeal(m: MealItem, known: Food[], lastTime: string): Food {
  const k = 100 / m.grams;
  return (
    known.find((f) => f.id === m.foodId) ?? {
      id: m.foodId,
      name: m.name,
      ...(m.nameZh && { nameZh: m.nameZh }),
      nameEn: m.name,
      aliases: [],
      per100g: {
        kcal: m.nutrients.kcal * k,
        proteinG: m.nutrients.proteinG * k,
        carbsG: m.nutrients.carbsG * k,
        fatG: m.nutrients.fatG * k,
      },
      source: m.foodId.startsWith('ai-') ? 'ai' : 'user',
      sourceRef: m.sourceRef,
      servings: [{ label: lastTime, grams: m.grams }],
    }
  );
}

const newestFirst = (meals: MealItem[]) =>
  meals.filter((m) => m.grams > 0).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** Foods eaten recently, newest first, each once. */
export function recentFoods(
  meals: MealItem[],
  known: Food[],
  lastTime: string,
  limit = 20,
): Food[] {
  const seen = new Map<string, Food>();
  for (const m of newestFirst(meals)) {
    const key = foodKey(m.foodId, m.name);
    if (!seen.has(key)) seen.set(key, foodOfMeal(m, known, lastTime));
    if (seen.size >= limit) break;
  }
  return [...seen.values()];
}

/** Foods logged on at least two days, the most days first; between equals the newest first. */
export function frequentFoods(
  meals: MealItem[],
  known: Food[],
  lastTime: string,
  limit = 20,
): Food[] {
  const found = new Map<string, { food: Food; days: Set<string> }>();
  for (const m of newestFirst(meals)) {
    const key = foodKey(m.foodId, m.name);
    const had = found.get(key);
    if (had) had.days.add(m.date);
    else found.set(key, { food: foodOfMeal(m, known, lastTime), days: new Set([m.date]) });
  }
  return [...found.values()]
    .filter((x) => x.days.size > 1)
    .sort((a, b) => b.days.size - a.days.size)
    .slice(0, limit)
    .map((x) => x.food);
}

export interface PastMeal {
  key: string;
  date: string;
  meal: MealType;
  label?: string;
  items: { food: Food; grams: number }[];
}

/** Earlier meals of two foods or more, newest first; the same foods again count once. */
export function pastMeals(
  meals: MealItem[],
  known: Food[],
  lastTime: string,
  limit = 10,
): PastMeal[] {
  const groups = new Map<string, PastMeal>();
  for (const m of meals.filter((x) => x.grams > 0)) {
    const key = `${m.date} ${m.meal} ${m.label ?? ''}`;
    const group = groups.get(key) ?? {
      key,
      date: m.date,
      meal: m.meal,
      ...(m.label && { label: m.label }),
      items: [],
    };
    groups.set(key, group);
    const same = group.items.find((x) => x.food.id === m.foodId);
    if (same) same.grams += m.grams;
    else group.items.push({ food: foodOfMeal(m, known, lastTime), grams: m.grams });
  }
  const order: MealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];
  const seen = new Set<string>();
  return [...groups.values()]
    .filter((g) => g.items.length > 1)
    .sort((a, b) => b.date.localeCompare(a.date) || order.indexOf(b.meal) - order.indexOf(a.meal))
    .filter((g) => {
      const foods = g.items
        .map((x) => foodKey(x.food.id, x.food.name))
        .sort()
        .join('|');
      return !seen.has(foods) && seen.add(foods);
    })
    .slice(0, limit);
}

/** Foods this person had with any of `foods` in two meals or more, the most often first. */
export function eatenTogether(
  foods: Food[],
  meals: MealItem[],
  known: Food[],
  lastTime: string,
): Food[] {
  const keys = new Set(foods.map((f) => foodKey(f.id, f.name)));
  const groups = new Map<string, Map<string, MealItem>>();
  for (const m of newestFirst(meals)) {
    const when = `${m.date} ${m.meal}`;
    const group = groups.get(when) ?? new Map<string, MealItem>();
    groups.set(when, group.set(foodKey(m.foodId, m.name), m));
  }
  const found = new Map<string, { food: Food; times: number }>();
  for (const group of groups.values()) {
    if (![...group.keys()].some((k) => keys.has(k))) continue;
    for (const [key, m] of group) {
      if (keys.has(key)) continue;
      const had = found.get(key);
      if (had) had.times++;
      else found.set(key, { food: foodOfMeal(m, known, lastTime), times: 1 });
    }
  }
  return [...found.values()]
    .filter((x) => x.times > 1)
    .sort((a, b) => b.times - a.times)
    .map((x) => x.food);
}
