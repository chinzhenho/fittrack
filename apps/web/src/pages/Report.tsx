import { foodName, mealName } from '../lib/foodNames';
import { addDays } from '@fittrack/engine';
import { useState } from 'react';
import { Logo } from '../components/Logo';
import { useToast } from '../components/Toast';
import { BackButton, Button, CheckList, PageTitle, Segmented } from '../components/ui';
import { getState, useAppState } from '../data/store';
import type { AppState, MealItem } from '../data/types';
import { useToday } from '../lib/useToday';
import { formatDateFull, shortDate } from '../lib/dates';
import { fmt1, fmtInt } from '../lib/format';
import { GOAL_LABELS } from '../lib/messages';
import { MEAL_LABELS, MEAL_TYPES, sumNutrients } from '../logic/nutrition';
import { startWeightKg, targetOn } from '../logic/targets';
import { datesBetween, weeklySummary } from '../logic/weekly';
import { getLang, t, tr } from '../lib/i18n';
import { isCompleteDay } from '../logic/dayStatus';

type Range = '30' | '90' | 'all';
const RANGE_LABELS: Record<Range, string> = tr({
  '30': 'Last 30 days',
  '90': 'Last 90 days',
  all: 'Everything',
});

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const dayLabel = (d: string) => {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number];
  const wd = new Date(y, m - 1, day).getDay();
  return getLang() === 'zh'
    ? `${shortDate(d)} ${DAY_NAMES_ZH[wd]}`
    : `${DAY_NAMES[wd]} ${shortDate(d)}`;
};

interface DayRow {
  date: string;
  logged: boolean;
  complete: boolean;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  target: number | null;
  weight: number | null;
}

function dayRows(s: AppState, start: string, end: string): DayRow[] {
  return datesBetween(start, end).map((date) => {
    const meals = s.meals.filter((m) => m.date === date);
    const n = sumNutrients(meals);
    const w = s.weights
      .filter((x) => x.date === date)
      .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt))[0];
    return {
      date,
      logged: meals.length > 0,
      complete: isCompleteDay(s, date),
      kcal: n.kcal,
      proteinG: n.proteinG,
      carbsG: n.carbsG,
      fatG: n.fatG,
      target: targetOn(s.targets, date)?.caloriesKcal ?? null,
      weight: w?.weightKg ?? null,
    };
  });
}

/** Calories each day as bars, with the target as a dashed line. */
function CaloriesChart({ rows, gaining }: { rows: DayRow[]; gaining: boolean }) {
  const W = 320;
  const H = 130;
  const pad = { l: 30, r: 4, t: 8, b: 16 };
  const max = Math.max(1, ...rows.map((r) => Math.max(r.kcal, r.target ?? 0))) * 1.1;
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const bw = (W - pad.l - pad.r) / rows.length;
  const target = rows.at(-1)?.target ?? null;
  const off = (r: DayRow) =>
    r.target !== null && (gaining ? r.kcal < r.target * 0.9 : r.kcal > r.target * 1.1);
  const ticks = [0, Math.round(max / 2 / 100) * 100, Math.round((max * 0.9) / 100) * 100];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Calories per day')}>
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={pad.l}
            x2={W - pad.r}
            y1={y(t)}
            y2={y(t)}
            stroke={t === 0 ? '#8e8e93' : '#e5e5ea'}
            strokeWidth="0.5"
          />
          <text x={pad.l - 3} y={y(t) + 3} fontSize="7" textAnchor="end" fill="#68686d">
            {fmtInt(t)}
          </text>
        </g>
      ))}
      {rows.map((r, i) =>
        r.logged ? (
          <rect
            key={r.date}
            x={pad.l + i * bw + bw * 0.15}
            y={y(r.kcal)}
            width={bw * 0.7}
            height={Math.max(0.5, y(0) - y(r.kcal))}
            rx={Math.min(2, bw * 0.2)}
            fill={off(r) ? '#d9780f' : '#4f9a45'}
          />
        ) : null,
      )}
      {target !== null && (
        <>
          <line
            x1={pad.l}
            x2={W - pad.r}
            y1={y(target)}
            y2={y(target)}
            stroke="#1d1d1f"
            strokeWidth="0.8"
            strokeDasharray="3 2"
          />
          <text x={W - pad.r} y={y(target) - 2} fontSize="7" textAnchor="end" fill="#1d1d1f">
            {t('target')} {fmtInt(target)}
          </text>
        </>
      )}
      <text x={pad.l} y={H - 4} fontSize="7" fill="#68686d">
        {shortDate(rows[0]!.date)}
      </text>
      <text x={W - pad.r} y={H - 4} fontSize="7" textAnchor="end" fill="#68686d">
        {shortDate(rows.at(-1)!.date)}
      </text>
    </svg>
  );
}

