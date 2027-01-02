import { Glyph } from '../components/Icons';
import { bmi, bmiCategory, BMI_CUTOFFS, addDays, daysBetween, trendOn } from '@fittrack/engine';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { WeightChart } from '../components/Charts';
import { BarShape, DayMarks, EmptyChart, LineShape } from '../components/EmptyChart';
import { dateMarks } from '../lib/dateMarks';
import { useToast } from '../components/Toast';
import { cardTitleClass, Section } from '../components/ProgressParts';
import { ThisWeek } from '../components/ThisWeek';
import {
  BackButton,
  Bar,
  Button,
  buttonClass,
  Card,
  cardClass,
  PageTitle,
  Segmented,
} from '../components/ui';
import { addTarget, keepTarget } from '../data/actions';
import { newId, update, useAppState } from '../data/store';
import type { AppState, Profile, TargetVersion } from '../data/types';
import { useToday } from '../lib/useToday';
import { longDate, formatDay, pastDate, shortDate, weekday } from '../lib/dates';
import { fmt1, fmtInt } from '../lib/format';
import {
  latestWeight,
  macrosForAdaptive,
  targetAdvice,
  targetOn,
  trendPoints,
} from '../logic/targets';
import { BMI_TEXT } from '../lib/bmi';
import { gap, t } from '../lib/i18n';
import type { FromState } from '../lib/nav';
import {
  goalDate,
  intakeAverage,
  intakeThisWeek,
  type IntakeAverage,
} from '../logic/progressPeriods';
import { mealsOn } from '../logic/nutrition';
import { mondayOf } from '../logic/weekly';
import { weightChange, weightProgress } from '../logic/weightProgress';
import { WeighInSheet } from '../components/WeighInSheet';
import { GoalWeightSheet } from '../components/GoalWeightSheet';
import { GoalBar } from '../components/WeightCard';
import { DayCheck } from '../components/DayCheck';
import { daysToCheck } from '../logic/dayStatus';

const md = (d: string) => shortDate(d);
const signed = (n: number) => `${n >= 0.05 ? '+' : n <= -0.05 ? '−' : '±'}${fmt1(Math.abs(n))}`;

/** 'week' is the calendar week, Monday to Sunday. */
type Range = 'week' | '30' | 'all';

/** The days of a period, and the days in one bar of the calorie chart: one, seven or 28. */
function period(s: AppState, range: Range, today: string): { days: number; step: number } {
  if (range === 'week') return { days: 7, step: 1 };
  if (range !== 'all') return { days: Number(range), step: 1 };
  const first = [...s.weights, ...s.meals].reduce((a, x) => (x.date < a ? x.date : a), today);
  const days = Math.max(30, daysBetween(first, today) + 1);
  return { days, step: days <= 35 ? 1 : days <= 210 ? 7 : 28 };
}
/** Days with food needed before an average says anything. */
const ENOUGH_DAYS = 3;

