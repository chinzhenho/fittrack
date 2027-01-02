import { addDays } from '@fittrack/engine';
import { useState } from 'react';
import type { AppState } from '../data/types';
import { shortDate } from '../lib/dates';
import { fmt1, fmtInt } from '../lib/format';
import { currentStreak, loggedDates } from '../logic/achievements';
import { mealsOn, sumNutrients } from '../logic/nutrition';
import { targetOn } from '../logic/targets';
import { datesBetween, mondayOf, weeklySummary } from '../logic/weekly';
import { Glyph } from './Icons';
import { Section } from './ProgressParts';
import { Card, rowsClass } from './ui';
import { useSlide } from '../lib/motion';
import { formatDateFull } from '../lib/dates';
import { getLang, t, tn } from '../lib/i18n';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_NAMES_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const WEEKS_BACK = 11;

/**
 * "How did this week go?" in plain words: calories each day against the target, the
 * average, protein and the weight change. Arrows step back through earlier weeks.
 */
export function ThisWeek({ s, today, hide }: { s: AppState; today: string; hide: boolean }) {
  const thisMonday = mondayOf(today);
  const [back, setBack] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const monday = addDays(thisMonday, -7 * back);
  const chart = useSlide<HTMLUListElement>(monday);
  const sunday = addDays(monday, 6);
  const end = sunday < today ? sunday : today;
  const w = weeklySummary(s, monday, end, today);
  const streak = currentStreak(loggedDates(s), today);
  const goal = s.profile?.goal;
  const gaining = goal === 'muscle_gain' || goal === 'weight_gain';

  const days = datesBetween(monday, sunday).map((date) => {
    const meals = mealsOn(s.meals, date);
    const t = targetOn(s.targets, date);
    return {
      date,
      future: date > today,
      logged: meals.length > 0,
      kcal: sumNutrients(meals).kcal,
      target: t?.caloriesKcal ?? null,
    };
  });
  const maxKcal = Math.max(1, ...days.map((d) => d.kcal), ...days.map((d) => d.target ?? 0)) * 1.1;
  const targetLine = w.targetKcal;
  // Off target = well over for losing or keeping weight, well under for gaining.
  const offTarget = (kcal: number, target: number | null) =>
    target !== null && (gaining ? kcal < target * 0.9 : kcal > target * 1.1);

  const title =
    back === 0
      ? t('This week')
      : back === 1
        ? t('Last week')
        : t('Week of {v1}', { v1: shortDate(monday) });
  const chosen = days.find((d) => d.date === picked);
  const elapsed = days.filter((d) => !d.future).length;

  const letters = getLang() === 'zh' ? DAY_NAMES_ZH : DAY_NAMES;
  const arrowClass =
    'press flex size-11 items-center justify-center rounded-full text-emerald-strong hover:opacity-70 disabled:opacity-25 dark:text-emerald';

  return (
    <Section
      id="week"
      title={title}
      sub={`${shortDate(monday)} – ${shortDate(sunday)}`}
      action={
        <div className="-mr-3 flex lg:-ml-3">
          <button
            type="button"
            aria-label={t('Previous week')}
            disabled={back >= WEEKS_BACK}
            onClick={() => setBack((b) => b + 1)}
            className={arrowClass}
          >
            <Glyph name="chevronLeft" />
          </button>
          <button
            type="button"
            aria-label={t('Next week')}
            disabled={back === 0}
            onClick={() => setBack((b) => b - 1)}
            className={arrowClass}
          >
            <Glyph name="chevronRight" />
          </button>
        </div>
      }
    >
      <Card>
        {/* The chosen day, else the week's average. Tap a column to look closer. */}
        {!hide && (chosen ?? w.avgKcal) != null && (
          <p className="mb-2 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
            {chosen ? formatDateFull(chosen.date) : t('Average calories a day')}
            <span className="block text-navy dark:text-white">
              <span className="num text-[2rem] leading-tight font-semibold">
                {chosen
                  ? chosen.logged
                    ? fmtInt(chosen.kcal)
                    : '—'
                  : w.avgKcal !== null
                    ? fmtInt(w.avgKcal)
                    : '—'}
              </span>{' '}
              {t('kcal')}
            </span>
          </p>
        )}
        <p>
          {tn('You logged food on {days}', {
            days: (
              <strong>
                {t(elapsed === 1 ? '{n} of {total} day' : '{n} of {total} days', {
                  n: w.loggedDays,
                  total: elapsed,
                })}
              </strong>
            ),
          })}
          {back === 0 && streak > 1 && (
            <span className="text-slate-500 dark:text-slate-400">
              {' '}
              · {t('{n} days in a row', { n: streak })}
            </span>
          )}
        </p>

        <ul ref={chart} className="mt-4 grid grid-cols-7 gap-2 sm:gap-4">
          {days.map((d, i) => (
            <li key={d.date} className={`text-center text-xs ${d.future ? 'opacity-40' : ''}`}>
              <button
                type="button"
                disabled={d.future}
                aria-pressed={d.date === picked}
                onClick={() => setPicked((v) => (v === d.date ? null : d.date))}
                className={`press block w-full rounded-[10px] ${chosen && chosen.date !== d.date ? 'opacity-45' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="relative block h-32 overflow-hidden rounded-[8px] bg-slate-50 dark:bg-white/6"
                >
                  {d.logged && (
                    <span
                      className={`absolute inset-x-0 bottom-0 origin-bottom animate-grow rounded-[8px] ${!hide && offTarget(d.kcal, d.target) ? 'bg-over' : 'bg-emerald-500'}`}
                      style={{
                        height: hide ? '100%' : `${Math.max(4, (d.kcal / maxKcal) * 100)}%`,
                        animationDelay: `${i * 35}ms`,
                      }}
                    />
                  )}
                  {!hide && !d.future && d.target !== null && (
                    <span
                      className="absolute inset-x-0 h-0.5 bg-navy/60 dark:bg-white/70"
                      style={{ bottom: `${(d.target / maxKcal) * 100}%` }}
                    />
                  )}
                </span>
                <span
                  className={`mt-1.5 block ${d.date === today ? 'font-semibold' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  {letters[i]}
                </span>
                <span className="sr-only">
                  {d.logged
                    ? hide
                      ? t('Logged')
                      : `${fmtInt(d.kcal)} ${t('kcal')}`
                    : !d.future && t('not logged')}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {!hide && (
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-emerald-500" /> {t('On track')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-over" />
              {gaining ? t('Under target') : t('Over target')}
            </span>
            {targetLine !== null && (
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-navy/60 dark:bg-white/70" /> {t('target')}{' '}
                {fmtInt(targetLine)}
              </span>
            )}
          </p>
        )}
      </Card>

      {/* Plain-language summary */}
      {!hide && (
        <ul className={`${rowsClass} mt-3`}>
          <li className="flex justify-between gap-3 min-h-12 items-center py-2.5">
            <span>{t('Average protein a day')}</span>
            <span className="text-right font-semibold tabular-nums">
              {w.avgProteinG !== null ? `${fmtInt(w.avgProteinG)} g` : '—'}
              {w.targetProteinG !== null && (
                <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">
                  {t('target')} {w.targetProteinG} g
                </span>
              )}
            </span>
          </li>
          <li className="flex justify-between gap-3 min-h-12 items-center py-2.5">
            <span>{t('Weight change')}</span>
            <span className="text-right font-semibold tabular-nums">
              {w.weight ? (
                <>
                  {w.weight.change >= 0.05 ? '+' : w.weight.change <= -0.05 ? '−' : ''}
                  {fmt1(Math.abs(w.weight.change))} {t('kg')}
                  <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">
                    {fmt1(w.weight.first)} → {fmt1(w.weight.last)} {t('kg')}
                  </span>
                </>
              ) : (
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  {t('Weigh in twice in a week to see it')}
                </span>
              )}
            </span>
          </li>
        </ul>
      )}
    </Section>
  );
}
