import type { TargetVersion } from '../data/types';
import { fmtInt } from '../lib/format';
import { t } from '../lib/i18n';
import { Button } from './ui';

type Macros = Pick<TargetVersion, 'caloriesKcal' | 'proteinG' | 'carbsG' | 'fatG'>;

/** Old and new daily targets side by side, before the user confirms a change. */
export function TargetCompare({
  before,
  after,
  own = false,
  asked = false,
  onConfirm,
  onKeep,
}: {
  before: Macros;
  after: Macros;
  /** The present target was typed in by the person: keeping it still saves the new details. */
  own?: boolean;
  /** Inside a question window, which has its own card. */
  asked?: boolean;
  onConfirm: () => void;
  onKeep: () => void;
}) {
  const rows: { k: string; a: number; b: number; u: string }[] = [
    { k: t('Daily calories'), a: before.caloriesKcal, b: after.caloriesKcal, u: 'kcal' },
    { k: t('Protein'), a: before.proteinG, b: after.proteinG, u: 'g' },
    { k: t('Carbs'), a: before.carbsG, b: after.carbsG, u: 'g' },
    { k: t('Fat'), a: before.fatG, b: after.fatG, u: 'g' },
  ];
  return (
    <div
      role="region"
      aria-label={t('Old and new targets')}
      className={`space-y-3 ${asked ? '' : 'rounded-2xl bg-card p-4'}`}
    >
      <p>
        {own
          ? t('You set your present target yourself. It only changes if you choose the new one.')
          : t('Your new answers give another daily target.')}
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-slate-500 dark:text-slate-400">
            <th scope="col" className="text-left font-semibold">
              {t('Item')}
            </th>
            <th scope="col" className="text-right font-semibold">
              {t('Now')}
            </th>
            <th scope="col" className="text-right font-semibold">
              {t('New')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.k} className="border-t border-slate-200 dark:border-white/10">
              <th scope="row" className="py-2.5 text-left font-normal">
                {r.k}
              </th>
              <td className="text-right text-slate-500 dark:text-slate-400">
                {fmtInt(r.a)} {r.u}
              </td>
              <td className="text-right font-semibold">
                {fmtInt(r.b)} {r.u}
                {r.b !== r.a && (
                  <span className="ml-1 text-xs font-semibold text-emerald-strong dark:text-emerald">
                    ({r.b > r.a ? '+' : '−'}
                    {fmtInt(Math.abs(r.b - r.a))})
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-slate-600 dark:text-slate-300">
        {t('The new target starts today. Past food logs and target history are kept unchanged.')}
      </p>
      <div className="flex flex-wrap justify-end gap-2.5 pt-2">
        <Button variant="quiet" data-first="" onClick={onKeep}>
          {own ? t('Keep my target') : t('Keep current plan')}
        </Button>
        <Button onClick={onConfirm}>{t('Update target')}</Button>
      </div>
    </div>
  );
}
