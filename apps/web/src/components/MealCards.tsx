import { useState } from 'react';
import type { MealItem, MealType } from '../data/types';
import { fmtInt } from '../lib/format';
import { t, tr } from '../lib/i18n';
import { MEAL_LABELS, MEAL_TYPES, mealsOn, sumNutrients } from '../logic/nutrition';
import { Glyph } from './Icons';
import { MealRow } from './MealRow';
import { SnapButton } from './SnapButton';

const EMPTY: Record<MealType, string> = tr({
  breakfast: 'No breakfast logged yet',
  lunch: 'No lunch logged yet',
  dinner: 'No dinner logged yet',
  snack: 'No snacks logged yet',
});

/**
 * The four meals of a day, one card each: name, calories and + on white, the foods on pale
 * green below. A tap on the name folds the foods away.
 */
export function MealCards({
  meals,
  date,
  hide,
  onEdit,
}: {
  meals: MealItem[];
  date: string;
  hide: boolean;
  onEdit: (item: MealItem) => void;
}) {
  const [folded, setFolded] = useState<ReadonlySet<MealType>>(new Set());
  const day = mealsOn(meals, date);
  const fold = (meal: MealType) =>
    setFolded((old) => {
      const next = new Set(old);
      if (!next.delete(meal)) next.add(meal);
      return next;
    });
  return (
    <section aria-label={t('Meals')}>
      <ul className="space-y-3">
        {MEAL_TYPES.map((meal) => {
          const name = MEAL_LABELS[meal];
          const list = day.filter((i) => i.meal === meal);
          const open = list.length > 0 && !folded.has(meal);
          return (
            <li key={meal} className="edge overflow-hidden rounded-2xl bg-card">
              <div className="flex items-center gap-2 px-4 py-1.5 lg:px-5">
                <h2 className="min-w-0 flex-1">
                  {list.length > 0 ? (
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => fold(meal)}
                      className="flex min-h-11 w-full items-center gap-2 text-left transition-opacity hover:opacity-70"
                    >
                      <span className="text-[1.0625rem] font-semibold">{name}</span>
                      <Glyph
                        name="chevronDown"
                        className={`size-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
                      />
                      <span className="ml-auto text-sm font-medium tabular-nums">
                        {hide
                          ? t(list.length === 1 ? '{n} item' : '{n} items', { n: list.length })
                          : `${fmtInt(sumNutrients(list).kcal)} ${t('kcal')}`}
                      </span>
                    </button>
                  ) : (
                    <span className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
                      <span className="text-[1.0625rem] font-semibold">{name}</span>
                      <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                        {EMPTY[meal]}
                      </span>
                    </span>
                  )}
                </h2>
                <SnapButton
                  meal={meal}
                  date={date}
                  label={t('Add to {v1}', { v1: name.toLowerCase() })}
                  className="press flex size-11 shrink-0 items-center justify-center text-emerald-strong dark:text-emerald"
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-mint">
                    <Glyph name="plus" className="size-4.5" strokeWidth={2.4} />
                  </span>
                </SnapButton>
              </div>
              {open && (
                <ul className="animate-fade divide-y divide-[#1f4d39]/10 rounded-2xl bg-mint px-4 lg:px-5 dark:divide-white/10">
                  {list.map((i) => (
                    <MealRow key={i.id} item={i} hide={hide} onEdit={() => onEdit(i)} />
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
