import { addDays } from '@fittrack/engine';
import { useState } from 'react';
import { Link } from 'react-router';
import type { AppState, WeightEntry } from '../data/types';
import { dayInText, pastDate, shortDate } from '../lib/dates';
import { fmt1 } from '../lib/format';
import { t } from '../lib/i18n';
import { latestWeight } from '../logic/targets';
import { weighInWeekBefore, weightProgress } from '../logic/weightProgress';
import { WeekChart } from './Charts';
import { GoalWeightSheet } from './GoalWeightSheet';
import { Glyph } from './Icons';
import { Button, Card, textLinkClass } from './ui';
import { WeighInSheet } from './WeighInSheet';

/**
 * The weight of the open day. Today: a button until it is recorded, then the weight, the week
 * and the goal. An earlier day: its weight, or a button to add it.
 */
export function WeightCard({
  s,
  date,
  today,
  hide,
}: {
  s: AppState;
  date: string;
  today: string;
  hide: boolean;
}) {
  const [open, setOpen] = useState(false);
  const isToday = date === today;
  const entry = s.weights.find((w) => w.date === date);
  const last = latestWeight(s.weights);

  return (
    <Card>
      <h2 className="text-[1.0625rem] font-semibold">
        {isToday ? t("Today's weight") : t('Weight on {date}', { date: pastDate(date, today) })}
      </h2>
      {!entry ? (
        <>
          {!isToday && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t('No record this day')}
            </p>
          )}
          {isToday && last && !hide && (
            <>
              <p className="mt-1 text-sm text-slate-500 tabular-nums dark:text-slate-400">
                {t('Last recorded: {kg} kg, {date}', {
                  kg: fmt1(last.weightKg),
                  date: dayInText(last.date, today),
                })}
              </p>
              <GoalLine s={s} />
              <div>
                <SetGoal s={s} />
              </div>
            </>
          )}
          <Button variant="secondary" className="mt-3 w-full" onClick={() => setOpen(true)}>
            {isToday ? t("Log today's weight") : t("Add this day's weight")}
          </Button>
        </>
      ) : (
        <>
          {hide ? (
            <p className="mt-1 flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Glyph name="tick" className="size-5 text-emerald-strong dark:text-emerald" />
              {isToday ? t('Weighed today') : t('Weight recorded')}
            </p>
          ) : (
            <>
              <Weighed s={s} entry={entry} today={today} />
              {isToday && <GoalLine s={s} />}
            </>
          )}
          <div className="mt-1 -mb-2 flex flex-wrap items-center justify-between gap-x-6">
            <button type="button" onClick={() => setOpen(true)} className={textLinkClass}>
              {t('Update weight')}
            </button>
            {isToday && !hide && <SetGoal s={s} />}
          </div>
        </>
      )}
      {open && <WeighInSheet {...(entry && { entry })} day={date} onClose={() => setOpen(false)} />}
    </Card>
  );
}

function Weighed({ s, entry, today }: { s: AppState; entry: WeightEntry; today: string }) {
  const day = entry.date;
  const before = weighInWeekBefore(s.weights, day);
  const diff = before && Math.round((entry.weightKg - before.weightKg) * 10) / 10;
  // One reading a day. Two days make only a stub, so the line waits for a third.
  const week = [
    ...new Map(
      s.weights
        .filter((w) => w.date > addDays(day, -7) && w.date <= day)
        .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt))
        .map((w) => [w.date, w]),
    ).values(),
  ].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="mt-1 flex flex-wrap items-start justify-between gap-x-5 gap-y-2">
      <div>
        <p>
          <span className="num text-[2rem] leading-tight font-bold">{fmt1(entry.weightKg)}</span>{' '}
          {t('kg')}
        </p>
        {before && diff !== null && (
          <p className="text-sm text-slate-600 tabular-nums dark:text-slate-300">
            <span
              className={`font-semibold ${diff < 0 ? 'text-emerald-strong dark:text-emerald' : ''}`}
            >
              {diff === 0
                ? t('No change')
                : `${diff < 0 ? '↓' : '↑'} ${fmt1(Math.abs(diff))} ${t('kg')}`}
            </span>{' '}
            {t('since {date}', { date: shortDate(before.date) })}
          </p>
        )}
      </div>
      {week.length > 2 && (
        <div className="max-w-60 min-w-32 flex-1">
          <WeekChart key={day} points={week} end={day} label={t('Weight in the last 7 days')} />
          <Link
            to="/progress"
            state={{ from: '/today' }}
            className="-mb-2 flex min-h-11 items-center justify-end gap-1 text-xs font-medium text-emerald-strong hover:opacity-70 dark:text-emerald"
          >
            {day === today ? t('Last 7 days') : t('7 days to {date}', { date: shortDate(day) })}
            <Glyph name="chevronRight" className="size-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

/** The goal weight, what is left and the way there. A tap on the goal changes it. */
function GoalLine({ s }: { s: AppState }) {
  const [open, setOpen] = useState(false);
  const p = weightProgress(s);
  if (p.goalKg === undefined || p.now === null) return null;
  return (
    <div className="mt-1">
      <div className="flex items-center justify-between gap-3 text-sm tabular-nums">
        <button
          type="button"
          aria-label={`${t('Goal {kg} kg', { kg: fmt1(p.goalKg) })}. ${t('Change target weight')}`}
          onClick={() => setOpen(true)}
          className="press inline-flex min-h-11 items-center gap-2 text-slate-600 dark:text-slate-300"
        >
          {t('Goal {kg} kg', { kg: fmt1(p.goalKg) })}
          <span className="font-semibold text-emerald-strong dark:text-emerald">{t('Edit')}</span>
        </button>
        <span className="font-semibold">
          {p.reached
            ? t('Goal reached')
            : t('{n} kg to go', { n: fmt1(Math.abs(p.goalKg - p.now)) })}
        </span>
      </div>
      {p.share !== null && (
        <div className="-mt-2">
          <GoalBar share={p.share} />
        </div>
      )}
      {open && <GoalWeightSheet onClose={() => setOpen(false)} />}
    </div>
  );
}

/** For people who lose or gain weight without a goal in kilograms yet. */
function SetGoal({ s }: { s: AppState }) {
  const [open, setOpen] = useState(false);
  if (!s.profile || s.profile.goal === 'maintain' || s.profile.targetWeightKg !== undefined)
    return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={textLinkClass}>
        {t('Set a target weight')}
      </button>
      {open && <GoalWeightSheet onClose={() => setOpen(false)} />}
    </>
  );
}

/** How much of the way from the first weight to the goal is done. */
export function GoalBar({ share }: { share: number }) {
  return (
    <div
      role="progressbar"
      aria-label={t('Way to the goal weight')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
      className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700"
    >
      <span
        className="block h-full rounded-full bg-emerald-500 transition-[width] duration-700"
        style={{ width: `${share * 100}%` }}
      />
    </div>
  );
}
