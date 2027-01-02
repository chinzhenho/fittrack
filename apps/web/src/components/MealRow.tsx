import { foodName, mealName } from '../lib/foodNames';
import { useState } from 'react';
import { editMeal, removeMeal, restoreMeal } from '../data/actions';
import { update } from '../data/store';
import type { MealItem, MealType } from '../data/types';
import { fmtInt } from '../lib/format';
import { t } from '../lib/i18n';
import { MEAL_LABELS, MEAL_TYPES } from '../logic/nutrition';
import { useToast } from './Toast';
import { Button, inputClass, rowsClass, Segmented, Sheet, Stepper } from './ui';

/** One logged food in a list. Tap to edit it. */
export function MealRow({
  item: i,
  hide,
  onEdit,
}: {
  item: MealItem;
  hide: boolean;
  onEdit: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onEdit}
        aria-label={t('Edit {name}', { name: foodName(i) })}
        className="flex w-full items-center gap-3 py-2.5 text-left transition-opacity hover:opacity-70 active:opacity-40"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base leading-snug font-medium">{foodName(i)}</span>
          <span className="block text-xs text-[#4b6356] tabular-nums dark:text-slate-300">
            {i.label && `${mealName(i.label)} · `}
            {fmtInt(i.grams)} g
          </span>
        </span>
        {!hide && (
          <span className="shrink-0 text-[0.9375rem] tabular-nums">
            {fmtInt(i.nutrients.kcal)} {t('kcal')}
          </span>
        )}
      </button>
    </li>
  );
}

/** Pop-up to change the amount or meal of a logged food, or delete it (with undo). */
export function EditMeal({
  item: i,
  hide,
  onClose,
}: {
  item: MealItem;
  hide: boolean;
  /** `deleted` lets the page close the list too, so the undo message is in view. */
  onClose: (deleted?: boolean) => void;
}) {
  const toast = useToast();
  const [grams, setGrams] = useState(String(i.grams));
  const [meal, setMeal] = useState<MealType>(i.meal);
  const [label, setLabel] = useState(mealName(i.label ?? ''));
  const g = Number(grams);
  const ok = g > 0 && g <= 5000;

  const remove = () => {
    update((x) => removeMeal(x, i.id));
    onClose(true);
    toast({
      text: t('Deleted {name}', { name: foodName(i) }),
      actionLabel: t('Undo'),
      onAction: () => update((x) => restoreMeal(x, i)),
    });
  };

  return (
    <Sheet
      title={t('Edit')}
      onClose={() => onClose()}
      action={t('Save')}
      actionDisabled={!ok}
      onAction={() => {
        update((x) => editMeal(x, i.id, { grams: g, meal, label }));
        onClose();
        toast({ text: t('Updated') });
      }}
    >
      <div className="space-y-5">
        <p className="px-1 text-xl leading-tight font-semibold">{foodName(i)}</p>
        <div className={rowsClass}>
          <Stepper
            label={t('Amount')}
            hint={
              !hide && ok
                ? t('About {v1} kcal', { v1: fmtInt((i.nutrients.kcal * g) / i.grams) })
                : undefined
            }
            unit="g"
            step={10}
            fallback={i.grams}
            value={grams}
            onChange={setGrams}
            error={ok ? null : t('Must be 1 to 5000 g')}
          />
        </div>
        <Segmented
          label={t('Meal')}
          value={meal}
          options={MEAL_TYPES.map((m) => ({ value: m, label: MEAL_LABELS[m] }))}
          onChange={setMeal}
        />
        {meal === 'snack' && (
          <div>
            <label htmlFor={`name-${i.id}`} className="text-sm">
              {t('Name')} {t('(optional)')}
            </label>
            <input
              id={`name-${i.id}`}
              maxLength={20}
              value={label}
              placeholder={t('e.g. tea time')}
              onChange={(e) => setLabel(e.target.value)}
              className={inputClass}
            />
          </div>
        )}
        <Button variant="danger" className="w-full" onClick={remove}>
          {t('Delete')}
        </Button>
      </div>
    </Sheet>
  );
}