export function Progress() {
  const s = useAppState();
  const today = useToday();
  const { hash, key, state } = useLocation();
  // Opened from a link on another page, not from the menu: an arrow leads back there.
  const from = (state as FromState | null)?.from;
  const back = from ? <BackButton fallback={from} /> : undefined;
  const [range, setRange] = useState<Range>('week');
  const [weighing, setWeighing] = useState(false);
  // Links such as /progress#adjust land on that section.
  useEffect(() => {
    if (!hash) return;
    const timer = setTimeout(
      () =>
        document
          .getElementById(hash.slice(1))
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      80,
    );
    return () => clearTimeout(timer);
  }, [hash, key]); // the key: the same link tapped again
  const profile = s.profile;
  if (!profile) return null;

  if (profile.hideNumbers)
    return (
      <div className="space-y-5">
        <PageTitle back={back}>{t('Progress')}</PageTitle>
        <div className="space-y-4">
          <p className={`${cardClass} text-slate-600 dark:text-slate-300`}>
            {t(
              "You've hidden calorie and weight numbers, so only habits and logging are shown. Turn them back on in",
            )}{' '}
            <Link to="/me" className={inlineLinkClass}>
              {t('Me')}
            </Link>
            .
          </p>
          <DayCheck s={s} dates={daysToCheck(s, today)} today={today} hide />
          <ThisWeek s={s} today={today} hide />
        </div>
      </div>
    );

  const { days, step } = period(s, range, today);
  // Whole bars only, so the oldest one is not cut off.
  const intake =
    range === 'week'
      ? intakeThisWeek(s, today)
      : intakeAverage(s, today, Math.ceil(days / step) * step, step);
  // The bars stand from the first day on; only the average waits for a few days.
  const loggedEver = new Set(s.meals.map((m) => m.date)).size;
  const enough = loggedEver >= ENOUGH_DAYS;
  const onlyToday = intake.logged === 1 && mealsOn(s.meals, today).length > 0;
  const target = targetOn(s.targets, today);
  return (
    <div className="space-y-5">
      <PageTitle back={back}>{t('Progress')}</PageTitle>
      <Segmented<Range>
        strong
        label={t('Period')}
        value={range}
        onChange={setRange}
        options={[
          { value: 'week', label: t('This week') },
          { value: '30', label: t('30 days') },
          { value: 'all', label: t('All') },
        ]}
      />
      <div className="!mt-4 grid grid-cols-1 gap-4 lg:!mt-5 lg:grid-cols-12 lg:gap-5">
        <WeightSection
          s={s}
          today={today}
          days={days}
          onlyEmpty={loggedEver > 0}
          onLog={() => setWeighing(true)}
        />
        {loggedEver > 0 ? (
          <CaloriesCard
            key={range}
            intake={intake}
            avgKcal={intake.avg?.kcal ?? null}
            loggedEver={loggedEver}
            onlyToday={onlyToday}
            targetKcal={target?.caloriesKcal ?? null}
            step={step}
            today={today}
            gaining={profile.goal === 'muscle_gain' || profile.goal === 'weight_gain'}
          />
        ) : (
          <EmptyChart
            className="lg:col-span-5"
            title={t('Calorie trends')}
            shape={<BarShape />}
            text={t('Log food on {n} days to see your average', { n: ENOUGH_DAYS })}
          >
            <DayMarks done={0} of={ENOUGH_DAYS} />
            <Link to="/diary/add" className={`${buttonClass()} mt-4 w-full`}>
              {t("Log today's food")}
            </Link>
          </EmptyChart>
        )}
      </div>
      {/* Below the two charts: full width, one under the other. */}
      <div className="!mt-4 space-y-4 lg:!mt-5 lg:space-y-5">
        {enough && intake.avg && (
          <MacrosCard avg={intake.avg} target={target} onlyToday={onlyToday} />
        )}
        <BodyRows s={s} profile={profile} today={today} />
      </div>
      <DayCheck s={s} dates={daysToCheck(s, today)} today={today} hide={false} />
      <AdjustSection s={s} profile={profile} today={today} />
      {weighing && <WeighInSheet onClose={() => setWeighing(false)} />}
    </div>
  );
}

const inlineLinkClass = 'text-emerald-strong hover:underline dark:text-emerald';

const smallLinkClass =
  'press inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-emerald-strong dark:text-emerald hover:opacity-70';

const downUp = (kg: number) => (kg < 0 ? '↓' : '↑');

