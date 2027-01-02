import { addDays } from '@fittrack/engine';
import type { AppState } from '../data/types';
import { shortDate } from '../lib/dates';
import { getLang, t } from '../lib/i18n';
import { mealsOn } from '../logic/nutrition';
import { datesBetween, mondayOf } from '../logic/weekly';

export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_NAMES_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

/** The week around the open day; a tap opens another day. */
export function WeekStrip({
  s,
  date,
  today,
  onPick,
}: {
  s: AppState;
  date: string;
  today: string;
  onPick: (date: string) => void;
}) {
  const monday = mondayOf(date);
  const names = getLang() === 'zh' ? DAY_NAMES_ZH : DAY_NAMES;
  return (
    <ul className="edge grid grid-cols-7 rounded-2xl bg-card px-1 py-1 lg:px-3">
      {datesBetween(monday, addDays(monday, 6)).map((d, i) => {
        const open = d === date;
        const logged = mealsOn(s.meals, d).length > 0;
        return (
          <li key={d}>
            <button
              type="button"
              disabled={d > today}
              aria-current={open ? 'date' : undefined}
              aria-label={`${shortDate(d)}, ${logged ? t('Logged') : t('not logged')}`}
              onClick={() => onPick(d)}
              className="press flex min-h-16 w-full flex-col items-center justify-center gap-0.5 disabled:text-slate-400"
            >
              <span
                className={`text-xs ${open || d === today ? 'font-semibold text-emerald-strong dark:text-emerald' : ''}`}
              >
                {names[i]}
              </span>
              <span
                className={`flex size-9 items-center justify-center rounded-full text-[1.0625rem] font-medium tabular-nums transition-colors duration-300 ${open ? 'bg-action font-semibold text-white' : ''}`}
              >
                {Number(d.slice(8))}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
