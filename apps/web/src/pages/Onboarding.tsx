import { MonthCalendar } from '../components/MonthCalendar';
import {
  ageOn,
  EngineInputError,
  INPUT_LIMITS,
  RATE_PCT_PER_WEEK,
  type ActivityLevel,
  type FormulaSex,
  type Goal,
} from '@fittrack/engine';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { AgreeText } from '../components/AgreeText';
import {
  Choices,
  BackArrow,
  backButtonClass,
  Button,
  Check,
  Notice,
  rowsClass,
  cardClass,
} from '../components/ui';
import { longDate } from '../lib/dates';
import { Glyph } from '../components/Icons';
import { completeOnboarding } from '../data/actions';
import { givenName, useAuth } from '../data/auth';
import { newId, update } from '../data/store';
import type { Profile } from '../data/types';
import { useToday } from '../lib/useToday';
import {
  ACTIVITY_LABELS,
  fieldMessage,
  GOAL_LABELS,
  rejectMessage,
  SEX_LABELS,
} from '../lib/messages';
import { planFor, targetFromPlan } from '../logic/targets';
import { PlanSummary } from './PlanSummary';
import { useSlide } from '../lib/motion';
import { getLang, t } from '../lib/i18n';
import { useFinish } from '../lib/nav';

const RATE_OPTIONS: Record<Goal, number[]> = {
  fat_loss: [0.25, 0.5, 0.75, 1],
  maintain: [0],
  muscle_gain: [0.1, 0.25, 0.5],
  weight_gain: [0.25, 0.5],
};

interface Draft {
  adult: boolean;
  healthConsent: boolean;
  goal: Goal;
  formulaSex: FormulaSex;
  birthDate: string;
  heightCm: string;
  weightKg: string;
  activityLevel: ActivityLevel;
  pregnantOrLactating: boolean;
  eatingDisorderHistory: boolean;
  kidneyDisease: boolean;
  ratePctPerWeek: number;
  targetWeightKg: string;
}

const initial: Draft = {
  adult: false,
  healthConsent: false,
  goal: 'maintain',
  formulaSex: 'female',
  birthDate: '',
  heightCm: '',
  weightKg: '',
  activityLevel: 'sedentary',
  pregnantOrLactating: false,
  eatingDisorderHistory: false,
  kidneyDisease: false,
  ratePctPerWeek: 0,
  targetWeightKg: '',
};

export function toProfile(d: Draft, today: string, now: string): Profile {
  return {
    formulaSex: d.formulaSex,
    birthDate: d.birthDate,
    heightCm: Number(d.heightCm),
    activityLevel: d.activityLevel,
    goal: d.goal,
    ratePctPerWeek: d.goal === 'maintain' ? 0 : d.ratePctPerWeek,
    ...(d.targetWeightKg.trim() !== '' &&
      d.goal !== 'maintain' && { targetWeightKg: Number(d.targetWeightKg) }),
    goalStartDate: today,
    dietTags: [],
    screening: {
      pregnantOrLactating: d.pregnantOrLactating,
      eatingDisorderHistory: d.eatingDisorderHistory,
      kidneyDisease: d.kidneyDisease,
    },
    hideNumbers: false,
    consentedAt: now,
    language: getLang(),
  };
}

type StepId =
  | 'start'
  | 'goal'
  | 'sex'
  | 'birth'
  | 'height'
  | 'weight'
  | 'activity'
  | 'target'
  | 'rate'
  | 'health'
  | 'plan';

const ALL_STEPS: StepId[] = [
  'start',
  'goal',
  'sex',
  'birth',
  'height',
  'weight',
  'activity',
  'target',
  'rate',
  'health',
  'plan',
];

/** Steps for a goal: staying the same needs neither a target weight nor a pace. */
const stepsFor = (goal: Goal) =>
  ALL_STEPS.filter((s) => goal !== 'maintain' || (s !== 'rate' && s !== 'target'));

/** Half a number is not a mistake yet. */
const tooSoon = (text: string, digits: number) => text.replace(/\..*/, '').length < digits;

const within = (text: string, { min, max }: { min: number; max: number }) => {
  const n = Number(text);
  return text.trim() !== '' && n >= min && n <= max;
};

