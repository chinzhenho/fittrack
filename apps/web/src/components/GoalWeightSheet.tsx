import { EngineInputError } from '@fittrack/engine';
import { useState } from 'react';
import { updateProfileDetails } from '../data/actions';
import { update, useAppState } from '../data/store';
import type { Profile } from '../data/types';
import { fmt1 } from '../lib/format';
import { t } from '../lib/i18n';
import { rejectMessage } from '../lib/messages';
import { useToday } from '../lib/useToday';
import { latestWeight, planFor, targetOn } from '../logic/targets';
import { useToast } from './Toast';
import { Notice, rowsClass, Sheet, Stepper } from './ui';

const without = (profile: Profile): Profile => {
  const rest = { ...profile };
  delete rest.targetWeightKg;
  return rest;
};

/** Sets, changes or removes the target weight. It changes no calorie target. */
export function GoalWeightSheet({ onClose }: { onClose: () => void }) {
  const s = useAppState();
  const today = useToday();
  const toast = useToast();
  const profile = s.profile;
  const saved = profile?.targetWeightKg;
  // With numbers hidden neither the goal nor the present weight may show here.
  const hide = profile?.hideNumbers ?? false;
  const [text, setText] = useState(saved !== undefined && !hide ? String(saved) : '');
  if (!profile) return null;
  const weight = latestWeight(s.weights)?.weightKg ?? targetOn(s.targets, today)?.weightKg ?? 0;
  const kg = Math.round(Number(text) * 10) / 10;
  const filled = text.trim() !== '';

  // The right side of the present weight, and not too low.
  let error: string | null = null;
  let refused: ReturnType<typeof rejectMessage> | null = null;
  if (filled && kg !== saved) {
    try {
      const plan = planFor({ ...profile, targetWeightKg: kg }, weight, today);
      // Other refusals are about the plan itself, not about this number.
      if (!plan.ok && plan.reason === 'target_weight_underweight')
        refused = rejectMessage(plan.reason);
    } catch (e) {
      if (!(e instanceof EngineInputError)) throw e;
      error =
        profile.goal === 'fat_loss'
          ? t('Must be below your current weight')
          : t('Must be above your current weight');
    }
  }

  const put = (next: Profile, done: string) => {
    update((x) => updateProfileDetails(x, next));
    toast({ text: done });
    onClose();
  };

  return (
    <Sheet
      title={t('Target weight')}
      onClose={onClose}
      action={t('Save')}
      actionLabel={t('Save target weight')}
      actionDisabled={!filled || error !== null || refused !== null}
      onAction={() => put({ ...profile, targetWeightKg: kg }, t('Saved'))}
    >
      <div className="space-y-4">
        <div className={rowsClass}>
          <Stepper
            label={t('Target weight')}
            unit="kg"
            step={0.5}
            fallback={(!hide && weight) || 60}
            placeholder={t('Not set')}
            value={text}
            onChange={setText}
            error={error}
          />
        </div>
        {refused && (
          <Notice tone="warn" title={refused.title}>
            {refused.body}
          </Notice>
        )}
        <p className="px-4 text-sm text-slate-600 dark:text-slate-300">
          {weight > 0 && !hide && `${t('Your weight now: {kg} kg.', { kg: fmt1(weight) })} `}
          {t("Only used to show your progress; it doesn't change your daily calories.")}
        </p>
        {saved !== undefined && (
          <button
            type="button"
            onClick={() => put(without(profile), t('Target weight removed'))}
            className="min-h-11 w-full text-[1.0625rem] text-[#c4001a] dark:text-[#ff7b74]"
          >
            {t('Remove target weight')}
          </button>
        )}
      </div>
    </Sheet>
  );
}
