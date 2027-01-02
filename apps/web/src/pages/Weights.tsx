import { useState, type ReactNode } from 'react';
import { WeighInSheet } from '../components/WeighInSheet';
import { WeightRows } from '../components/WeightRows';
import { PageTitle, textLinkClass } from '../components/ui';
import type { AppState, WeightEntry } from '../data/types';
import { t } from '../lib/i18n';

/** Every weigh-in on a page of its own, opened from Settings. */
export function WeightsPage({ s, today, back }: { s: AppState; today: string; back: ReactNode }) {
  const [weighing, setWeighing] = useState<{ entry?: WeightEntry } | null>(null);
  return (
    <div className="space-y-4">
      <PageTitle
        back={back}
        right={
          <button type="button" onClick={() => setWeighing({})} className={textLinkClass}>
            {t('Log weight')}
          </button>
        }
      >
        {t('Weight log')}
      </PageTitle>
      <WeightRows
        s={s}
        today={today}
        hide={s.profile?.hideNumbers ?? false}
        onEdit={(entry) => setWeighing({ entry })}
      />
      {weighing && <WeighInSheet {...weighing} onClose={() => setWeighing(null)} />}
    </div>
  );
}
