import { trendOn } from '@fittrack/engine';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { DayCheck } from '../components/DayCheck';
import { Count } from '../components/Count';
import { Glyph } from '../components/Icons';
import { EditMeal } from '../components/MealRow';
import { MealCards } from '../components/MealCards';
import { MiniRing } from '../components/MiniRing';
import { MonthCalendar } from '../components/MonthCalendar';
import { WeekStrip } from '../components/WeekStrip';
import { WeightCard } from '../components/WeightCard';
import { Bar, Button, Card, mintClass, Notice, PageTitle, textLinkClass } from '../components/ui';
import { addTarget } from '../data/actions';
import type { MealItem } from '../data/types';
import { newId, update, useAppState } from '../data/store';
import { useToday } from '../lib/useToday';
import { dayFromUrl, formatDateFull, formatDay } from '../lib/dates';
import { fmtInt } from '../lib/format';
import { dayStatus, isCompleteDay } from '../logic/dayStatus';
import { calorieGap, MEAL_TYPES, mealsOn, sumNutrients } from '../logic/nutrition';
import {
  latestWeight,
  planForSaved,
  targetAdvice,
  targetFromPlan,
  targetOn,
  trendPoints,
} from '../logic/targets';
import { t } from '../lib/i18n';
import { useSlide } from '../lib/motion';

/**
 * One day: calories left and nutrients, the meals, then weight. It opens on today; the
 * week strip and the calendar lead to any earlier day.
 */
