import { FOODS_ZH } from '../lib/foodNames';
import type { Food } from '../data/types';

/**
 * Foods whose name (English, Chinese or Malay) holds every word typed. Names that start with
 * the words come first, then the order of the list.
 */
export function searchFoods(foods: Food[], query: string, limit = 30): Food[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  return foods
    .flatMap((food) => {
      const names = [
        food.name,
        food.nameZh ?? FOODS_ZH[food.name] ?? '',
        food.nameEn,
        ...food.aliases,
      ].map((n) => n.toLowerCase());
      const all = names.join(' | ');
      if (!words.every((w) => all.includes(w))) return [];
      return [{ food, rank: names.some((n) => n.startsWith(q)) ? 0 : 1 }];
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map((x) => x.food);
}
