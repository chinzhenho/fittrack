import { addDays, daysBetween } from '@fittrack/engine';
import type { TrendPoint } from '@fittrack/engine';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { dateMarks } from '../lib/dateMarks';
import { localToday, pastDate, shortDate, weekday } from '../lib/dates';
import { fmt1 } from '../lib/format';
import { t } from '../lib/i18n';
import { LineShape } from './EmptyChart';

const md = (d: string) => shortDate(d);

type Pt = readonly [number, number];
const n1 = (v: number) => v.toFixed(1);

/** A soft curve through every point that never swings above or below them (monotone cubic). */
function curve(p: readonly Pt[]): string {
  if (p.length === 0) return '';
  const slope = p.slice(1).map((q, i) => (q[1] - p[i]![1]) / Math.max(0.01, q[0] - p[i]![0]));
  const at = p.map((_, i) => {
    const [a, b] = [slope[i - 1], slope[i]];
    if (a === undefined || b === undefined) return a ?? b ?? 0;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return p
    .map(([x, y], i) => {
      if (i === 0) return `M${n1(x)} ${n1(y)}`;
      const [x0, y0] = p[i - 1]!;
      const h = (x - x0) / 3;
      return `C${n1(x0 + h)} ${n1(y0 + at[i - 1]! * h)} ${n1(x - h)} ${n1(y - at[i]! * h)} ${n1(x)} ${n1(y)}`;
    })
    .join(' ');
}

/** The same curve closed down to the ground, for the wash below it. */
const under = (p: readonly Pt[], ground: number) =>
  p.length < 2 ? '' : `${curve(p)} L${n1(p.at(-1)![0])} ${ground} L${n1(p[0]![0])} ${ground} Z`;

function Wash({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" className="[stop-color:var(--line)]" stopOpacity="0.2" />
      <stop offset="1" className="[stop-color:var(--line)]" stopOpacity="0" />
    </linearGradient>
  );
}

function useWidth<T extends HTMLElement>(least = 240) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(320);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => {
      if (e) setWidth(Math.max(least, Math.round(e.contentRect.width)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [least]);
  return [ref, width] as const;
}

/** Longer than this without a weigh-in is shown as a gap. */
const GAP_DAYS = 14;

/**
 * Weigh-ins joined by one soft curve over a pale green wash, with the goal as a dashed line.
 * Drawn at the real pixel width so text stays the same size on phones and desktops. A tap on a point shows its value.
 */
export function WeightChart({
  points,
  end,
  days,
  goalKg,
}: {
  points: TrendPoint[];
  end: string;
  days: number;
  goalKg?: number | undefined;
}) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [selected, setSelected] = useState<string | null>(null);
  const hovering = useRef(false);
  const start = addDays(end, -(days - 1));
  const inRange = points.filter((p) => p.date >= start && p.date <= end);
  if (inRange.length === 0) {
    return (
      <div ref={ref}>
        <LineShape />
        <p className="mt-3 text-center text-sm text-slate-600 dark:text-slate-300">
          {days <= 7
            ? t('No weigh-ins this week yet')
            : t('No weigh-ins in this period. Try a longer range.')}
        </p>
      </div>
    );
  }
  const values = inRange.map((p) => p.weightKg);
  const [min, max] = [Math.min(...values), Math.max(...values)];
  // The scale stays close to the weights; a few hundred grams should still not look like a cliff.
  const room = Math.max(0, 1.2 - (max - min)) / 2;
  let [from, to] = [min - room, max + room];
  // The goal gets its line when the weights keep at least a third of the height beside it.
  const all = goalKg === undefined ? 0 : Math.max(to, goalKg) - Math.min(from, goalKg);
  const showGoal = goalKg !== undefined && to - from >= all / 3;
  if (showGoal) [from, to] = [Math.min(from, goalKg), Math.max(to, goalKg)];
  const gap = [0.5, 1, 2, 5, 10, 20].find((n) => (to - from) / n <= 3.5) ?? 50;
  const lo = Math.floor((from - gap * 0.15) / gap) * gap;
  const hi = Math.max(to + gap * 0.15, lo + gap);
  const H = W > 480 ? 280 : 240;
  const week = days <= 7;
  const pad = { l: week ? 54 : 36, r: showGoal ? 62 : week ? 24 : 14, t: 12, b: 30 };
  const x = (d: string) =>
    pad.l + (daysBetween(start, d) / Math.max(1, days - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + ((hi - v) / (hi - lo)) * (H - pad.t - pad.b);
  // Dates along the bottom: the days of a week, or the first day, the last and a few between.
  const wide = W - pad.l - pad.r;
  const today = localToday();
  // A start long ago is written with its year and needs more room.
  const each = pastDate(start, today) === md(start) ? 76 : 120;
  const xTicks = dateMarks(days, week ? (wide / 6 < 32 ? 4 : 7) : Math.min(5, wide / each + 1)).map(
    (n) => addDays(start, n),
  );
  const pt = (p: TrendPoint): Pt => [x(p.date), y(p.weightKg)];
  const point = (p: TrendPoint) => pt(p).map(n1).join(' ');
  // The line comes in from the weigh-in before the period, cut off at the left edge.
  const before = points.filter((p) => p.date < start).at(-1);
  const lead = before && daysBetween(before.date, inRange[0]!.date) <= GAP_DAYS ? [before] : [];
  const isGap = (i: number) => daysBetween(inRange[i - 1]!.date, inRange[i]!.date) > GAP_DAYS;
  // The wash under each run of weigh-ins; nothing is filled where nothing was measured.
  const runs: TrendPoint[][] = [];
  inRange.forEach((p, i) => {
    if (i && !isGap(i)) runs.at(-1)!.push(p);
    else runs.push(i ? [p] : [...lead, p]);
  });
  const weighLine = runs.map((run) => curve(run.map(pt))).join(' ');
  const ground = H - pad.b;
  const wash = runs.map((run) => under(run.map(pt), ground)).join(' ');
  const gaps = inRange
    .map((p, i) => (i && isGap(i) ? `M${point(inRange[i - 1]!)} L${point(p)}` : ''))
    .join(' ')
    .trim();
  // The newest weigh-in stands out; with many, it is the only one with a dot.
  const newest = inRange.at(-1);
  const dot = (p: TrendPoint) => (p === newest ? 5.5 : inRange.length > 12 ? 0 : 3.5);
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += gap) ticks.push(Math.round(v * 10) / 10);
  const sel = inRange.find((p) => p.date === selected);
  /** The weigh-in nearest to a finger or the mouse, so nobody has to hit a small dot. */
  const nearest = (e: MouseEvent<SVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    return inRange.reduce((a, b) => (Math.abs(x(b.date) - px) < Math.abs(x(a.date) - px) ? b : a))
      .date;
  };
  return (
    <div ref={ref}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={t('Weight chart')}
        className="cursor-pointer touch-pan-y"
        onClick={(e) => {
          const date = nearest(e);
          setSelected((v) => (v === date && !hovering.current ? null : date));
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse') return;
          hovering.current = true;
          setSelected(nearest(e));
        }}
        onPointerLeave={() => {
          if (hovering.current) setSelected(null);
          hovering.current = false;
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={36}
              x2={W - pad.r + (week ? 18 : 6)}
              y1={y(t)}
              y2={y(t)}
              className={
                t === ticks[0]
                  ? 'stroke-black/20 dark:stroke-white/25'
                  : 'stroke-black/6 dark:stroke-white/10'
              }
              strokeWidth="1"
            />
            <text
              x={28}
              y={y(t) + 4}
              textAnchor="end"
              fontSize="11"
              className="fill-slate-500 dark:fill-slate-400"
            >
              {fmt1(t)}
            </text>
          </g>
        ))}
        {showGoal && (
          <g>
            <line
              x1={36}
              x2={W - pad.r + (week ? 18 : 6)}
              y1={y(goalKg)}
              y2={y(goalKg)}
              strokeDasharray="3 4"
              strokeWidth="1"
              className="stroke-slate-400"
            />
            <text
              x={W}
              y={y(goalKg) - 3}
              textAnchor="end"
              fontSize="12"
              className="fill-slate-600 dark:fill-slate-300"
            >
              {t('Target')}
              <tspan x={W} dy="15" fontWeight="600" className="fill-navy dark:fill-white">
                {fmt1(goalKg)} {t('kg')}
              </tspan>
            </text>
          </g>
        )}
        <defs>
          <clipPath id="weight-plot">
            <rect x={36} y={0} width={W} height={H} />
          </clipPath>
          <Wash id="weight-wash" />
        </defs>
        <path
          d={wash}
          fill="url(#weight-wash)"
          clipPath="url(#weight-plot)"
          className="animate-fade"
        />
        {/* Weeks without a weigh-in are dashed: nothing was measured there. */}
        {gaps && (
          <path
            d={gaps}
            fill="none"
            strokeWidth="2"
            strokeDasharray="1 6"
            className="animate-fade stroke-line/60"
            strokeLinecap="round"
          />
        )}
        <path
          d={weighLine}
          clipPath="url(#weight-plot)"
          fill="none"
          strokeWidth="2.25"
          className="animate-fade stroke-line"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {sel && (
          <line
            x1={x(sel.date)}
            x2={x(sel.date)}
            y1={pad.t}
            y2={H - pad.b}
            className="stroke-black/25 dark:stroke-white/30"
            strokeWidth="1"
          />
        )}
        {inRange.map((p) => (
          <g
            key={p.date}
            role="button"
            tabIndex={0}
            aria-label={t('{v1}: {v2} kg', {
              v1: md(p.date),
              v2: p.weightKg.toFixed(1),
            })}
            className="outline-none"
            onKeyDown={(e) => e.key === 'Enter' && setSelected(p.date)}
            onFocus={(e) => e.currentTarget.matches(':focus-visible') && setSelected(p.date)}
            onBlur={() => setSelected(null)}
          >
            <circle cx={x(p.date)} cy={y(p.weightKg)} r="12" fill="transparent" />
            <circle
              cx={x(p.date)}
              cy={y(p.weightKg)}
              r={selected === p.date ? 6.5 : dot(p)}
              className={`stroke-[var(--card)] ${p === newest ? 'fill-now' : 'fill-line'}`}
              strokeWidth="2"
            />
          </g>
        ))}
        {sel &&
          (() => {
            const day = pastDate(sel.date, today);
            const bw = day === md(sel.date) ? 124 : 168;
            const bx = Math.min(Math.max(x(sel.date) - bw / 2, pad.l), W - pad.r - bw);
            const by = y(sel.weightKg) > 50 ? y(sel.weightKg) - 40 : y(sel.weightKg) + 14;
            return (
              <g pointerEvents="none">
                <rect
                  x={bx}
                  y={by}
                  width={bw}
                  height="28"
                  rx="10"
                  className="fill-navy dark:fill-white"
                  opacity="0.92"
                />
                <text
                  x={bx + bw / 2}
                  textAnchor="middle"
                  y={by + 18}
                  fontSize="12"
                  fontWeight="700"
                  className="fill-white dark:fill-slate-900"
                >
                  {day} · {sel.weightKg.toFixed(1)} {t('kg')}
                </text>
              </g>
            );
          })()}
        {xTicks.map((d) => {
          const tx = x(d);
          const anchor = week
            ? 'middle'
            : tx > W - pad.r - 24
              ? 'end'
              : tx < pad.l + 24
                ? 'start'
                : 'middle';
          return (
            <text
              key={d}
              x={tx}
              y={H - 8}
              fontSize="12"
              fontWeight={d === today ? 600 : 400}
              textAnchor={anchor}
              className="fill-slate-600 dark:fill-slate-300"
            >
              {week
                ? weekday(d)
                : d === today
                  ? t('Today')
                  : d === start
                    ? pastDate(d, today)
                    : md(d)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

/** The weigh-ins of the seven days up to `end`, small: a dot for each, the last day's larger. */
export function WeekChart({
  points,
  end,
  label,
}: {
  points: { date: string; weightKg: number }[];
  end: string;
  label: string;
}) {
  const [ref, W] = useWidth<HTMLDivElement>(96);
  const [selected, setSelected] = useState<string | null>(null);
  const [H, edge, foot] = [72, 7, 1];
  const kgs = points.map((p) => p.weightKg);
  const lo = Math.min(...kgs);
  // A change of a few hundred grams should not look like a cliff.
  const span = Math.max(1, Math.max(...kgs) - lo);
  const spare = (span - (Math.max(...kgs) - lo)) / 2;
  const pt = (p: { date: string; weightKg: number }): Pt => [
    edge + ((6 - daysBetween(p.date, end)) / 6) * (W - 2 * edge),
    H - 16 - ((p.weightKg - lo + spare) / span) * (H - 16 - edge),
  ];
  const line = points.map(pt);
  const sel = points.find((p) => p.date === selected);
  const pick = (e: MouseEvent<HTMLElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    return points.reduce((a, b) => (Math.abs(pt(b)[0] - px) < Math.abs(pt(a)[0] - px) ? b : a))
      .date;
  };
  return (
    <div
      ref={ref}
      className="relative cursor-pointer touch-pan-y"
      onClick={(e) => setSelected(pick(e))}
      onPointerMove={(e) => e.pointerType === 'mouse' && setSelected(pick(e))}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setSelected(null)}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <defs>
          <Wash id="week-wash" />
        </defs>
        <path d={under(line, H - foot)} fill="url(#week-wash)" />
        <line
          x1="0"
          x2={W}
          y1={H - foot / 2}
          y2={H - foot / 2}
          className="stroke-black/15 dark:stroke-white/20"
        />
        <path
          d={curve(line)}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          className="stroke-line"
        />
        {points.map((p) => {
          const [cx, cy] = pt(p);
          const last = p.date === end;
          return (
            <circle
              key={p.date}
              cx={cx}
              cy={cy}
              r={(last ? 5 : 3.5) + (p === sel ? 1 : 0)}
              strokeWidth="1.5"
              className={`stroke-[var(--card)] ${last ? 'fill-now' : 'fill-line'}`}
            />
          );
        })}
      </svg>
      {sel && (
        <span
          role="status"
          className="pointer-events-none absolute z-1 -translate-x-1/2 -translate-y-full rounded-lg bg-navy px-2 py-1 text-xs font-semibold whitespace-nowrap text-white tabular-nums dark:bg-white dark:text-slate-900"
          style={{ left: Math.min(Math.max(pt(sel)[0], 56), W - 56), top: pt(sel)[1] - 9 }}
        >
          {md(sel.date)} · {fmt1(sel.weightKg)} {t('kg')}
        </span>
      )}
    </div>
  );
}