export function Today() {
  const s = useAppState();
  const today = useToday();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<MealItem | null>(null);
  const date = dayFromUrl(params.get('date'), today);
  const day = useSlide<HTMLDivElement>(date);
  const profile = s.profile;
  const target = targetOn(s.targets, today);
  if (!profile || !target) return null;

  const isToday = date === today;
  const go = (d: string) => {
    setParams(d === today ? {} : { date: d });
    setPicking(false);
  };
  const items = mealsOn(s.meals, date);
  const eaten = sumNutrients(items);
  const hide = profile.hideNumbers;
  const dayTarget = targetOn(s.targets, date);
  const gap = dayTarget ? calorieGap(profile.goal, eaten.kcal, dayTarget.caloriesKcal) : null;
  const advice = targetAdvice(s, today);
  const trend = trendOn(trendPoints(s.weights), today);

  const recompute = () => {
    // Numbers typed in by hand are not replaced without showing both first.
    if (target.manual) {
      void navigate('/me/targets', { state: { from: '/today' } });
      return;
    }
    const w = trend ?? latestWeight(s.weights)?.weightKg;
    if (w === undefined) return;
    const r = planForSaved(profile, w, today);
    if (!r.ok) return;
    const now = new Date().toISOString();
    update((x) =>
      addTarget(
        x,
        targetFromPlan(
          r.plan,
          { id: newId(), effectiveFrom: today, createdAt: now, reason: 'profile_change' },
          w,
        ),
      ),
    );
  };

  const loggedMeals = new Set(items.map((i) => i.meal)).size;
  // What the ring says: what is left, or by how much the day is over.
  const max = dayTarget?.caloriesKcal ?? 0;
  const LABEL = {
    room: t('left today'),
    over: t('over target'),
    need: t('still to eat'),
    reached: t('extra, target reached'),
  };
  const ring = hide
    ? {
        value: loggedMeals,
        label: t('of {n} meals logged', { n: MEAL_TYPES.length }),
        share: loggedMeals / MEAL_TYPES.length,
      }
    : {
        value: gap && isToday ? gap.kcal : eaten.kcal,
        label: gap && isToday ? LABEL[gap.state] : t('eaten'),
        share: max > 0 ? eaten.kcal / max : 0,
      };
  const macros = [
    [t('Protein'), eaten.proteinG, dayTarget?.proteinG, 'bg-protein'],
    [t('Carbs'), eaten.carbsG, dayTarget?.carbsG, 'bg-carbs'],
    [t('Fat'), eaten.fatG, dayTarget?.fatG, 'bg-fat'],
  ] as const;

  return (
    <div className="space-y-5">
      <PageTitle
        right={
          <button
            type="button"
            onClick={() => setPicking((v) => !v)}
            aria-expanded={picking}
            aria-label={t('Choose a date, now {v1}', { v1: formatDateFull(date) })}
            className="press -mr-2.5 flex size-11 items-center justify-center rounded-full hover:opacity-70"
          >
            <Glyph name="calendar" className="size-6" />
          </button>
        }
      >
        {formatDay(date, today)}
      </PageTitle>

      {picking && (
        <Card className="animate-pop">
          <MonthCalendar
            value={date}
            max={today}
            logged={new Set(s.meals.map((m) => m.date))}
            complete={new Set(s.meals.map((m) => m.date).filter((d) => isCompleteDay(s, d, today)))}
            onPick={go}
          />
        </Card>
      )}
      {!isToday && !picking && (
        <button type="button" className={`${textLinkClass} !my-0`} onClick={() => go(today)}>
          {t('Back to today')}
        </button>
      )}

      <WeekStrip s={s} date={date} today={today} onPick={go} />

      <div ref={day} className="space-y-7">
        {isToday && advice?.kind === 'suggest' && (
          <Notice title={t('A new target suggestion is ready')}>
            <p>{t('We worked it out from your food and weight logs.')}</p>
            <Button
              className="mt-3"
              onClick={() => void navigate('/progress#adjust', { state: { from: '/today' } })}
            >
              {t('See suggestion')}
            </Button>
          </Notice>
        )}
        {isToday && advice?.kind === 'recompute' && (
          <Notice
            title={
              hide ? t('Your body has changed') : t('Your weight trend has moved 2 kg or more')
            }
          >
            <p>{t('You can recalculate your daily target from your latest trend weight.')}</p>
            <Button className="mt-3" onClick={recompute}>
              {t('Recalculate target')}
            </Button>
          </Notice>
        )}
        {!isToday && dayStatus(s, date, today) === 'check' && (
          <DayCheck s={s} dates={[date]} today={today} hide={hide} />
        )}

        {/* Computers: the answer and the weight at the left, where they stay in view beside a long
            list of meals. Each card is as high as its content. Phones: answer, meals, weight. */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-5">
          <div className="contents lg:col-span-5 lg:block lg:space-y-5 lg:[@media(min-height:42rem)]:sticky lg:[@media(min-height:42rem)]:top-[calc(var(--bar)+1.25rem)]">
            <section aria-label={t('Nutrition')} className={`${mintClass} min-w-0`}>
              <div
                className={`flex items-center py-1 ${hide ? 'justify-center' : 'gap-6 max-[350px]:gap-4'}`}
              >
                <MiniRing
                  share={ring.share}
                  width={6}
                  stroke={gap?.state === 'over' ? 'stroke-over' : 'stroke-emerald-500'}
                  track="stroke-white dark:stroke-white/15"
                  className="size-40 shrink-0 max-[350px]:size-32"
                >
                  <span className="block max-w-28 text-center">
                    <Count
                      value={ring.value}
                      className="num block text-[2.5rem] leading-none font-bold max-[350px]:text-[1.875rem]"
                    />
                    <span className="mt-1 block text-xs leading-tight text-balance text-[#4b6356] dark:text-slate-300">
                      {!hide && `${t('kcal')} `}
                      {ring.label}
                    </span>
                  </span>
                </MiniRing>
                {!hide && (
                  <dl className="min-w-0 flex-1 space-y-3.5">
                    {macros.map(([name, value, goal, color]) => (
                      <div key={name}>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
                          <dt className="text-[#4b6356] dark:text-slate-300">{name}</dt>
                          <dd className="whitespace-nowrap tabular-nums">
                            <strong className="font-semibold">
                              <Count value={value} />
                            </strong>
                            {goal !== undefined && ` / ${fmtInt(goal)}`} g
                          </dd>
                        </div>
                        {goal !== undefined && (
                          <Bar
                            value={value}
                            max={goal}
                            color={color}
                            track="bg-white dark:bg-white/15"
                          />
                        )}
                      </div>
                    ))}
                  </dl>
                )}
              </div>
              {!hide && max > 0 && (
                <dl className="mt-3 flex justify-between gap-4 border-t border-[#1f4d39]/12 dark:border-white/15 pt-3 text-sm tabular-nums">
                  {(
                    [
                      ...(isToday ? [[t('Eaten'), eaten.kcal] as const] : []),
                      [t('Target'), max] as const,
                    ] as const
                  ).map(([name, kcal]) => (
                    <div key={name} className="flex items-baseline gap-2">
                      <dt className="text-[#4b6356] dark:text-slate-300">{name}</dt>
                      <dd className="font-semibold">
                        {fmtInt(kcal)} {t('kcal')}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
            <div className="order-last min-w-0">
              <WeightCard key={date} s={s} date={date} today={today} hide={hide} />
            </div>
          </div>
          <div className="min-w-0 lg:col-span-7">
            <MealCards
              meals={s.meals}
              date={date}
              hide={hide}
              onEdit={(item) => setEditing(item)}
            />
          </div>
        </div>
      </div>

      {editing && <EditMeal item={editing} hide={hide} onClose={() => setEditing(null)} />}
    </div>
  );
}
