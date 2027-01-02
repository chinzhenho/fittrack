import { foodKind, type FoodKind } from '../logic/foodKind';
import type { Food } from '../data/types';
import { FOOD_UNITS, type FoodUnit } from '../logic/aiFood';
import { getLang, t } from './i18n';

/** An amount as people say it: so many bowls or pieces. Without a unit, less or more than seen. */
export interface Portion {
  unit: FoodUnit | 'serving' | null;
  /** How many are in the photo. */
  count: number;
  /** Grams of one. */
  per: number;
}

const BY_KIND: Partial<Record<FoodKind, FoodUnit>> = {
  rice: 'bowl',
  noodles: 'bowl',
  soup: 'bowl',
  hotDrink: 'cup',
  coldDrink: 'glass',
  flatbread: 'piece',
  toast: 'slice',
  bun: 'piece',
  egg: 'piece',
  chicken: 'piece',
  fish: 'piece',
  cake: 'piece',
};

function fromServing(food: Food): Portion | null {
  const serving = food.servings?.[0];
  const m = serving?.label.match(/^(\d+) (\w+)/);
  if (!serving || !m) return null;
  const count = Number(m[1]);
  const word = { tbsp: 'spoon', pc: 'piece', slices: 'slice' }[m[2] ?? ''] ?? m[2];
  const unit = FOOD_UNITS.find((u) => u === word) ?? 'serving';
  return { unit, count, per: serving.grams / count };
}

/** One serving of a food added by hand. */
export const servingPortion = (food: Food): Portion =>
  fromServing(food) ?? seenPortion({ grams: food.servings?.[0]?.grams ?? 100 }, food);

/** What the AI saw: in its own unit, else the food's usual one, else what its name suggests. */
export function seenPortion(
  seen: { grams: number; unit?: FoodUnit; count?: number },
  food: Food,
): Portion {
  if (seen.unit && seen.count)
    return { unit: seen.unit, count: seen.count, per: seen.grams / seen.count };
  const unit = fromServing(food)?.unit ?? BY_KIND[foodKind(food.name)] ?? null;
  return { unit, count: 1, per: seen.grams };
}

const LESS = 2 / 3;
const MORE = 4 / 3;

/** The amounts offered: halves up to two, whole ones when more are in the photo. */
export function portionChoices(p: Portion): number[] {
  if (!p.unit) return [LESS, 1, MORE];
  if (p.count <= 2) return [0.5, 1, 1.5, 2];
  return Array.from({ length: p.count + 1 }, (_, i) => i + 1);
}

/** The offered amount these grams stand for, if any. */
export const choiceOf = (p: Portion, grams: number): number | undefined =>
  portionChoices(p).find((n) => Math.abs(n * p.per - grams) < 0.05);

const amount = (n: number) =>
  n === 0.5 ? '½' : Number.isInteger(n) ? String(n) : `${Math.floor(n)}½`;

/** A choice without its unit. */
export function choiceText(p: Portion, n: number): string {
  if (p.unit) return amount(n);
  return n < 1 ? t('Less') : n > 1 ? t('More') : t('Normal');
}

/** Chinese counts pieces of different things with different words. */
function pieceWord(name: string): string {
  if (/ball|egg|ketupat|wantan/i.test(name)) return '个';
  const kind = foodKind(name);
  if (kind === 'flatbread') return '片';
  return ['bun', 'dumplings', 'fruit', 'egg'].includes(kind) ? '个' : '块';
}

/** A choice with its unit, e.g. "1½ bowls". */
export function portionText(p: Portion, n: number, name: string): string {
  const v = { n: amount(n) };
  const one = n <= 1;
  switch (p.unit) {
    case null:
      return choiceText(p, n);
    case 'bowl':
      return one ? t('{n} bowl', v) : t('{n} bowls', v);
    case 'plate':
      return one ? t('{n} plate', v) : t('{n} plates', v);
    case 'cup':
      return one ? t('{n} cup', v) : t('{n} cups', v);
    case 'glass':
      return one ? t('{n} glass', v) : t('{n} glasses', v);
    case 'slice':
      return one ? t('{n} slice', v) : t('{n} slices', v);
    case 'stick':
      return one ? t('{n} stick', v) : t('{n} sticks', v);
    case 'spoon':
      return one ? t('{n} spoon', v) : t('{n} spoons', v);
    case 'serving':
      return one ? t('{n} serving', v) : t('{n} servings', v);
    case 'piece': {
      const text = one ? t('{n} piece', v) : t('{n} pieces', v);
      return getLang() === 'zh' ? text.replace('块', pieceWord(name)) : text;
    }
  }
}
