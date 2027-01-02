import type { AppState, WeightEntry } from '../data/types';
import { formatDay, longDate } from '../lib/dates';
import { fmt1 } from '../lib/format';
import { t } from '../lib/i18n';
import { rowsClass } from './ui';

/** Weigh-ins, newest first; a tap opens one to change or delete it. */
export function WeightRows({
  s,
  today,
  limit,
  hide = false,
  onEdit,
}: {
  s: AppState;
  today: string;
  limit?: number | undefined;
  /** Only the days, for people who hide their numbers. */
  hide?: boolean;
  onEdit: (entry: WeightEntry) => void;
}) {
  const entries = [...s.weights]
    .sort((a, b) => b.date.localeCompare(a.date) || b.measuredAt.localeCompare(a.measuredAt))
    .slice(0, limit);
  if (entries.length === 0)
    return (
      <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
        {t('No weigh-ins yet.')}
      </p>
    );
  return (
    <ul className={rowsClass}>
      {entries.map((e) => (
        <li key={e.id}>
          <button
            type="button"
            aria-label={t('Edit weight for {date}', { date: longDate(e.date) })}
            className="flex min-h-12 w-full items-center gap-3 py-1.5 text-left transition-opacity hover:opacity-70 active:opacity-40"
            onClick={() => onEdit(e)}
          >
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-protein" />
            <span className="min-w-0 flex-1">
              {formatDay(e.date, today)}
              {e.waistCm !== undefined && !hide && (
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  {t('Waist')} {fmt1(e.waistCm)} {t('cm')}
                </span>
              )}
            </span>
            {!hide && (
              <span className="tabular-nums">
                {fmt1(e.weightKg)} {t('kg')}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
