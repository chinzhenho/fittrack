import type { Plan } from '@fittrack/engine';
import { Link } from 'react-router';
import { Count } from '../components/Count';
import { fmtInt } from '../lib/format';
import { t } from '../lib/i18n';
import { clampMessage, warningMessage } from '../lib/messages';

/** The finished plan: calories a day, the three nutrients, and anything that limited it. */
export function PlanSummary({ plan }: { plan: Plan }) {
  const { macros, caloriesKcal } = plan;
  const notes = [
    ...plan.clamps.map((c) => clampMessage(c, plan.calorieFloorKcal)),
    ...plan.warnings.map(warningMessage),
  ];
  return (
    <div className="space-y-5 text-center">
      <p className="text-slate-600 dark:text-slate-300">
        {t("Based on your answers, here's your daily calorie target.")}
      </p>
      <section aria-label={t('Daily calories')} className="rounded-2xl bg-mint px-4 py-5">
        <p className="text-emerald-strong dark:text-emerald">
          <Count value={caloriesKcal} className="num text-[2.75rem] leading-none font-bold" />{' '}
          <span className="text-[1.375rem] font-semibold">{t('kcal')}</span>
        </p>
        <p className="mt-1 text-sm">{t('per day')}</p>
      </section>
      <dl className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-white/15">
        {(
          [
            [t('Protein'), macros.proteinG, 'bg-protein'],
            [t('Carbs'), macros.carbsG, 'bg-carbs'],
            [t('Fat'), macros.fatG, 'bg-fat'],
          ] as const
        ).map(([name, g, color]) => (
          <div key={name}>
            <dt className="flex items-center justify-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
              <span aria-hidden="true" className={`size-2 rounded-full ${color}`} />
              {name}
            </dt>
            <dd className="text-[1.1875rem] font-semibold tabular-nums">{fmtInt(g)} g</dd>
          </div>
        ))}
      </dl>
      {notes.length > 0 && (
        <ul className="space-y-2 text-left text-sm text-slate-600 dark:text-slate-300">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {/* A tab of its own: the answers given so far would be lost by leaving. */}
      <Link
        to="/how-we-calculate"
        target="_blank"
        className="inline-flex min-h-11 items-center text-sm text-emerald-strong dark:text-emerald"
      >
        {t('How we calculate')}
      </Link>
    </div>
  );
}
