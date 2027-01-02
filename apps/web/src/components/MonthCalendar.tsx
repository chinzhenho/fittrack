import { addDays } from '@fittrack/engine';
import { useEffect, useRef, useState } from 'react';
import { longDate, monthNames, shortDate } from '../lib/dates';
import { getLang, t, tr } from '../lib/i18n';
import { Glyph } from './Icons';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const WEEKDAYS_ZH = ['一', '二', '三', '四', '五', '六', '日'];
const MONTHS = tr([
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]);

/** Monday-first weekday index (0..6) of a YYYY-MM-DD date. */
function weekdayMon(date: string): number {
  return (new Date(`${date}T00:00:00`).getDay() + 6) % 7;
}

function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

function shiftMonth(first: string, delta: number): string {
  const y = Number(first.slice(0, 4));
  const m = Number(first.slice(5, 7)) - 1 + delta;
  const d = new Date(Date.UTC(y, m, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

/**
 * Month grid for picking a day. Days with records get a dot, fully recorded days a
 * short bar; days after `max` cannot be picked. With `oldest` the title opens a list of years,
 * then months, so a birth date is three taps away; without a value the years come first.
 * Without `oldest` (the diary) the title opens years and months together, months with records
 * have a dot, and "Today" leads back.
 */
export function MonthCalendar({
  value,
  max,
  logged,
  complete: completeDays,
  oldest,
  onPick,
}: {
  value: string;
  max: string;
  logged?: Set<string>;
  /** Without it the calendar has no complete days and no legend. */
  complete?: Set<string>;
  /** First year that can be chosen. */
  oldest?: number;
  onPick: (date: string) => void;
}) {
  const complete = completeDays ?? new Set<string>();
  const [first, setFirst] = useState(() => monthStart(value || max));
  const [view, setView] = useState<'year' | 'month' | 'day'>(oldest && !value ? 'year' : 'day');
  const year = first.slice(0, 4);
  const lead = weekdayMon(first);
  const days: string[] = [];
  for (let d = first; d.slice(0, 7) === first.slice(0, 7); d = addDays(d, 1)) days.push(d);
  const canNext = shiftMonth(first, 1) <= max;
  const canPrevious = !oldest || shiftMonth(first, -1) >= `${oldest}-01-01`;
  const title =
    getLang() === 'zh'
      ? `${first.slice(0, 4)}年${Number(first.slice(5, 7))}月`
      : `${MONTHS[Number(first.slice(5, 7)) - 1]} ${first.slice(0, 4)}`;

  const shortTitle =
    getLang() === 'zh' ? title : `${monthNames()[Number(first.slice(5, 7)) - 1]} ${year}`;
  const months = new Set([...(logged ?? []), ...complete].map((d) => d.slice(0, 7)));
  // The diary's years: back to the first record, and at least five to choose from.
  const newest = Number(max.slice(0, 4));
  const earliest = Math.min(newest - 4, ...[...months].map((m) => Number(m.slice(0, 4))));
  const away = value !== max || first !== monthStart(max);
  const arrow =
    'press size-11 items-center justify-center rounded-full text-emerald-strong hover:bg-slate-100 disabled:opacity-30 dark:text-emerald dark:hover:bg-white/8';

  return (
    <div className="mx-auto max-w-sm">
      {!oldest && (
        <div className="mb-3 flex items-center">
          <button
            type="button"
            aria-expanded={view === 'month'}
            onClick={() => setView((v) => (v === 'month' ? 'day' : 'month'))}
            className="press mr-auto flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold hover:bg-slate-100 dark:hover:bg-white/8"
          >
            <span aria-live="polite" className="whitespace-nowrap">
              <span className="max-[359px]:hidden">{title}</span>
              <span className="min-[360px]:hidden">{shortTitle}</span>
            </span>
            <Glyph
              name="chevronDown"
              className={`size-4 text-emerald-strong transition-transform dark:text-emerald ${view === 'month' ? 'rotate-180' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={() => {
              setFirst(monthStart(max));
              setView('day');
              if (value !== max) onPick(max);
            }}
            className={`press min-h-11 rounded-full px-3 text-[0.9375rem] font-semibold text-emerald-strong hover:bg-slate-100 dark:text-emerald dark:hover:bg-white/8 ${away ? '' : 'invisible'}`}
          >
            {t('Today')}
          </button>
          <button
            type="button"
            aria-label={t('Previous month')}
            onClick={() => setFirst(shiftMonth(first, -1))}
            className={`${arrow} ${view === 'day' ? 'flex' : 'hidden'}`}
          >
            <Glyph name="chevronLeft" />
          </button>
          <button
            type="button"
            aria-label={t('Next month')}
            disabled={!canNext}
            onClick={() => setFirst(shiftMonth(first, 1))}
            className={`${arrow} ${view === 'day' ? 'flex' : 'hidden'}`}
          >
            <Glyph name="chevronRight" />
          </button>
        </div>
      )}
      {oldest && (
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            aria-label={t('Previous month')}
            disabled={!canPrevious}
            onClick={() => setFirst(shiftMonth(first, -1))}
            className={`press flex size-11 items-center justify-center rounded-full text-emerald-strong hover:opacity-60 disabled:opacity-30 dark:text-emerald ${view === 'day' ? '' : 'invisible'}`}
          >
            <Glyph name="chevronLeft" />
          </button>
          <button
            type="button"
            aria-expanded={view === 'year'}
            onClick={() => setView((v) => (v === 'year' ? 'day' : 'year'))}
            className="press flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold hover:bg-slate-100 dark:hover:bg-white/8"
          >
            {view === 'day' ? title : view === 'month' ? yearName(year) : t('Choose the year')}
            <Glyph
              name="chevronDown"
              className={`size-4 text-emerald-strong transition-transform dark:text-emerald ${view === 'year' ? 'rotate-180' : ''}`}
            />
          </button>
          <button
            type="button"
            aria-label={t('Next month')}
            disabled={!canNext}
            onClick={() => setFirst(shiftMonth(first, 1))}
            className={`press flex size-11 items-center justify-center rounded-full text-emerald-strong hover:opacity-60 disabled:opacity-30 dark:text-emerald ${view === 'day' ? '' : 'invisible'}`}
          >
            <Glyph name="chevronRight" />
          </button>
        </div>
      )}
      {oldest && view === 'year' && (
        <Years
          oldest={oldest}
          newest={Number(max.slice(0, 4))}
          value={value ? Number(year) : null}
          onPick={(y) => {
            setFirst(`${y}${first.slice(4)}`);
            setView('month');
          }}
        />
      )}
      {view === 'month' && (
        <div
          className={`flex animate-fade flex-col justify-center ${oldest ? 'min-h-79' : 'min-h-[16.4375rem]'}`}
        >
          {!oldest && (
            <YearRow
              from={earliest}
              to={newest}
              value={Number(year)}
              onPick={(y) => {
                const month = `${y}${first.slice(4)}`;
                setFirst(month > max ? monthStart(max) : month);
              }}
            />
          )}
          <div className={`grid grid-cols-3 ${oldest ? 'gap-2' : 'gap-x-2'}`}>
            {monthNames().map((name, i) => {
              const month = `${year}-${String(i + 1).padStart(2, '0')}-01`;
              const on = (oldest ? value : first).slice(0, 7) === month.slice(0, 7);
              const has = months.has(month.slice(0, 7));
              return (
                <button
                  key={name}
                  type="button"
                  disabled={month > max}
                  aria-label={has ? `${name}${t(', logged')}` : undefined}
                  aria-pressed={on}
                  onClick={() => {
                    setFirst(month);
                    setView('day');
                  }}
                  className={`relative ${choiceClass(on)}`}
                >
                  {name}
                  {has && (
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full ${on ? 'bg-white dark:bg-black' : 'bg-emerald-500'}`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className={view === 'day' ? (oldest ? 'min-h-79' : '') : 'hidden'}>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500 dark:text-slate-400">
          {(getLang() === 'zh' ? WEEKDAYS_ZH : WEEKDAYS).map((w, i) => (
            <span key={i} className="py-1">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: lead }, (_, i) => (
            <span key={`pad-${i}`} />
          ))}
          {days.map((d) => {
            const future = d > max;
            const selected = d === value;
            const isToday = d === max;
            const has = logged?.has(d) || complete.has(d);
            return (
              <button
                key={d}
                type="button"
                disabled={future}
                onClick={() => onPick(d)}
                aria-label={`${oldest ? longDate(d) : shortDate(d)}${complete.has(d) ? t(', complete day') : logged?.has(d) ? t(', logged') : ''}`}
                aria-pressed={selected}
                className={`relative mx-auto flex size-11 max-w-full items-center justify-center rounded-full text-[1.0625rem] tabular-nums disabled:opacity-30 ${selected ? 'bg-emerald-strong font-semibold text-white dark:bg-emerald dark:text-black' : isToday ? 'font-semibold text-emerald-strong dark:text-emerald' : 'press hover:bg-slate-100'}`}
              >
                {Number(d.slice(8))}
                {has && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-1 h-1 rounded-full ${complete.has(d) ? 'w-3' : 'w-1'} ${selected ? 'bg-white dark:bg-black' : 'bg-emerald-500'}`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
      {completeDays && (
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="size-1 rounded-full bg-emerald-500" /> {t('Logged')}
          </span>
          <span className={`flex items-center gap-1.5 ${view === 'day' ? '' : 'hidden'}`}>
            <span className="h-1 w-3 rounded-full bg-emerald-500" /> {t('Complete day')}
          </span>
        </p>
      )}
    </div>
  );
}

const yearName = (y: number | string) => (getLang() === 'zh' ? `${y}年` : String(y));

const choiceClass = (on: boolean) =>
  `min-h-12 rounded-xl text-[1.0625rem] tabular-nums disabled:opacity-30 ${on ? 'bg-emerald-strong font-semibold text-white dark:bg-emerald dark:text-black' : 'press hover:bg-slate-100 dark:hover:bg-white/8'}`;

/** All years in a list of its own that opens where most people will look. */
function Years({
  oldest,
  newest,
  value,
  onPick,
}: {
  oldest: number;
  newest: number;
  value: number | null;
  onPick: (year: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const start = value ?? newest - 28;
  useEffect(() => {
    const el = box.current;
    const row = el?.querySelector<HTMLElement>(`[data-year="${start}"]`);
    if (el && row) el.scrollTop = row.offsetTop - (el.clientHeight - row.offsetHeight) / 2;
  }, [start]);
  return (
    <div
      ref={box}
      className="relative grid h-79 animate-fade grid-cols-4 content-start gap-1 overflow-y-auto overscroll-contain"
    >
      {Array.from({ length: newest - oldest + 1 }, (_, i) => oldest + i).map((y) => (
        <button
          key={y}
          type="button"
          data-year={y}
          aria-pressed={y === value}
          onClick={() => onPick(y)}
          className={choiceClass(y === value)}
        >
          {y}
        </button>
      ))}
    </div>
  );
}

/** One line of years: a finger slides it, and with a mouse arrows appear when they do not all fit. */
function YearRow({
  from,
  to,
  value,
  onPick,
}: {
  from: number;
  to: number;
  value: number;
  onPick: (year: number) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ before: false, after: false });
  const look = () => {
    const el = row.current;
    if (!el) return;
    setMore({
      before: el.scrollLeft > 1,
      after: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  };
  const tooMany = more.before || more.after;
  // Opens with the chosen year in sight; again once the arrows have taken their room.
  useEffect(() => {
    const el = row.current;
    const chosen = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && chosen) el.scrollLeft = chosen.offsetLeft - (el.clientWidth - chosen.offsetWidth) / 2;
    look();
    window.addEventListener('resize', look);
    return () => window.removeEventListener('resize', look);
  }, [tooMany]);
  const arrow = (name: 'chevronLeft' | 'chevronRight', way: -1 | 1, on: boolean) =>
    tooMany && (
      <button
        type="button"
        aria-label={t(way < 0 ? 'Earlier years' : 'Later years')}
        disabled={!on}
        onClick={() =>
          row.current?.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: 'smooth' })
        }
        className="press hidden h-11 w-8 shrink-0 items-center justify-center rounded-xl text-emerald-strong hover:bg-slate-100 disabled:opacity-30 pointer-fine:flex dark:text-emerald dark:hover:bg-white/8"
      >
        <Glyph name={name} className="size-5" />
      </button>
    );
  return (
    <div className="mb-2 flex items-center border-b border-slate-200 pb-2 dark:border-white/10">
      {arrow('chevronLeft', -1, more.before)}
      <div
        ref={row}
        role="group"
        aria-label={t('Year')}
        onScroll={look}
        className="relative flex min-w-0 flex-1 snap-x gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
      >
        {Array.from({ length: to - from + 1 }, (_, n) => from + n).map((y) => (
          <button
            key={y}
            type="button"
            aria-pressed={y === value}
            onClick={() => onPick(y)}
            className={`min-h-11 min-w-12 flex-1 snap-start rounded-xl tabular-nums ${y === value ? 'bg-mint font-semibold text-emerald-strong dark:text-emerald' : 'press hover:bg-slate-100 dark:hover:bg-white/8'}`}
          >
            {y}
          </button>
        ))}
      </div>
      {arrow('chevronRight', 1, more.after)}
    </div>
  );
}