/** Weigh-ins joined by a line, with start and goal lines when they are close. */
function WeightChart({
  rows,
  startKg,
  goalKg,
}: {
  rows: DayRow[];
  startKg: number | null;
  goalKg: number | undefined;
}) {
  const W = 320;
  const H = 130;
  const pad = { l: 30, r: 4, t: 8, b: 16 };
  const pts = rows.map((r, i) => ({ i, w: r.weight })).filter((p) => p.w !== null) as {
    i: number;
    w: number;
  }[];
  if (pts.length === 0) {
    return (
      <p className="flex h-full min-h-24 items-center justify-center text-xs text-slate-500">
        {t('No weigh-ins in this period.')}
      </p>
    );
  }
  const values = pts.map((p) => p.w);
  if (startKg !== null) values.push(startKg);
  let lo = Math.floor(Math.min(...values) - 0.5);
  let hi = Math.ceil(Math.max(...values) + 0.5);
  const showGoal = goalKg !== undefined && goalKg >= lo - 3 && goalKg <= hi + 3;
  if (showGoal) {
    lo = Math.min(lo, Math.floor(goalKg - 0.5));
    hi = Math.max(hi, Math.ceil(goalKg + 0.5));
  }
  const x = (i: number) => pad.l + (i / Math.max(1, rows.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + ((hi - v) / (hi - lo)) * (H - pad.t - pad.b);
  const ref = (v: number, label: string, color: string) => (
    <g>
      <line
        x1={pad.l}
        x2={W - pad.r}
        y1={y(v)}
        y2={y(v)}
        stroke={color}
        strokeWidth="0.8"
        strokeDasharray="3 2"
      />
      <text x={pad.l + 2} y={y(v) - 2} fontSize="7" fill={color}>
        {label} {v.toFixed(1)}
      </text>
    </g>
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Weight')}>
      {[lo, (lo + hi) / 2, hi].map((t) => (
        <g key={t}>
          <line
            x1={pad.l}
            x2={W - pad.r}
            y1={y(t)}
            y2={y(t)}
            stroke={t === lo ? '#8e8e93' : '#e5e5ea'}
            strokeWidth="0.5"
          />
          <text x={pad.l - 3} y={y(t) + 3} fontSize="7" textAnchor="end" fill="#68686d">
            {t.toFixed(1)}
          </text>
        </g>
      ))}
      {startKg !== null && ref(startKg, t('Start'), '#68686d')}
      {showGoal && ref(goalKg, t('Goal'), '#4f9a45')}
      <path
        d={pts.map((p, k) => `${k ? 'L' : 'M'}${x(p.i).toFixed(1)} ${y(p.w).toFixed(1)}`).join(' ')}
        fill="none"
        stroke="#4f9a45"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {pts.map((p) => (
        <circle
          key={p.i}
          cx={x(p.i)}
          cy={y(p.w)}
          r="1.8"
          fill="#fff"
          stroke="#4f9a45"
          strokeWidth="1"
        />
      ))}
      <text x={pad.l} y={H - 4} fontSize="7" fill="#68686d">
        {shortDate(rows[0]!.date)}
      </text>
      <text x={W - pad.r} y={H - 4} fontSize="7" textAnchor="end" fill="#68686d">
        {shortDate(rows.at(-1)!.date)}
      </text>
    </svg>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string | undefined }) {
  return (
    <div className="border-t border-slate-200 pt-2.5">
      <p className="text-xs print:text-[8.5px] text-slate-500">{label}</p>
      <p className="text-xl leading-tight font-semibold tabular-nums print:text-base">{value}</p>
      {note && <p className="text-xs print:text-[8.5px] text-slate-500">{note}</p>}
    </div>
  );
}

/** A table value; phones leave the unit out so all six columns fit. */
function Unit({ v, u }: { v: string; u: string }) {
  return (
    <>
      {v}
      <span className="hidden sm:inline print:inline"> {u}</span>
    </>
  );
}

/**
 * A one-page report (for 30 days) with charts, laid out for printing. "Save as PDF" opens
 * the browser's print dialog, where every phone and computer can save it as a PDF; this
 * keeps Chinese and other characters intact without bundling fonts.
 */
export function Report() {
  const s = useAppState();
  const toast = useToast();
  const today = useToday();
  const [range, setRange] = useState<Range>('30');
  const [details, setDetails] = useState(false);
  const profile = s.profile;
  if (!profile) return null;

  const first = [...s.meals.map((m) => m.date), ...s.weights.map((w) => w.date)].sort()[0];
  const start = range === 'all' ? (first ?? today) : addDays(today, -(Number(range) - 1));
  const summary = weeklySummary(s, start, today, today);
  const target = targetOn(s.targets, today);
  const rows = dayRows(s, start, today);
  // Today is not over: it counts only when nothing else is logged.
  const past = rows.filter((r) => r.logged && r.date !== today);
  const logged = past.length ? past : rows.filter((r) => r.logged);
  const avg = (k: 'carbsG' | 'fatG') =>
    logged.length ? logged.reduce((t, r) => t + r[k], 0) / logged.length : null;
  const gaining = profile.goal === 'muscle_gain' || profile.goal === 'weight_gain';
  const onTrack = logged.filter(
    (r) => r.target !== null && !(gaining ? r.kcal < r.target * 0.9 : r.kcal > r.target * 1.1),
  ).length;
  const byDay = new Map<string, MealItem[]>();
  for (const m of s.meals.filter((x) => x.date >= start && x.date <= today)) {
    byDay.set(m.date, [...(byDay.get(m.date) ?? []), m]);
  }
  const foodDays = [...byDay.keys()].sort();

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eathealthee-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ text: t('Data file download started') });
  };

  const macros: { label: string; avg: number | null; target: number | undefined; color: string }[] =
    [
      { label: t('Protein'), avg: summary.avgProteinG, target: target?.proteinG, color: '#4f9a45' },
      { label: t('Carbs'), avg: avg('carbsG'), target: target?.carbsG, color: '#4b8fd8' },
      { label: t('Fat'), avg: avg('fatG'), target: target?.fatG, color: '#e8963f' },
    ];
  const th = 'px-0.5 py-1 sm:px-1 font-semibold text-slate-500 print:py-0.5';
  const td = 'px-0.5 py-1 whitespace-nowrap sm:px-1 print:py-[1px]';

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 pb-10 sm:px-6 lg:max-w-5xl lg:px-8 lg:pt-6 print:max-w-none print:p-0 print:text-black">
      <div className="space-y-4 print:hidden">
        <div className="space-y-5">
          <PageTitle
            back={<BackButton fallback="/me/data" />}
            sub={t(
              '30 days fit on one page. Tap Save as PDF, then choose "Save as PDF" (on iPhone: tap Share, then Save to Files).',
            )}
          >
            {t('Your report')}
          </PageTitle>
          <Segmented
            label={t('Period')}
            value={range}
            onChange={setRange}
            options={(Object.keys(RANGE_LABELS) as Range[]).map((r) => ({
              value: r,
              label: RANGE_LABELS[r],
            }))}
          />
          <CheckList
            label={t('Extra pages')}
            options={[
              {
                key: 'details',
                label: t('Include each food I ate'),
                sub: t('Adds a food list after the summary page'),
                checked: details,
              },
            ]}
            onToggle={(_, v) => setDetails(v)}
          />
          <Button className="min-h-12 w-full text-[1.0625rem]" onClick={() => window.print()}>
            {t('Save as PDF')}
          </Button>
        </div>
      </div>

      {/* The printable report: page 1 is a one-page summary for 30 days. It is a sheet of
          paper, so it stays white in dark mode and looks the same on screen and in print. */}
      <article className="space-y-4 border border-slate-300 bg-white p-4 text-[0.8125rem] sm:p-8 print:border-0 text-navy print:space-y-3 print:rounded-none print:p-0 print:text-[9.5px]">
        <header className="flex items-center justify-between gap-3 pb-1">
          <div className="flex items-center gap-2">
            <Logo className="size-8 print:size-7" />
            <div>
              <p className="text-base leading-tight font-semibold">{t('EatHealthee report')}</p>
              <p className="text-xs text-slate-500">
                {profile.nickname ? `${profile.nickname} · ` : ''}
                {formatDateFull(start)} – {formatDateFull(today)}
              </p>
            </div>
          </div>
          <p className="text-right text-xs text-slate-500">
            {GOAL_LABELS[profile.goal]}
            {target && (
              <>
                <br />
                {t('Target')} {fmtInt(target.caloriesKcal)} {t('kcal/day')}
              </>
            )}
          </p>
        </header>

        <section className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4 print:grid-cols-4 print:gap-x-4">
          <Tile
            label={t('Days with food logged')}
            value={`${summary.loggedDays} / ${summary.dayCount}`}
            note={t('{n} complete', { n: summary.completeDays })}
          />
          <Tile
            label={t('Average calories')}
            value={summary.avgKcal !== null ? `${fmtInt(summary.avgKcal)} kcal` : '—'}
            note={
              logged.length
                ? t('{n} of {total} days on track', { n: onTrack, total: logged.length })
                : t('no food logged')
            }
          />
          <Tile
            label={t('Average protein')}
            value={summary.avgProteinG !== null ? `${fmtInt(summary.avgProteinG)} g` : '—'}
            note={target ? t('target {g} g', { g: target.proteinG }) : undefined}
          />
          <Tile
            label={t('Weight change')}
            value={
              summary.weight
                ? `${summary.weight.change >= 0.05 ? '+' : ''}${fmt1(summary.weight.change)} kg`
                : '—'
            }
            note={
              summary.weight
                ? `${fmt1(summary.weight.first)} → ${fmt1(summary.weight.last)} kg`
                : t('needs 2 weigh-ins')
            }
          />
        </section>

        <section className="grid gap-3 sm:grid-cols-2 print:grid-cols-2">
          <div className="break-inside-avoid">
            <p className="mb-1 font-semibold">{t('Calories per day')}</p>
            <CaloriesChart rows={rows} gaining={gaining} />
            <p className="mt-0.5 flex gap-3 text-xs print:text-[8.5px] text-slate-500">
              <span>
                <span className="mr-1 inline-block size-2 rounded-sm bg-[#4f9a45]" />
                {t('On track')}
              </span>
              <span>
                <span className="mr-1 inline-block size-2 rounded-sm bg-[#d9780f]" />
                {gaining ? t('More than 10% under target') : t('More than 10% over target')}
              </span>
            </p>
          </div>
          <div className="break-inside-avoid">
            <p className="mb-1 font-semibold">{t('Weight')}</p>
            <WeightChart rows={rows} startKg={startWeightKg(s)} goalKg={profile.targetWeightKg} />
          </div>
        </section>

        <section className="break-inside-avoid">
          <p className="mb-1 font-semibold">{t('Average a day vs target')}</p>
          <div className="grid gap-3 sm:grid-cols-3 print:grid-cols-3">
            {macros.map((m) => (
              <div key={m.label}>
                <p className="flex justify-between text-xs">
                  <span>{m.label}</span>
                  <span className="font-semibold">
                    {m.avg !== null ? `${fmtInt(m.avg)} g` : '—'}
                    {m.target !== undefined && (
                      <span className="font-normal text-slate-500"> / {m.target} g</span>
                    )}
                  </span>
                </p>
                <div className="mt-1 h-1.5 rounded-full bg-slate-100 print:border print:border-slate-200">
                  <div
                    className="h-full rounded-full"
                    style={{
                      background: m.color,
                      width: `${m.avg !== null && m.target ? Math.min(100, (m.avg / m.target) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <p className="mb-1 font-semibold">{t('Day by day')}</p>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse text-xs tabular-nums sm:text-[0.8125rem] print:text-[9.5px]">
              <thead>
                <tr className="border-b border-slate-300 text-xs print:text-[8.5px]">
                  <th className={`${th} text-left`}>{t('Date')}</th>
                  <th className={`${th} text-right`}>{t('kcal')}</th>
                  <th className={`${th} text-right`}>{t('Protein')}</th>
                  <th className={`${th} text-right`}>{t('Carbs')}</th>
                  <th className={`${th} text-right`}>{t('Fat')}</th>
                  <th className={`${th} text-right`}>{t('Weight')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.date}
                    className={`border-b border-slate-200 ${r.logged ? '' : 'text-slate-500'}`}
                  >
                    <td className={`${td} text-left whitespace-nowrap`}>{dayLabel(r.date)}</td>
                    <td className={`${td} text-right font-semibold`}>
                      {r.logged ? fmtInt(r.kcal) : '—'}
                      {r.complete && <span className="ml-0.5 text-emerald-strong">✓</span>}
                    </td>
                    <td className={`${td} text-right`}>
                      {r.logged && <Unit v={fmtInt(r.proteinG)} u="g" />}
                    </td>
                    <td className={`${td} text-right`}>
                      {r.logged && <Unit v={fmtInt(r.carbsG)} u="g" />}
                    </td>
                    <td className={`${td} text-right`}>
                      {r.logged && <Unit v={fmtInt(r.fatG)} u="g" />}
                    </td>
                    <td className={`${td} text-right`}>
                      {r.weight !== null ? t('{v1} kg', { v1: fmt1(r.weight) }) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1 text-xs print:text-[8.5px] text-slate-500">
            {t(
              '✓ = a fully logged day. Averages only count days with food logged. Calories and nutrients are estimates and not medical advice.',
            )}
          </p>
        </section>

        {details && (
          <section className="space-y-3 print:break-before-page">
            <p className="font-semibold">{t('Food you ate')}</p>
            {foodDays.length === 0 ? (
              <p className="text-slate-500">{t('No food logged in this period.')}</p>
            ) : (
              foodDays.map((d) => {
                const items = MEAL_TYPES.flatMap((m) => byDay.get(d)!.filter((i) => i.meal === m));
                return (
                  <div key={d} className="break-inside-avoid">
                    <p className="flex justify-between border-b border-slate-200 font-semibold">
                      <span>{dayLabel(d)}</span>
                      <span>
                        {fmtInt(sumNutrients(items).kcal)} {t('kcal')}
                      </span>
                    </p>
                    <table className="w-full tabular-nums">
                      <tbody>
                        {items.map((i) => (
                          <tr key={i.id} className="border-b border-slate-200">
                            <td className="w-20 py-0.5 pr-2 text-slate-500">
                              {i.label ? mealName(i.label) : MEAL_LABELS[i.meal]}
                            </td>
                            <td className="py-0.5 pr-2">{foodName(i)}</td>
                            <td className="py-0.5 pr-2 text-right whitespace-nowrap">
                              {fmtInt(i.grams)} g
                            </td>
                            <td className="py-0.5 text-right whitespace-nowrap">
                              {fmtInt(i.nutrients.kcal)} {t('kcal')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })
            )}
          </section>
        )}
      </article>

      <div className="pb-6 text-center print:hidden">
        <button
          type="button"
          onClick={downloadJson}
          className="text-sm text-emerald-strong hover:opacity-70 dark:text-emerald"
        >
          {t('Download the raw data file instead (JSON, for backups)')}
        </button>
      </div>
    </div>
  );
}
