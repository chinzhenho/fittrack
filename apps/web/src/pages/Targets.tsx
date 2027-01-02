import { ACTIVITY_FACTORS, ageOn, KCAL_PER_G, SEX_CONSTANT } from '@fittrack/engine';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Count } from '../components/Count';
import { Glyph } from '../components/Icons';
import { TargetCompare } from '../components/TargetCompare';
import { TargetsSheet } from '../components/TargetsSheet';
import { useToast } from '../components/Toast';
import { WaterCard } from '../components/WaterCard';
import {
  Bar,
  Button,
  Card,
  CardTitle,
  Notice,
  PageTitle,
  rowsClass,
  Sheet,
  textLinkClass,
} from '../components/ui';
import { addTarget } from '../data/actions';
import { newId, update, useAppState } from '../data/store';
import type { Profile, TargetVersion } from '../data/types';
import { longDate } from '../lib/dates';
import { fmt1, fmtInt } from '../lib/format';
import { gap, t, tr } from '../lib/i18n';
import {
  ACTIVITY_LABELS,
  clampMessage,
  GOAL_LABELS,
  rejectMessage,
  SEX_LABELS,
} from '../lib/messages';
import { energySplit } from '../logic/nutrition';
import { planForSaved, targetAdvice, targetFromPlan } from '../logic/targets';

const REASON_LABELS: Record<TargetVersion['reason'], string> = tr({
  initial: 'Initial',
  profile_change: 'Profile update',
  adaptive: 'Adjusted',
});

interface Nutrient {
  name: string;
  grams: number;
  kcalPerG: number;
  /** % of the energy. */
  share: number;
  color: string;
  why: string;
}

