import { useState } from 'react';
import { updateProfileDetails } from '../data/actions';
import { update } from '../data/store';
import type { Profile } from '../data/types';
import { fmt1, fmtInt } from '../lib/format';
import { Glyph } from './Icons';
import {
  litres,
  WATER_ACTIVITY,
  WATER_CUP_ML,
  waterGoalMl,
  waterRangeMl,
  type WaterActivity,
} from '../logic/water';
import { Card, groupTitleClass, rowsClass, Sheet, textLinkClass } from './ui';
import { gap, t } from '../lib/i18n';

/** Daily drinking guide from body weight and activity (see logic/water.ts). */
export function WaterCard({ profile, weightKg }: { profile: Profile; weightKg: number | null }) {
  const [adjusting, setAdjusting] = useState(false);
  const activity = profile.waterActivity ?? 'normal';

  if (profile.screening.kidneyDisease) {
    return (
      <Card>
        <h2 className="text-[1.0625rem] font-semibold">{t('Daily water goal')}</h2>
        <p className="mt-1 max-w-[60ch] text-slate-600 dark:text-slate-300">
          {t(
            "You have a kidney condition, so please follow your doctor's advice on how much to drink.",
          )}
        </p>
      </Card>
    );
  }
  if (weightKg === null) return null;

  const [min, max] = waterGoalMl(profile, weightKg) ?? waterRangeMl(weightKg, activity);
  const own = profile.waterMl !== undefined;
  const mugs = [...new Set([min, max].map((ml) => Math.round(ml / WATER_CUP_ML)))].join('–');
  return (
    <Card>
      <div className="-mt-2 flex items-center justify-between gap-3">
        <h2 className="text-[1.0625rem] font-semibold">{t('Daily water goal')}</h2>
        <button type="button" onClick={() => setAdjusting(true)} className={textLinkClass}>
          {t('Adjust')}
        </button>
      </div>
      <p className="tabular-nums">
        <span className="num text-[1.625rem] leading-tight font-bold">{litres([min, max])}</span>{' '}
        {t('L a day')}
      </p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        {t('About {n} mugs of 250 ml.', { n: mugs })}
        {gap()}
        {own ? t('Set by you.') : t('A guide for your weight and activity.')}
      </p>

      {adjusting && (
        <WaterSheet profile={profile} weightKg={weightKg} onClose={() => setAdjusting(false)} />
      )}
    </Card>
  );
}

export function WaterSheet({
  profile,
  weightKg,
  onClose,
}: {
  profile: Profile;
  weightKg: number;
  onClose: () => void;
}) {
  const own = profile.waterMl;
  const [choice, setChoice] = useState<WaterActivity | 'own'>(
    own !== undefined ? 'own' : (profile.waterActivity ?? 'normal'),
  );
  const save = () => {
    // An amount typed in earlier stays until a guide is chosen instead.
    if (choice !== 'own')
      update((x) => {
        if (!x.profile) return x;
        const p: Profile = { ...x.profile, waterActivity: choice };
        delete p.waterMl;
        return updateProfileDetails(x, p);
      });
    onClose();
  };
  const options: { id: WaterActivity | 'own'; label: string; ml: string }[] = [
    ...(own !== undefined
      ? [{ id: 'own' as const, label: t('Your own amount'), ml: fmtInt(own) }]
      : []),
    ...(Object.keys(WATER_ACTIVITY) as WaterActivity[]).map((a) => ({
      id: a,
      label: WATER_ACTIVITY[a].label,
      ml: waterRangeMl(weightKg, a).map(fmtInt).join('–'),
    })),
  ];
  return (
    <Sheet title={t('Water guide settings')} onClose={onClose} action={t('Save')} onAction={save}>
      <fieldset>
        <legend className={groupTitleClass}>{t('Activity and environment')}</legend>
        <div className={rowsClass}>
          {options.map(({ id, label, ml }) => {
            return (
              <label
                key={id}
                className="relative flex min-h-15 cursor-pointer items-center justify-between gap-3 py-2 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-emerald"
              >
                <input
                  type="radio"
                  name="water-activity"
                  className="peer sr-only"
                  checked={choice === id}
                  onChange={() => setChoice(id)}
                />
                <span>
                  <span className="block text-[1.0625rem] leading-snug">{label}</span>
                  <span className="block text-sm text-slate-500 tabular-nums dark:text-slate-400">
                    {ml} {t('ml')}
                  </span>
                </span>
                <span className="invisible shrink-0 text-emerald-strong peer-checked:visible dark:text-emerald">
                  <Glyph name="tick" className="size-5" />
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="mt-2 px-4 text-xs text-slate-500 dark:text-slate-400">
        {!profile.hideNumbers && (
          <>
            {t('Weight used: {kg} kg.', { kg: fmt1(weightKg) })}
            {gap()}
          </>
        )}
        {t('Sip little and often. No need to count every cup; drink before you feel thirsty.')}
      </p>
    </Sheet>
  );
}
