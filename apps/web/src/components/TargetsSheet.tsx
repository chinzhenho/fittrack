import { KCAL_PER_G } from '@fittrack/engine';
import { useState } from 'react';
import { addTarget, updateProfileDetails } from '../data/actions';
import { newId, update } from '../data/store';
import type { Profile, TargetVersion } from '../data/types';
import { fmtInt } from '../lib/format';
import { gap, t } from '../lib/i18n';
import { macroKcal } from '../logic/nutrition';
import { waterRangeMl } from '../logic/water';
import { useToast } from './Toast';
import { InputRow, Notice, rowsClass, Sheet, textLinkClass } from './ui';

const MOST_KCAL = 8000;
const MOST_GRAMS = 1000;
const WATER_ML = [500, 8000] as const;

/**
 * The daily targets typed in by hand. Nothing is changed behind the person's back: numbers that
 * do not fit together are pointed out, and only the safety floor for calories cannot be passed.
 */
export function TargetsSheet({
  profile,
  target,
  weight,
  today,
  onClose,
}: {
  profile: Profile;
  target: TargetVersion;
  weight: number;
  today: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const kidney = profile.screening.kidneyDisease;
  const [kcal, setKcal] = useState(String(target.caloriesKcal));
  const [protein, setProtein] = useState(String(target.proteinG));
  const [carbs, setCarbs] = useState(String(target.carbsG));
  const [fat, setFat] = useState(String(target.fatG));
  const [water, setWater] = useState(profile.waterMl !== undefined ? String(profile.waterMl) : '');

  const num = (v: string) => (v.trim() === '' ? NaN : Math.round(Number(v)));
  const next = {
    caloriesKcal: num(kcal),
    proteinG: num(protein),
    carbsG: num(carbs),
    fatG: num(fat),
  };
  // The app's own target can lie under the floor (small bodies at maintenance): never refuse that.
  const floor = Math.min(Math.ceil(target.calorieFloorKcal), target.caloriesKcal);
  const kcalOk = next.caloriesKcal >= floor && next.caloriesKcal <= MOST_KCAL;
  const gramsOk = (g: number) => g > 0 && g <= MOST_GRAMS;
  const macrosOk = [next.proteinG, next.carbsG, next.fatG].every(gramsOk);
  const waterMl = num(water);
  const waterOk = water.trim() === '' || (waterMl >= WATER_ML[0] && waterMl <= WATER_ML[1]);
  const gramsError = (g: number) =>
    gramsOk(g) ? null : t('Enter 1 to {max} g.', { max: fmtInt(MOST_GRAMS) });

  // Rounded grams are always a few kcal off; only a real difference is worth a word.
  const sum = macrosOk ? macroKcal(next) : 0;
  const off = Math.round(sum - next.caloriesKcal);
  const apart = kcalOk && macrosOk && Math.abs(off) > Math.max(50, next.caloriesKcal * 0.05);
  const fitting = Math.round(
    (next.caloriesKcal - next.proteinG * KCAL_PER_G.protein - next.fatG * KCAL_PER_G.fat) /
      KCAL_PER_G.carbs,
  );

  const save = () => {
    if (!kcalOk || !macrosOk || !waterOk) return;
    const changed = (Object.keys(next) as (keyof typeof next)[]).some((k) => next[k] !== target[k]);
    update((x) => {
      let out = x;
      if (changed)
        out = addTarget(out, {
          ...target,
          ...next,
          id: newId(),
          effectiveFrom: today,
          createdAt: new Date().toISOString(),
          reason: 'profile_change',
          manual: true,
          weightKg: weight || target.weightKg,
          clamps: [],
        });
      if (out.profile && !kidney) {
        const p: Profile = { ...out.profile };
        delete p.waterMl;
        if (water.trim() !== '') p.waterMl = waterMl;
        out = updateProfileDetails(out, p);
      }
      return out;
    });
    toast({ text: t('Targets saved') });
    onClose();
  };

  return (
    <Sheet
      title={t('Adjust targets')}
      onClose={onClose}
      action={t('Save')}
      actionLabel={t('Save changes')}
      actionDisabled={!kcalOk || !macrosOk || !waterOk}
      onAction={save}
    >
      <div className="space-y-4">
        <div className={rowsClass}>
          <InputRow
            label={t('Daily calories')}
            unit={t('kcal')}
            type="number"
            inputMode="numeric"
            value={kcal}
            onChange={(e) => setKcal(e.target.value)}
            className="no-spin"
            error={
              kcalOk
                ? null
                : t('Enter {min} to {max} kcal. {min} is your safety floor.', {
                    min: fmtInt(floor),
                    max: fmtInt(MOST_KCAL),
                  })
            }
          />
          <InputRow
            label={t('Protein')}
            unit="g"
            type="number"
            inputMode="numeric"
            value={protein}
            onChange={(e) => setProtein(e.target.value)}
            className="no-spin"
            error={gramsError(next.proteinG)}
          />
          <InputRow
            label={t('Carbs')}
            unit="g"
            type="number"
            inputMode="numeric"
            value={carbs}
            onChange={(e) => setCarbs(e.target.value)}
            className="no-spin"
            error={gramsError(next.carbsG)}
          />
          <InputRow
            label={t('Fat')}
            unit="g"
            type="number"
            inputMode="numeric"
            value={fat}
            onChange={(e) => setFat(e.target.value)}
            className="no-spin"
            error={gramsError(next.fatG)}
          />
          {!kidney && (
            <InputRow
              label={t('Water')}
              unit={t('ml')}
              type="number"
              inputMode="numeric"
              value={water}
              placeholder={
                weight > 0
                  ? waterRangeMl(weight, profile.waterActivity ?? 'normal')
                      .map((ml) => Math.round(ml / 50) * 50)
                      .join('–')
                  : t('Not set')
              }
              onChange={(e) => setWater(e.target.value)}
              className="no-spin"
              error={
                waterOk
                  ? null
                  : t('Enter {min} to {max} ml.', {
                      min: fmtInt(WATER_ML[0]),
                      max: fmtInt(WATER_ML[1]),
                    })
              }
            />
          )}
        </div>
        {apart && (
          <Notice tone="warn">
            <p>
              {t(
                off > 0
                  ? 'Protein, carbs and fat add up to {sum} kcal, {n} kcal more than your calories.'
                  : 'Protein, carbs and fat add up to {sum} kcal, {n} kcal less than your calories.',
                { sum: fmtInt(sum), n: fmtInt(Math.abs(off)) },
              )}
            </p>
            {gramsOk(fitting) && (
              <button
                type="button"
                className={`${textLinkClass} -mb-2`}
                onClick={() => setCarbs(String(fitting))}
              >
                {t('Set carbs to {n} g so they match', { n: fmtInt(fitting) })}
              </button>
            )}
          </Notice>
        )}
        {kidney && (
          <Notice tone="warn">
            {t('You have a kidney condition: check the protein amount with your doctor.')}
          </Notice>
        )}
        <p className="px-4 text-xs text-slate-500 dark:text-slate-400">
          {t('The new targets start today; earlier days keep theirs.')}
          {gap()}
          {!kidney && t('Leave water empty to use the guide for your weight.')}
        </p>
      </div>
    </Sheet>
  );
}