/** What to aim for each day, how to change it, and only then how it was worked out. */
export function TargetsPage({
  back,
  profile,
  target,
  targets,
  weight,
  today,
}: {
  back: ReactNode;
  profile: Profile;
  target: TargetVersion | null;
  targets: TargetVersion[];
  weight: number;
  today: string;
}) {
  const toast = useToast();
  const [recalc, setRecalc] = useState(false);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState<'how' | 'history' | null>(null);
  const [details, setDetails] = useState(false);
  const advice = targetAdvice(useAppState(), today);
  if (!target) {
    return (
      <div className="space-y-6">
        <PageTitle back={back}>{t('Daily nutrition targets')}</PageTitle>
        <Notice>{t('No daily target yet. Please finish setting up your profile first.')}</Notice>
      </div>
    );
  }

  let fresh: ReturnType<typeof planForSaved> | null = null;
  try {
    if (weight > 0) fresh = planForSaved(profile, weight, today);
  } catch {
    fresh = null;
  }
  const split = energySplit(target) ?? { protein: 0, carbs: 0, fat: 0 };
  const nutrients: Nutrient[] = [
    {
      name: t('Protein'),
      grams: target.proteinG,
      kcalPerG: KCAL_PER_G.protein,
      share: split.protein,
      color: 'bg-protein',
      why: t('Helps to keep muscle and to recover.'),
    },
    {
      name: t('Carbs'),
      grams: target.carbsG,
      kcalPerG: KCAL_PER_G.carbs,
      share: split.carbs,
      color: 'bg-carbs',
      why: t('The main source of energy.'),
    },
    {
      name: t('Fat'),
      grams: target.fatG,
      kcalPerG: KCAL_PER_G.fat,
      share: split.fat,
      color: 'bg-fat',
      why: t('Needed for hormones and to take in vitamins.'),
    },
  ];
  const same =
    fresh?.ok &&
    fresh.plan.caloriesKcal === target.caloriesKcal &&
    fresh.plan.macros.proteinG === target.proteinG &&
    fresh.plan.macros.carbsG === target.carbsG &&
    fresh.plan.macros.fatG === target.fatG;
  const rowClass =
    'flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left text-[1.0625rem] transition-opacity hover:opacity-70 active:opacity-40';
  const toggle = (id: 'how' | 'history', label: string) => (
    <button
      type="button"
      aria-expanded={open === id}
      onClick={() => setOpen((v) => (v === id ? null : id))}
      className={rowClass}
    >
      {label}
      <Glyph
        name="chevronRight"
        className={`size-4 shrink-0 text-slate-400 transition-transform ${open === id ? 'rotate-90' : ''}`}
      />
    </button>
  );

  return (
    <div className="space-y-4">
      <PageTitle back={back}>{t('Daily nutrition targets')}</PageTitle>

      {profile.hideNumbers && (
        <Notice>
          {t(
            "You've chosen to hide numbers. This page still shows them because it is about your targets; go back if you'd rather not see them.",
          )}
        </Notice>
      )}

      <Card>
        <h2 className="text-[1.0625rem] font-semibold">{t('Daily calorie target')}</h2>
        <p className="mt-2 flex items-baseline gap-1.5">
          <Count
            value={target.caloriesKcal}
            className="num text-[3.25rem] leading-none font-bold text-emerald-strong dark:text-emerald"
          />
          <span className="text-[1.0625rem] text-slate-500 dark:text-slate-400">{t('kcal')}</span>
        </p>
        {target.manual && (
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {t('Set by you on {date}.', { date: longDate(target.effectiveFrom) })}
          </p>
        )}
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 dark:border-white/10">
          {[
            [t('Goal'), GOAL_LABELS[profile.goal]],
            [t('Activity'), ACTIVITY_LABELS[profile.activityLevel].name],
          ].map(([name, value]) => (
            <div key={name}>
              <dt className="text-xs text-slate-500 dark:text-slate-400">{name}</dt>
              <dd className="text-sm font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <h2 className="text-[1.0625rem] font-semibold">{t('Daily nutrients')}</h2>
        <dl className="mt-3 space-y-4">
          {nutrients.map((n) => (
            <div key={n.name}>
              <div className="flex items-baseline justify-between gap-3">
                <dt>{n.name}</dt>
                <dd className="tabular-nums">
                  <span className="num text-[1.1875rem] font-bold">{fmtInt(n.grams)}</span> g
                  <span className="ml-2 inline-block w-10 text-right text-sm text-slate-500 dark:text-slate-400">
                    {n.share}%
                  </span>
                </dd>
              </div>
              <Bar value={n.share} max={100} color={n.color} />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{n.why}</p>
            </div>
          ))}
        </dl>
      </Card>
      <WaterCard profile={profile} weightKg={weight > 0 ? weight : null} />

      <Button className="w-full" onClick={() => setEditing(true)}>
        {t('Adjust targets')}
      </Button>

      {/* Only when the latest weight, or the person's own logs, give another target. */}
      {(advice?.kind === 'suggest' || (fresh && !same)) && (
        <Card className="space-y-3">
          <CardTitle>
            {target.manual ? t('Recommended target') : t('Recalculate with your latest weight')}
          </CardTitle>
          {advice?.kind === 'suggest' ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t('Your logs already give a better suggestion than the formula.')}
              {gap()}
              <Link
                to="/progress#adjust"
                state={{ from: '/me/targets' }}
                className="font-semibold text-emerald-strong dark:text-emerald"
              >
                {t('See suggestion')}
              </Link>
            </p>
          ) : !fresh ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t('Log a weigh-in first to recalculate.')}
            </p>
          ) : !fresh.ok ? (
            <Notice tone="warn" title={rejectMessage(fresh.reason).title}>
              {rejectMessage(fresh.reason).body}
            </Notice>
          ) : same ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t('✓ Your latest weight of {kg} kg gives the same target. No update needed.', {
                kg: fmt1(weight),
              })}
            </p>
          ) : recalc ? (
            <TargetCompare
              before={target}
              after={{ caloriesKcal: fresh.plan.caloriesKcal, ...fresh.plan.macros }}
              onKeep={() => {
                setRecalc(false);
                toast({ text: t('Kept your current plan. Nothing changed.') });
              }}
              onConfirm={() => {
                const plan = fresh.plan;
                update((x) =>
                  addTarget(
                    x,
                    targetFromPlan(
                      plan,
                      {
                        id: newId(),
                        effectiveFrom: today,
                        createdAt: new Date().toISOString(),
                        reason: 'profile_change',
                      },
                      weight,
                    ),
                  ),
                );
                setRecalc(false);
                toast({
                  text: t('Updated. Your new daily target is {v1} kcal', {
                    v1: fmtInt(plan.caloriesKcal),
                  }),
                });
              }}
            />
          ) : (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {target.manual &&
                  `${t('You set these numbers yourself. This shows what the app would recommend now.')} `}
                {t(
                  'Your target was set at {then} kg and your latest weight is {now} kg. Preview the old and new targets before deciding.',
                  { then: fmt1(target.weightKg), now: fmt1(weight) },
                )}
              </p>
              <Button variant="secondary" className="w-full" onClick={() => setRecalc(true)}>
                {t('Preview recalculated target')}
              </Button>
            </>
          )}
        </Card>
      )}

      <div className={rowsClass}>
        <div>
          {toggle('how', t('How this is calculated'))}
          {open === 'how' && (
            <div className="animate-fade pb-2">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {target.manual
                  ? t(
                      'You typed in these numbers. The details show what the app works out for you.',
                    )
                  : t(
                      'Your targets are estimated from your body details, activity level and goal.',
                    )}
              </p>
              <button type="button" className={textLinkClass} onClick={() => setDetails(true)}>
                {t('View calculation details')}
              </button>
            </div>
          )}
        </div>
        <div>
          {toggle('history', t('Target history'))}
          {open === 'history' && (
            <div className="animate-fade pb-2">
              <ul className="divide-y divide-slate-200 text-sm dark:divide-white/10">
                {[...targets]
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .map((tv) => (
                    <li key={tv.id} className="flex items-center justify-between gap-3 py-2">
                      <span>
                        <span className="block font-medium">{longDate(tv.effectiveFrom)}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {tv.manual ? t('Set by you') : REASON_LABELS[tv.reason]} {t('· weight')}{' '}
                          {fmt1(tv.weightKg)} {t('kg')}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block font-semibold">
                          {fmtInt(tv.caloriesKcal)} {t('kcal')}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {t('protein')} {tv.proteinG} g
                        </span>
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {editing && (
        <TargetsSheet
          profile={profile}
          target={target}
          weight={weight}
          today={today}
          onClose={() => setEditing(false)}
        />
      )}
      {details && (
        <Sheet title={t('Calculation details')} onClose={() => setDetails(false)}>
          <Steps profile={profile} target={target} nutrients={nutrients} />
        </Sheet>
      )}
    </div>
  );
}

/** The formulas behind the target, one after the other. */
function Steps({
  profile,
  target,
  nutrients,
}: {
  profile: Profile;
  target: TargetVersion;
  nutrients: Nutrient[];
}) {
  const age = ageOn(profile.birthDate, target.effectiveFrom);
  const bmrCalc =
    10 * target.weightKg + 6.25 * profile.heightCm - 5 * age + SEX_CONSTANT[profile.formulaSex];
  // Show the worked formula only if today's profile still reproduces the stored value.
  const formulaMatches = Math.abs(bmrCalc - target.bmrKcal) < 1;
  const factor = ACTIVITY_FACTORS[profile.activityLevel];
  const adjust = target.caloriesKcal - target.tdeeKcal;
  return (
    <div className="space-y-5 px-1 text-sm leading-relaxed">
      <div>
        <p className="text-[1.0625rem] font-semibold">
          {t('Basal metabolic rate (BMR):')} {fmtInt(target.bmrKcal)} {t('kcal')}
        </p>
        <p className="text-slate-600 dark:text-slate-300">
          {t('What your body burns in a day at complete rest, using the Mifflin–St Jeor equation:')}
        </p>
        <p className="mt-1 rounded-[14px] bg-slate-50 px-3 py-2 text-sm tabular-nums dark:bg-slate-700">
          {t('10 × weight + 6.25 × height − 5 × age')}{' '}
          {profile.formulaSex === 'male'
            ? '+ 5'
            : profile.formulaSex === 'female'
              ? '− 161'
              : '− 78'}
          {formulaMatches && (
            <>
              <br />= 10 × {fmt1(target.weightKg)} + 6.25 × {profile.heightCm} − 5 × {age}{' '}
              {SEX_CONSTANT[profile.formulaSex] >= 0 ? '+' : '−'}{' '}
              {Math.abs(SEX_CONSTANT[profile.formulaSex])} ≈ {fmtInt(target.bmrKcal)}
            </>
          )}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t('Formula:')} {SEX_LABELS[profile.formulaSex]}
          {profile.formulaSex === 'neutral' && t(' (average of the male and female constants)')}
        </p>
      </div>
      <div>
        <p className="text-[1.0625rem] font-semibold">
          {t('Total daily energy expenditure (TDEE):')} {fmtInt(target.tdeeKcal)} {t('kcal')}
        </p>
        <p className="text-slate-600 dark:text-slate-300">
          {target.reason === 'adaptive'
            ? t(
                'Adjusted from your real intake and weight trend, so it fits you better than the formula alone.',
              )
            : t('BMR × activity factor {factor} ({name}).', {
                factor,
                name: ACTIVITY_LABELS[profile.activityLevel].name,
              })}
        </p>
      </div>
      <div>
        <p className="text-[1.0625rem] font-semibold">
          {t('Goal adjustment:')}{' '}
          {adjust === 0
            ? t('None')
            : t('{v1}{v2} kcal', { v1: adjust > 0 ? '+' : '−', v2: fmtInt(Math.abs(adjust)) })}
        </p>
        <p className="text-slate-600 dark:text-slate-300">
          {target.manual ? (
            t('You set your calories yourself.')
          ) : (
            <>
              {GOAL_LABELS[profile.goal]}
              {profile.goal !== 'maintain' &&
                t(', about {ratePctPerWeek}% of body weight a week', {
                  ratePctPerWeek: profile.ratePctPerWeek,
                })}
              .{' '}
              {profile.goal === 'fat_loss'
                ? t('The deficit is at most 25% of TDEE.')
                : profile.goal === 'maintain'
                  ? ''
                  : t('The surplus is at most 500 kcal a day.')}
            </>
          )}
        </p>
      </div>
      <div>
        <p className="text-[1.0625rem] font-semibold">
          {t('Safety floor:')} {fmtInt(target.calorieFloorKcal)} {t('kcal')}
        </p>
        <p className="text-slate-600 dark:text-slate-300">
          {t(
            'Your daily target never goes below your BMR, or below 1,200 (female) / 1,500 (male, neutral) kcal.',
          )}
        </p>
      </div>
      <div>
        <p className="text-[1.0625rem] font-semibold">{t('Nutrients')}</p>
        <ul className="text-slate-600 tabular-nums dark:text-slate-300">
          {nutrients.map((n) => (
            <li key={n.name}>
              {n.name}: {fmtInt(n.grams)} g × {n.kcalPerG} = {fmtInt(n.grams * n.kcalPerG)}{' '}
              {t('kcal')} ({n.share}%)
            </li>
          ))}
        </ul>
      </div>
      {target.clamps.length > 0 && (
        <div>
          <p className="font-semibold">{t('Adjustments made in this calculation')}</p>
          <ul className="list-disc space-y-1 pl-5">
            {target.clamps.map((c) => (
              <li key={c}>
                {clampMessage(c as Parameters<typeof clampMessage>[0], target.calorieFloorKcal)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {t(
          'The formula is only a starting point; everyone burns a little differently. Once you have enough logs, Progress → Target suggestion fine-tunes it from your real data.',
        )}
        <Link
          to="/how-we-calculate"
          className="ml-1 font-semibold text-emerald-strong dark:text-emerald"
        >
          {t('Full method ›')}
        </Link>
      </p>
    </div>
  );
}