/** One number in a large field, with its unit at the end. */
function NumberAnswer({
  label,
  unit,
  hint,
  value,
  error,
  onChange,
}: {
  label: string;
  unit: string;
  hint: string;
  value: string;
  error: string | null;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="flex min-h-15 items-center gap-3 rounded-xl bg-card px-4 ring-1 ring-slate-200 ring-inset focus-within:ring-2 focus-within:ring-emerald-strong dark:ring-white/15 dark:focus-within:ring-emerald">
        <input
          type="number"
          aria-label={label}
          inputMode="decimal"
          step="0.1"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error !== null}
          aria-describedby="answer-note"
          className="no-spin min-w-0 flex-1 bg-transparent text-[1.375rem] font-semibold tabular-nums focus:outline-none"
        />
        <span aria-hidden="true" className="text-[1.0625rem] font-medium">
          {unit}
        </span>
      </label>
      <p
        id="answer-note"
        className={`mt-2 px-1 text-sm ${error ? 'text-[#c4001a] dark:text-[#ff7b74]' : 'text-slate-500 dark:text-slate-400'}`}
      >
        {error ?? hint}
      </p>
    </div>
  );
}

export function Onboarding() {
  const [step, setStep] = useState<StepId>('start');
  const [d, setD] = useState<Draft>(initial);
  // Choice questions show no pre-selected answer until the user has picked one.
  const [answered, setAnswered] = useState<Set<StepId>>(new Set());
  const navigate = useNavigate();
  const leaveTo = useFinish();
  const question = useSlide<HTMLElement>(String(ALL_STEPS.indexOf(step)).padStart(2, '0'));
  const auth = useAuth();
  const signedIn = auth.status === 'signedIn';
  const today = useToday();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const steps = answered.has('goal') ? stepsFor(d.goal) : ALL_STEPS;
  const index = Math.max(0, steps.indexOf(step));
  const goNext = () => {
    const next = steps[index + 1];
    if (next) setStep(next);
    window.scrollTo?.(0, 0);
  };
  const goBack = () => {
    const prev = steps[index - 1];
    if (prev) setStep(prev);
  };
  const pick = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    set(k, v);
    setAnswered((a) => new Set(a).add(step));
  };
  const shown = <T,>(v: T) => (answered.has(step) ? v : undefined);

  const evaluated = useMemo(() => {
    if (!d.birthDate || !d.heightCm || !d.weightKg) return { kind: 'incomplete' as const };
    try {
      const profile = toProfile(d, today, new Date().toISOString());
      return {
        kind: 'result' as const,
        profile,
        result: planFor(profile, Number(d.weightKg), today),
      };
    } catch (e) {
      if (e instanceof EngineInputError) return { kind: 'invalid' as const, field: e.field };
      throw e;
    }
  }, [d, today]);

  const age = d.birthDate ? ageOn(d.birthDate, today) : null;
  const ageOk = age !== null && age >= INPUT_LIMITS.age.min && age <= INPUT_LIMITS.age.max;
  const heightOk = within(d.heightCm, INPUT_LIMITS.heightCm);
  const weightOk = within(d.weightKg, INPUT_LIMITS.weightKg);
  const wrongTarget = evaluated.kind === 'invalid' && evaluated.field === 'targetWeightKg';
  const refusal =
    evaluated.kind === 'result' && !evaluated.result.ok ? evaluated.result.reason : null;

  const canNext = {
    start: d.adult && d.healthConsent,
    goal: answered.has('goal'),
    sex: answered.has('sex'),
    birth: ageOk,
    height: heightOk,
    weight: weightOk,
    activity: answered.has('activity'),
    target: !wrongTarget && refusal !== 'target_weight_underweight',
    rate: true, // the suggested pace is chosen from the start
    health: true,
    plan: evaluated.kind === 'result' && evaluated.result.ok,
  }[step];

  const finish = () => {
    if (evaluated.kind !== 'result' || !evaluated.result.ok) return;
    const now = new Date().toISOString();
    const weightKg = Number(d.weightKg);
    const { profile } = evaluated;
    const nickname = givenName(auth);
    const target = targetFromPlan(
      evaluated.result.plan,
      { id: newId(), effectiveFrom: today, createdAt: now, reason: 'initial' },
      weightKg,
    );
    update((s) =>
      completeOnboarding(
        s,
        { ...profile, consentedAt: now, ...(nickname && { nickname }) },
        { id: newId(), date: today, measuredAt: now, weightKg },
        target,
      ),
    );
    navigate('/today', { replace: true });
  };

  const weight = Number(d.weightKg);
  const anyHealth = d.pregnantOrLactating || d.eatingDisorderHistory || d.kidneyDisease;

  const TITLES: Record<StepId, string> = {
    start: t('Before we start'),
    goal: t('What is your goal?'),
    sex: t('What is your sex?'),
    birth: t('When is your birth date?'),
    height: t('What is your height?'),
    weight: t('What is your current weight?'),
    activity: t('How active are you?'),
    target: t('What is your target weight?'),
    rate: t('How fast do you want to go?'),
    health: t('Do any of these apply?'),
    plan: refusal ? t('Your plan') : t('Your plan is ready!'),
  };
  const HINTS: Partial<Record<StepId, string>> = {
    start: t('A few short questions, about a minute.'),
    sex: t('Only for the calorie estimate'),
    activity: t('Count work and exercise together'),
    target: t("Optional. Only used to show progress; it doesn't change your daily calories"),
    rate: t('A slower pace is easier to keep up and helps keep muscle'),
    health: t('Only used to keep your plan safe'),
  };

  const buttonText =
    step === 'plan'
      ? t('Get started')
      : step === 'health' && !anyHealth
        ? t('None of these')
        : step === 'target' && d.targetWeightKg.trim() === ''
          ? t('Skip')
          : t('Next');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canNext) return;
    if (step === 'plan') finish();
    else goNext();
  };
  // Signing up already asked for these; guests and Google log-ins have not seen them.
  const agreed = signedIn && (auth.user.app_metadata.provider ?? 'email') === 'email';
  // On a phone the keyboard covers the bottom, so under a number the button follows at once.
  const typing = step === 'height' || step === 'weight' || step === 'target';

  const answer = (): ReactNode => {
    switch (step) {
      case 'start':
        return (
          <>
            <div className={rowsClass}>
              <Check checked={d.adult} onChange={(v) => set('adult', v)}>
                {t("I'm 18 or older")}
              </Check>
              <Check checked={d.healthConsent} onChange={(v) => set('healthConsent', v)}>
                {t(
                  'I agree that EatHealthee uses and stores the body and health details I give, to work out my plan',
                )}
              </Check>
            </div>
            {!agreed && (
              <p className="px-1 text-sm text-slate-600 dark:text-slate-300">
                <AgreeText before={t('By continuing you agree to the')} />
              </p>
            )}
          </>
        );
      case 'goal':
        return (
          <Choices
            label={TITLES.goal}
            value={shown(d.goal)}
            options={(['fat_loss', 'maintain', 'weight_gain', 'muscle_gain'] as const).map((g) => ({
              value: g,
              label: GOAL_LABELS[g],
            }))}
            onPick={(g) => {
              pick('goal', g);
              if (g === d.goal) return;
              // What followed from another goal no longer fits.
              setD((x) => ({
                ...x,
                targetWeightKg: '',
                ratePctPerWeek: RATE_PCT_PER_WEEK[g].default,
              }));
            }}
          />
        );
      case 'sex':
        return (
          <Choices
            label={TITLES.sex}
            value={shown(d.formulaSex)}
            options={(['female', 'male', 'neutral'] as const).map((s) => ({
              value: s,
              label: SEX_LABELS[s],
            }))}
            onPick={(v) => pick('formulaSex', v)}
          />
        );
      case 'birth':
        return (
          <>
            <div className={`${cardClass} !p-3`}>
              <MonthCalendar
                value={d.birthDate}
                max={today}
                oldest={Number(today.slice(0, 4)) - INPUT_LIMITS.age.max}
                onPick={(v) => set('birthDate', v)}
              />
            </div>
            <p
              aria-live="polite"
              className={`min-h-5 text-center text-sm ${age === null || ageOk ? 'text-slate-600 dark:text-slate-300' : 'text-[#c4001a] dark:text-[#ff7b74]'}`}
            >
              {age !== null &&
                (ageOk
                  ? `${longDate(d.birthDate)} · ${t('You are {n} years old', { n: age })}`
                  : fieldMessage('birthDate'))}
            </p>
          </>
        );
      case 'height':
        return (
          <NumberAnswer
            key="height"
            label={t('Height (cm)')}
            unit="cm"
            hint={t('e.g. {x}', { x: '165 cm' })}
            value={d.heightCm}
            error={tooSoon(d.heightCm, 3) || heightOk ? null : fieldMessage('heightCm')}
            onChange={(v) => set('heightCm', v)}
          />
        );
      case 'weight':
        return (
          <NumberAnswer
            key="weight"
            label={t('Weight (kg)')}
            unit="kg"
            hint={t('e.g. {x}', { x: '62.0 kg' })}
            value={d.weightKg}
            error={tooSoon(d.weightKg, 2) || weightOk ? null : fieldMessage('weightKg')}
            onChange={(v) => set('weightKg', v)}
          />
        );
      case 'activity':
        return (
          <Choices
            label={TITLES.activity}
            value={shown(d.activityLevel)}
            options={(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((a) => ({
              value: a,
              label: ACTIVITY_LABELS[a].name,
              sub: ACTIVITY_LABELS[a].hint,
            }))}
            onPick={(v) => pick('activityLevel', v)}
          />
        );
      case 'target':
        return (
          <>
            <NumberAnswer
              key="target"
              label={t('Target weight (kg)')}
              unit="kg"
              hint={t('Your weight now: {kg} kg.', { kg: d.weightKg })}
              value={d.targetWeightKg}
              error={
                tooSoon(d.targetWeightKg, 2) || !wrongTarget
                  ? null
                  : d.goal === 'fat_loss'
                    ? t('Target weight must be below your current weight.')
                    : t('Target weight must be above your current weight.')
              }
              onChange={(v) => set('targetWeightKg', v)}
            />
            {refusal === 'target_weight_underweight' && !tooSoon(d.targetWeightKg, 2) && (
              <Notice tone="warn" title={rejectMessage(refusal).title}>
                {rejectMessage(refusal).body}
              </Notice>
            )}
          </>
        );
      case 'rate':
        return (
          <Choices
            label={TITLES.rate}
            value={String(d.ratePctPerWeek)}
            options={RATE_OPTIONS[d.goal].map((r) => ({
              value: String(r),
              label: t('about {v1} kg a week', { v1: ((r / 100) * weight).toFixed(2) }),
              sub: t('{r}% of body weight a week', { r }),
              ...(r === RATE_PCT_PER_WEEK[d.goal].default && { tag: t('Suggested') }),
            }))}
            onPick={(v) => set('ratePctPerWeek', Number(v))}
          />
        );
      case 'health':
        return (
          <>
            <div className={rowsClass}>
              <Check
                checked={d.pregnantOrLactating}
                onChange={(v) => set('pregnantOrLactating', v)}
              >
                {t('Pregnant or breastfeeding')}
              </Check>
              <Check
                checked={d.eatingDisorderHistory}
                onChange={(v) => set('eatingDisorderHistory', v)}
              >
                {t('Diagnosed with, or being treated for, an eating disorder')}
              </Check>
              <Check checked={d.kidneyDisease} onChange={(v) => set('kidneyDisease', v)}>
                {t('Kidney disease')}
              </Check>
            </div>
            {d.kidneyDisease && (
              <Notice tone="warn">
                {t(
                  "Your protein target will be fixed at 0.8 g per kg. Please follow your doctor's or dietitian's advice.",
                )}
              </Notice>
            )}
          </>
        );
      case 'plan':
        if (evaluated.kind !== 'result') return null;
        return evaluated.result.ok ? (
          <PlanSummary plan={evaluated.result.plan} />
        ) : (
          <Notice tone="warn" title={rejectMessage(evaluated.result.reason).title}>
            {rejectMessage(evaluated.result.reason).body}
            <div className="mt-3">
              <Button type="button" variant="secondary" onClick={() => setStep('goal')}>
                {t('Change goal')}
              </Button>
            </div>
          </Notice>
        );
    }
  };

  return (
    <div className="paper mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 lg:min-h-0 lg:pt-[8dvh]">
      <div className="flex min-h-11 items-center gap-3">
        {/* First step: guests can go back to the welcome page. */}
        {(index > 0 || !signedIn) && (
          <button
            type="button"
            aria-label={t('Back')}
            onClick={index > 0 ? goBack : () => leaveTo('/welcome')}
            className={`${backButtonClass} min-w-11 !pr-0`}
          >
            <BackArrow />
          </button>
        )}
        {index > 0 && (
          <>
            <span
              aria-hidden="true"
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/15"
            >
              <span
                className="block h-full rounded-full bg-emerald-500 transition-[width] duration-500 ease-out"
                style={{ width: `${(index / (steps.length - 1)) * 100}%` }}
              />
            </span>
            <span className="text-sm tabular-nums">
              {index} / {steps.length - 1}
            </span>
          </>
        )}
      </div>
      <main ref={question} className="flex flex-1 flex-col">
        <form noValidate onSubmit={submit} className="flex flex-1 flex-col">
          <div className={step === 'plan' && !refusal ? 'text-center' : ''}>
            {step === 'plan' && !refusal && (
              <span className="mx-auto mt-4 flex size-18 animate-pop items-center justify-center rounded-full bg-mint text-emerald-strong dark:text-emerald">
                <Glyph name="tick" className="size-9" strokeWidth={2.6} />
              </span>
            )}
            <h1 className="mt-5 text-[1.75rem] leading-tight font-bold">{TITLES[step]}</h1>
            {HINTS[step] && (
              <p className="mt-1.5 text-slate-600 dark:text-slate-300">{HINTS[step]}</p>
            )}
          </div>
          <div className={`space-y-5 pb-6 ${step === 'plan' ? 'mt-2' : 'mt-6'}`}>{answer()}</div>
          <Button
            type="submit"
            disabled={!canNext}
            className={`min-h-13 w-full text-[1.0625rem] disabled:!bg-action disabled:!text-white disabled:opacity-45 ${typing ? 'mt-8' : 'mt-auto lg:mt-8'}`}
          >
            {buttonText}
          </Button>
        </form>
      </main>
    </div>
  );
}