/** The weight now, how it changed, the way to the goal, and the line over the period. */
function WeightSection({
  s,
  today,
  days,
  onlyEmpty,
  onLog,
}: {
  s: AppState;
  today: string;
  days: number;
  /** The calorie card beside it has something to show. */
  onlyEmpty: boolean;
  onLog: () => void;
}) {
  const { now, goalKg, reached, share, change: sinceStart } = weightProgress(s);
  const change = weightChange(s.weights, today, days);
  const [aiming, setAiming] = useState(false);
  // A change in the direction of the goal is written in green.
  const towards =
    change !== null &&
    now !== null &&
    goalKg !== undefined &&
    Math.abs(change.kg) >= 0.05 &&
    change.kg < 0 === goalKg < now;
  if (now === null)
    return (
      <EmptyChart
        className="lg:col-span-7"
        title={t('Weight progress')}
        shape={<LineShape />}
        text={t('Log your first weight to see how it changes')}
      >
        {/* One strong button on the page: food comes first. */}
        <Button
          variant={onlyEmpty ? 'primary' : 'secondary'}
          className={`mt-4 w-full ${onlyEmpty ? '' : '!bg-mint'}`}
          onClick={onLog}
        >
          {t('Log weight')}
        </Button>
      </EmptyChart>
    );

  const points = trendPoints(s.weights);
  const first = points[0]?.date;
  // A new user's year is mostly empty: the longer charts start where the records start.
  const week = days <= 7;
  const chartDays =
    days > 28 && first ? Math.min(days, Math.max(28, daysBetween(first, today) + 1)) : days;
  return (
    <section
      id="body"
      className={`${cardClass} scroll-mt-[calc(3.5rem+var(--bar,0px))] lg:col-span-7`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className={cardTitleClass}>{t('Weight progress')}</h2>
        <button
          type="button"
          onClick={onLog}
          className="press min-h-11 shrink-0 rounded-xl bg-mint px-4 text-sm font-semibold text-emerald-strong hover:opacity-90 dark:text-emerald"
        >
          {t('Log weight')}
        </button>
      </div>
      <p>
        <span className="num text-[2.75rem] leading-tight font-bold">{fmt1(now)}</span> {t('kg')}
      </p>
      <p
        className={`text-sm tabular-nums ${towards ? 'font-medium text-emerald-strong dark:text-emerald' : 'text-slate-600 dark:text-slate-300'}`}
      >
        {change === null
          ? t('Current weight')
          : Math.abs(change.kg) < 0.05
            ? t('No change since {date}', { date: pastDate(change.since, today) })
            : t('{change} kg since {date}', {
                change: `${downUp(change.kg)} ${fmt1(Math.abs(change.kg))}`,
                date: pastDate(change.since, today),
              })}
      </p>
      <div className="mt-4">
        {points.length < 2 ? (
          <div className="flex flex-col">
            <LineShape />
            <p className="mt-3 text-center text-sm text-slate-600 dark:text-slate-300">
              {t('Log one more weigh-in to draw your trend.')}
            </p>
          </div>
        ) : (
          <WeightChart
            key={days}
            points={points}
            end={week ? addDays(mondayOf(today), 6) : today}
            days={chartDays}
            goalKg={goalKg}
          />
        )}
      </div>
      {goalKg !== undefined && (
        <div className="mt-4">
          <div className="flex justify-between gap-3 text-sm tabular-nums">
            <span>{t('Goal {kg} kg', { kg: fmt1(goalKg) })}</span>
            <span className="text-slate-600 dark:text-slate-300">
              {share !== null &&
                !reached &&
                sinceStart !== null &&
                Math.abs(sinceStart) >= 0.05 && (
                  <>
                    {t(sinceStart < 0 ? '{n} kg lost' : '{n} kg gained', {
                      n: fmt1(Math.abs(sinceStart)),
                    })}{' '}
                    ·{' '}
                  </>
                )}
              {reached ? t('Goal reached') : t('{n} kg to go', { n: fmt1(Math.abs(goalKg - now)) })}
            </span>
          </div>
          {share !== null && <GoalBar share={share} />}
        </div>
      )}
      <div className="mt-2 -mb-3 flex flex-wrap justify-between gap-x-6">
        {s.profile?.goal !== 'maintain' && (
          <button type="button" onClick={() => setAiming(true)} className={smallLinkClass}>
            {goalKg !== undefined ? t('Change target weight') : t('Set a target weight')}
          </button>
        )}
        <Link to="/me/weights" state={{ from: '/progress' }} className={smallLinkClass}>
          {t('All weigh-ins')}
        </Link>
      </div>
      {aiming && <GoalWeightSheet onClose={() => setAiming(false)} />}
    </section>
  );
}

/** The average against the target, and a bar for each day or group of weeks. */
function CaloriesCard({
  intake,
  avgKcal,
  loggedEver,
  onlyToday,
  targetKcal,
  step,
  today,
  gaining,
}: {
  intake: IntakeAverage;
  avgKcal: number | null;
  /** Days with food logged so far, in any period. */
  loggedEver: number;
  /** Today is the only logged day here, so the figure is today's and no average. */
  onlyToday: boolean;
  targetKcal: number | null;
  step: number;
  today: string;
  /** Eating above the target is the plan, so those bars keep their colour. */
  gaining: boolean;
}) {
  const [tapped, setPicked] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const picked = hovered ?? tapped;
  // A new user's year is mostly empty: start where the records start.
  const firstBar = step === 1 ? 0 : intake.bars.findIndex((b) => b.kcal !== null);
  const bars = intake.bars.slice(Math.max(0, firstBar));
  const top = Math.max(1, targetKcal ?? 0, ...bars.map((b) => b.kcal ?? 0)) * 1.08;
  // Two or three quiet lines behind the bars; none close to the target or the top.
  const grid = [500, 1000, 2000, 5000].find((n) => top / n < 4) ?? 10000;
  const lines = Array.from({ length: Math.floor(top / grid) }, (_, i) => (i + 1) * grid).filter(
    (v) => targetKcal === null || Math.abs(v - targetKcal) > top * 0.14,
  );
  const week = step === 1 && bars.length === 7;
  const missing = ENOUGH_DAYS - loggedEver;
  const isToday = (b: { from: string; to: string }) => b.from === today;
  const over = (kcal: number | null) =>
    !gaining && targetKcal !== null && kcal !== null && Math.round(kcal) > targetKcal;
  const chosen = picked === null ? undefined : bars[picked];
  const kcal = chosen ? chosen.kcal : avgKcal;
  const versus = targetKcal === null || kcal === null ? null : Math.round(kcal) - targetKcal;
  // Dates under the first bar, the last and two between; on a narrow phone one between.
  // A first bar long ago is written with its year, which takes the room of one date.
  const start = bars[0]?.from ?? today;
  const fewer = pastDate(start, today) === shortDate(start) ? 0 : 1;
  const dated = dateMarks(bars.length, 4 - fewer);
  const datedNarrow = dateMarks(bars.length, 3 - fewer);
  const when = (b: { from: string; to: string }) =>
    b.from === b.to
      ? formatDay(b.to, today)
      : `${pastDate(b.from, today)} – ${pastDate(b.to, today)}`;
  return (
    <Card className="flex flex-col lg:col-span-5">
      <h2 className={cardTitleClass}>{t('Calorie trends')}</h2>
      {/* The average, or the bar that was tapped. */}
      <div aria-live="polite">
        {!chosen && missing > 0 ? (
          <>
            <p className="mt-2 font-medium">
              {t(
                missing === 1
                  ? 'Log food on {n} more day to see your average'
                  : 'Log food on {n} more days to see your average',
                { n: missing },
              )}
            </p>
            <DayMarks done={loggedEver} of={ENOUGH_DAYS} className="mt-2.5" />
          </>
        ) : kcal === null && !chosen ? (
          <p className="mt-2 font-medium">
            {t(week ? 'No food logged this week yet' : 'No food logged in this period')}
          </p>
        ) : (
          <>
            <p className="mt-1">
              <span className="num text-[2.75rem] leading-tight font-bold">
                {kcal === null ? '—' : fmtInt(kcal)}
              </span>{' '}
              {t('kcal')}
            </p>
            <p className="text-sm text-slate-600 tabular-nums dark:text-slate-300">
              {chosen ? when(chosen) : onlyToday ? t('Today') : t('Daily average')}
              {versus !== null &&
                ` · ${
                  versus === 0
                    ? t('exactly your target')
                    : t(versus > 0 ? '{n} kcal above target' : '{n} kcal below target', {
                        n: fmtInt(Math.abs(versus)),
                      })
                }`}
            </p>
          </>
        )}
      </div>
      <div className="relative mt-6 mr-14 h-48 lg:h-auto lg:min-h-48 lg:flex-1">
        {lines.map((v) => (
          <span
            key={v}
            aria-hidden="true"
            className="absolute -right-14 left-0 h-0"
            style={{ bottom: `${(v / top) * 100}%` }}
          >
            <span className="absolute right-14 left-0 border-t border-black/6 dark:border-white/10" />
            <span className="absolute right-0 -translate-y-1/2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {fmtInt(v)}
            </span>
          </span>
        ))}
        <ul
          className={`absolute inset-0 flex items-end justify-between ${bars.length > 14 ? 'gap-0.5' : 'gap-2'}`}
        >
          {bars.map((b, i) => (
            <li
              key={b.to}
              className="h-full max-w-9 min-w-0 flex-1"
              onPointerEnter={(e) => e.pointerType === 'mouse' && b.from <= today && setHovered(i)}
              onPointerLeave={() => setHovered(null)}
            >
              <button
                type="button"
                disabled={b.from > today}
                aria-pressed={tapped === i}
                aria-label={`${when(b)}: ${b.kcal === null ? t('not logged') : `${fmtInt(b.kcal)} ${t('kcal')}`}`}
                onClick={() => setPicked((v) => (v === i ? null : i))}
                className={`flex h-full w-full items-end justify-center transition-opacity ${picked !== null && picked !== i ? 'opacity-40' : ''}`}
              >
                {/* Green up to the target, and a part of its own above it. Today is still going on. */}
                <span
                  className={`flex w-full max-w-6 origin-bottom animate-grow flex-col gap-0.5 overflow-hidden ${bars.length > 14 ? 'rounded-t-[3px]' : 'rounded-t-[6px]'}`}
                  style={{ height: b.kcal === null ? 0 : `${Math.max(2, (b.kcal / top) * 100)}%` }}
                >
                  {b.kcal !== null && targetKcal !== null && over(b.kcal) && (
                    <span
                      className="w-full shrink-0 bg-above"
                      style={{ height: `${(1 - targetKcal / b.kcal) * 100}%` }}
                    />
                  )}
                  {b.kcal !== null && (
                    <span className={`w-full flex-1 ${isToday(b) ? 'bg-now' : 'bg-day'}`} />
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {/* The ground the bars stand on, and the target across them, both with their number. */}
        {[0, ...(targetKcal === null ? [] : [targetKcal])].map((v) => (
          <span
            key={v}
            aria-hidden="true"
            className={`pointer-events-none absolute -right-14 left-0 h-0 ${v ? 'translate-y-1/2' : ''}`}
            style={{ bottom: `${(v / top) * 100}%` }}
          >
            <span className="absolute right-0 w-12 -translate-y-1/2 text-right text-xs leading-tight text-slate-600 tabular-nums dark:text-slate-300">
              {v > 0 && <span className="block">{t('Target')}</span>}
              <span className={v ? 'font-semibold text-navy dark:text-white' : ''}>
                {fmtInt(v)}
              </span>
            </span>
            <span
              className={`absolute right-14 left-0 ${v ? 'border-t border-dashed border-slate-400' : 'border-t border-black/20 dark:border-white/25'}`}
            />
          </span>
        ))}
      </div>
      {week ? (
        <div
          aria-hidden="true"
          className="mt-2 mr-14 flex justify-between gap-2 text-xs text-slate-500 dark:text-slate-400"
        >
          {bars.map((b) => (
            <span
              key={b.to}
              className={`max-w-9 min-w-0 flex-1 text-center whitespace-nowrap ${chosen ? (b === chosen ? 'font-semibold text-navy dark:text-white' : '') : isToday(b) ? 'font-semibold text-navy dark:text-white' : ''}`}
            >
              {weekday(b.to)}
            </span>
          ))}
        </div>
      ) : (
        <div
          aria-hidden="true"
          className={`mt-2 mr-14 flex justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400 ${bars.length > 14 ? 'gap-0.5' : 'gap-2'}`}
        >
          {bars.map((b, i) => {
            const last = i === bars.length - 1;
            return (
              <span key={b.to} className="relative h-4 max-w-9 min-w-0 flex-1">
                {(dated.includes(i) || datedNarrow.includes(i)) && (
                  <span
                    className={`absolute whitespace-nowrap ${!dated.includes(i) ? 'min-[380px]:hidden' : datedNarrow.includes(i) ? '' : 'max-[379px]:hidden'} ${last ? 'right-0' : i === 0 ? 'left-0' : 'left-1/2 -translate-x-1/2'}`}
                  >
                    {last ? t('Today') : i === 0 ? pastDate(b.from, today) : shortDate(b.from)}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      )}
      {bars.some((b) => over(b.kcal)) && (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px] bg-day" /> {t('Within target')}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px] bg-above" /> {t('Over target')}
          </li>
        </ul>
      )}
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        {step > 1 && (
          <>
            {step === 7
              ? t('Each bar is the daily average of one week.')
              : t('Each bar is the daily average of {n} weeks.', { n: step / 7 })}
            {gap()}
          </>
        )}
        {missing <= 0 &&
          !onlyToday &&
          avgKcal !== null &&
          t(
            intake.days === 1
              ? 'From {n} day with food logged; today counts once it is over.'
              : 'Average of the {n} days with food logged; today counts once it is over.',
            { n: intake.days },
          )}
      </p>
    </Card>
  );
}

function MacrosCard({
  avg,
  target,
  onlyToday,
}: {
  avg: NonNullable<IntakeAverage['avg']>;
  target: TargetVersion | null;
  onlyToday: boolean;
}) {
  const rows = [
    [t('Protein'), avg.proteinG, target?.proteinG, 'bg-protein'],
    [t('Carbs'), avg.carbsG, target?.carbsG, 'bg-carbs'],
    [t('Fat'), avg.fatG, target?.fatG, 'bg-fat'],
  ] as const;
  return (
    <Card>
      <h2 className="text-[0.9375rem] font-semibold">
        {t('Nutrition balance')}{' '}
        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
          {onlyToday ? t('Today') : t('Daily average')}
        </span>
      </h2>
      <dl className="mt-2.5 grid grid-cols-3 gap-4 lg:gap-6">
        {rows.map(([name, g, goal, color]) => (
          <div key={name}>
            <div className="text-sm">
              <dt className="text-slate-600 dark:text-slate-300">{name}</dt>
              <dd className="whitespace-nowrap tabular-nums">
                <strong className="font-semibold">{fmtInt(g)}</strong>
                {goal !== undefined && ` / ${fmtInt(goal)}`} g
              </dd>
            </div>
            {goal !== undefined && <Bar value={g} max={goal} color={color} />}
          </div>
        ))}
      </dl>
    </Card>
  );
}

/** BMI and the date the goal may be reached: a tap explains each. */
function BodyRows({ s, profile, today }: { s: AppState; profile: Profile; today: string }) {
  const [open, setOpen] = useState<'bmi' | 'date' | null>(null);
  const now = latestWeight(s.weights)?.weightKg ?? null;
  const bmiNow = now === null ? null : bmi(now, profile.heightCm);
  const estimate = goalDate(s, today);
  if (bmiNow === null) return null;
  const rowClass =
    'flex min-h-13 w-full items-center gap-3 py-2 text-left transition-opacity hover:opacity-70 active:opacity-40';
  const chevron = (turned = false) => (
    <Glyph
      name="chevronRight"
      className={`size-4 shrink-0 text-slate-400 transition-transform ${turned ? 'rotate-90' : ''}`}
    />
  );

  return (
    <ul className="edge divide-y divide-slate-200 rounded-2xl bg-card px-4 lg:px-5 dark:divide-white/10">
      <li>
        <button
          type="button"
          aria-expanded={open === 'bmi'}
          onClick={() => setOpen((v) => (v === 'bmi' ? null : 'bmi'))}
          className={rowClass}
        >
          <Glyph name="scale" className="size-5.5 shrink-0" />
          <span className="flex-1">{t('BMI')}</span>
          <span className="tabular-nums">{fmt1(bmiNow)}</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-sm ${bmiCategory(bmiNow) === 'normal' ? 'bg-mint text-emerald-strong dark:text-emerald' : 'bg-slate-100 dark:bg-slate-700'}`}
          >
            {BMI_TEXT[bmiCategory(bmiNow)]}
          </span>
          {chevron(open === 'bmi')}
        </button>
        {open === 'bmi' && <BmiScale value={bmiNow} />}
      </li>
      {estimate && (
        <li>
          <button
            type="button"
            aria-expanded={open === 'date'}
            onClick={() => setOpen((v) => (v === 'date' ? null : 'date'))}
            className={rowClass}
          >
            <Glyph name="calendar" className="size-5.5 shrink-0" />
            <span className="flex-1">{t('Estimated goal date')}</span>
            <span className="text-right tabular-nums">
              {estimate.kind === 'date'
                ? longDate(estimate.date)
                : estimate.kind === 'reached'
                  ? t('Goal reached')
                  : estimate.kind === 'early'
                    ? t('Not enough data yet')
                    : '—'}
            </span>
            {chevron(open === 'date')}
          </button>
          {open === 'date' && (
            <p className="animate-fade pb-3 text-sm text-slate-600 dark:text-slate-300">
              {estimate.kind === 'reached'
                ? t('Your latest weigh-in is at your goal weight.')
                : estimate.kind === 'away'
                  ? t(
                      'At the pace of your last 4 weeks the goal is not getting closer, so there is no date yet.',
                    )
                  : estimate.kind === 'early'
                    ? t('The date appears after 4 weigh-ins over 2 weeks, from your own pace.')
                    : t(
                        'An estimate from your weigh-ins of the last 4 weeks. It moves with every new weigh-in.',
                      )}
            </p>
          )}
        </li>
      )}
    </ul>
  );
}

/** Where a BMI stands between the Asian cut-offs, on a line from 15 to 35. */
function BmiScale({ value }: { value: number }) {
  const { underweight, overweight, obese } = BMI_CUTOFFS;
  const at = (v: number) => ((Math.min(35, Math.max(15, v)) - 15) / 20) * 100;
  return (
    <div className="animate-fade pt-3 pb-4" aria-hidden="true">
      <div className="relative">
        <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
          {(
            [
              [15, underweight, 'bg-carbs'],
              [underweight, overweight, 'bg-emerald-500'],
              [overweight, obese, 'bg-fat'],
              [obese, 35, 'bg-over'],
            ] as const
          ).map(([a, b, color]) => (
            <span key={a} className={color} style={{ width: `${at(b) - at(a)}%` }} />
          ))}
        </div>
        <span
          className="absolute -top-1 h-4.5 w-1.5 -translate-x-1/2 rounded-full bg-navy ring-2 ring-card dark:bg-white"
          style={{ left: `${at(value)}%` }}
        />
      </div>
      <div className="relative mt-1.5 h-5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
        {[underweight, overweight, obese].map((v) => (
          <span key={v} className="absolute -translate-x-1/2" style={{ left: `${at(v)}%` }}>
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}

function AdjustSection({ s, profile, today }: { s: AppState; profile: Profile; today: string }) {
  const toast = useToast();
  const target = targetOn(s.targets, today);
  if (!target) return null;
  // Shown only once there is a result: while data is still building up, after the user
  // chose to keep the target, or right after a change, there is nothing to act on.
  const advice = targetAdvice(s, today);
  if (advice?.kind !== 'suggest' && advice?.kind !== 'fits') return null;
  const adaptive = advice.result;

  let body: ReactNode;
  if (advice.kind === 'fits') {
    body = (
      <p className="text-sm">
        {t(
          '✓ Based on your logs from {from} – {to}, your current target of {kcal} kcal fits. No change needed.',
          {
            from: md(adaptive.windowStart),
            to: md(adaptive.windowEnd),
            kcal: fmtInt(target.caloriesKcal),
          },
        )}
      </p>
    );
  } else {
    const up = adaptive.proposedTargetKcal > target.caloriesKcal;
    const floored = adaptive.proposedTargetKcal <= target.calorieFloorKcal;
    body = (
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-center gap-4 pb-1">
          <div className="text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('Now')}</p>
            <p className="text-xl font-semibold tabular-nums">{fmtInt(target.caloriesKcal)}</p>
          </div>
          <span aria-hidden="true" className="text-xl text-slate-400">
            →
          </span>
          <div className="text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('Suggested')}</p>
            <p className="text-xl font-semibold tabular-nums text-emerald-strong dark:text-emerald">
              {fmtInt(adaptive.proposedTargetKcal)}
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">{t('kcal / day')}</span>
        </div>
        <p>
          {t(
            up
              ? 'From {from} – {to} ({days} days), your complete days averaged {intake} kcal and your trend weight changed {change} kg. That suggests you burn about {tdee} kcal, so we suggest raising your target.'
              : 'From {from} – {to} ({days} days), your complete days averaged {intake} kcal and your trend weight changed {change} kg. That suggests you burn about {tdee} kcal, so we suggest lowering your target.',
            {
              from: md(adaptive.windowStart),
              to: md(adaptive.windowEnd),
              days: adaptive.windowDays,
              intake: fmtInt(adaptive.meanIntakeKcal),
              change: signed(adaptive.trendChangeKg),
              tdee: fmtInt(adaptive.observedTdeeKcal),
            },
          )}
        </p>
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {t('This is an estimate: missed foods, water changes or hormonal cycles all affect it.')}
          {gap()}
          {floored &&
            t("It is set at your safety floor of {v1} kcal and won't go lower. ", {
              v1: fmtInt(target.calorieFloorKcal),
            })}
          {t(
            'Your target only changes if you tap "Use suggestion", and the old one stays in your history.',
          )}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={() => {
              const weightKg = trendOn(trendPoints(s.weights), today) ?? target.weightKg;
              const m = macrosForAdaptive(profile, adaptive.proposedTargetKcal, weightKg);
              update((x) =>
                addTarget(x, {
                  ...target,
                  id: newId(),
                  effectiveFrom: today,
                  createdAt: new Date().toISOString(),
                  reason: 'adaptive',
                  manual: false,
                  tdeeKcal: adaptive.newTdeeKcal,
                  caloriesKcal: adaptive.proposedTargetKcal,
                  proteinG: m.proteinG,
                  carbsG: m.carbsG,
                  fatG: m.fatG,
                  weightKg,
                  clamps: m.clamps,
                }),
              );
              toast({
                text: t('Done. Your new daily target is {v1} kcal', {
                  v1: fmtInt(adaptive.proposedTargetKcal),
                }),
              });
            }}
          >
            {t('Use suggestion')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              update((x) => keepTarget(x, today));
              toast({ text: t("Target kept. We'll review again in two weeks.") });
            }}
          >
            {t('Keep current target')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Section
      id="adjust"
      title={t('Calorie target check')}
      sub={t('Is your daily calorie target right for you?')}
    >
      <Card>{body}</Card>
    </Section>
  );
}
