import type { ReactNode } from 'react';
import { t } from '../lib/i18n';
import { Glyph } from './Icons';
import { cardTitleClass } from './ProgressParts';
import { Card } from './ui';

// Only the shape of a chart: no numbers and no dates, so nobody takes it for their own data.
const BARS = [52, 68, 45, 80, 60, 72, 56];

/** The grey shape of the chart that will stand here, drawn by `LineShape` or `BarShape`. */
export function LineShape() {
  return (
    <div
      aria-hidden="true"
      className="relative mt-4 min-h-30 flex-1 animate-fade border-b border-slate-300 dark:border-white/20"
    >
      <svg
        viewBox="0 0 320 120"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 size-full max-h-60"
      >
        <path
          d="M0 62C30 62 44 40 78 42s44 34 82 32 46-36 84-34 46 26 76 24V120H0Z"
          className="fill-slate-100 dark:fill-white/5"
        />
        <path
          d="M0 62C30 62 44 40 78 42s44 34 82 32 46-36 84-34 46 26 76 24"
          fill="none"
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
          className="stroke-slate-300 dark:stroke-white/20"
        />
      </svg>
    </div>
  );
}

export function BarShape() {
  return (
    <div
      aria-hidden="true"
      className="relative mt-4 flex min-h-38 flex-1 items-end justify-between gap-2 border-b border-slate-300 dark:border-white/20"
    >
      <span className="absolute inset-x-0 bottom-[86%] border-t border-dashed border-slate-300 dark:border-white/20" />
      {BARS.map((h, i) => (
        <span key={i} className="flex h-full max-w-9 flex-1 items-end justify-center">
          <span
            className="w-full max-w-6 origin-bottom animate-grow rounded-t-[6px] bg-slate-200/70 dark:bg-white/8"
            style={{ height: `${h}%`, animationDelay: `${i * 35}ms` }}
          />
        </span>
      ))}
    </div>
  );
}

/** One round mark for each day that is needed, ticked as the days are logged. */
export function DayMarks({
  done,
  of,
  className = 'mt-3.5 justify-center',
}: {
  done: number;
  of: number;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={t('{n} of {total} days', { n: done, total: of })}
      className={`flex items-center text-sm font-semibold tabular-nums ${className}`}
    >
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className="flex items-center">
          {i > 0 && (
            <span
              className={`h-0.5 w-7 ${i < done ? 'bg-action' : 'bg-slate-300 dark:bg-white/20'}`}
            />
          )}
          <span
            className={`flex size-7 items-center justify-center rounded-full ${i < done ? 'animate-pop bg-action text-white' : 'text-slate-500 ring-[1.5px] ring-slate-300 ring-inset dark:text-slate-400 dark:ring-white/20'}`}
          >
            {i < done ? <Glyph name="tick" className="size-4" strokeWidth={2.6} /> : i + 1}
          </span>
        </span>
      ))}
    </div>
  );
}

/** A chart's card before there is anything to draw: its shape, what it takes, and one button. */
export function EmptyChart({
  title,
  shape,
  text,
  children,
  className = '',
}: {
  title: string;
  shape: ReactNode;
  text: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`flex flex-col ${className}`}>
      <h2 className={cardTitleClass}>{title}</h2>
      {shape}
      <p className="mt-4 text-center text-[1.0625rem] font-semibold text-balance">{text}</p>
      {children}
    </Card>
  );
}
