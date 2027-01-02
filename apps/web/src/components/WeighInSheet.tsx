import { useState } from 'react';
import { removeWeight, setWeightOn } from '../data/actions';
import { newId, update, useAppState } from '../data/store';
import type { WeightEntry } from '../data/types';
import { dayInText, formatDay } from '../lib/dates';
import { t } from '../lib/i18n';
import { useToday } from '../lib/useToday';
import { latestWeight } from '../logic/targets';
import { MonthCalendar } from './MonthCalendar';
import { useToast } from './Toast';
import { Button, rowsClass, Sheet, Stepper } from './ui';

/**
 * Records a weight, for today or an earlier day, or changes one that is there. The field starts
 * empty: the last weight is only the starting point of − and +, never filled in as today's.
 */
export function WeighInSheet({
  entry,
  day,
  onClose,
}: {
  entry?: WeightEntry;
  /** The day a new weight starts on; today when left out. */
  day?: string;
  onClose: () => void;
}) {
  const s = useAppState();
  const today = useToday();
  const toast = useToast();
  // With numbers hidden the present weight and waist must not show here either.
  const hide = s.profile?.hideNumbers ?? false;
  const [w, setW] = useState(entry && !hide ? String(entry.weightKg) : '');
  const [waist, setWaist] = useState(
    entry?.waistCm !== undefined && !hide ? String(entry.waistCm) : '',
  );
  const [date, setDate] = useState(entry?.date ?? day ?? today);
  const [picking, setPicking] = useState(false);
  const kg = Math.round(Number(w) * 10) / 10;
  const waistCm = Number(waist);
  const kgOk = w.trim() !== '' && kg >= 30 && kg <= 300;
  const waistOk = waist.trim() === '' || (waistCm >= 40 && waistCm <= 250);
  const there = s.weights.find((x) => x.date === date && x.id !== entry?.id);

  const save = () => {
    if (!kgOk || !waistOk) return;
    // Replacing the weight of a day keeps the waist measured on it.
    const keptWaist = hide
      ? (entry?.waistCm ?? there?.waistCm)
      : waist.trim() !== ''
        ? waistCm
        : entry?.waistCm === undefined
          ? there?.waistCm
          : undefined;
    const next: WeightEntry = {
      id: entry?.id ?? newId(),
      date,
      // Past days get a morning timestamp; only "first reading of the day" matters.
      measuredAt:
        date === today ? new Date().toISOString() : new Date(`${date}T07:00:00`).toISOString(),
      weightKg: kg,
      ...(keptWaist !== undefined && { waistCm: keptWaist }),
    };
    update((x) => setWeightOn(entry && entry.date !== date ? removeWeight(x, entry.id) : x, next));
    toast({
      text: entry ? t('Updated') : t('Weight saved for {v1}', { v1: dayInText(date, today) }),
    });
    onClose();
  };
  const remove = (e: WeightEntry) => {
    update((x) => removeWeight(x, e.id));
    toast({
      text: t('Deleted weigh-in for {v1}', { v1: dayInText(e.date, today) }),
      actionLabel: t('Undo'),
      onAction: () => update((x) => setWeightOn(x, e)),
    });
    onClose();
  };

  return (
    <Sheet
      title={
        entry
          ? entry.date === today
            ? t('Update weight')
            : t('Edit weigh-in')
          : date === today
            ? t("Log today's weight")
            : t('Log weight')
      }
      onClose={onClose}
      action={t('Save')}
      actionLabel={t('Save weight')}
      actionDisabled={!kgOk || !waistOk}
      onAction={save}
    >
      <div className="space-y-5">
        <div className={rowsClass}>
          <Stepper
            label={t('Weight')}
            unit="kg"
            step={0.1}
            fallback={(!hide && latestWeight(s.weights)?.weightKg) || 60}
            placeholder="0.0"
            value={w}
            onChange={setW}
            error={w.trim() !== '' && !kgOk ? t('Weight must be 30–300 kg.') : null}
          />
          <div>
            <button
              type="button"
              aria-expanded={picking}
              onClick={() => setPicking((v) => !v)}
              className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-[1.0625rem]"
            >
              {t('Date')}
              <span className="text-emerald-strong dark:text-emerald">
                {formatDay(date, today)}
              </span>
            </button>
            {picking && (
              <div className="pb-4">
                <MonthCalendar
                  value={date}
                  max={today}
                  logged={new Set(s.weights.map((x) => x.date))}
                  onPick={(d) => {
                    setDate(d);
                    setPicking(false);
                  }}
                />
              </div>
            )}
          </div>
          {!hide && (
            <Stepper
              label={t('Waist')}
              hint={t('Optional')}
              unit="cm"
              step={0.5}
              fallback={80}
              placeholder="—"
              value={waist}
              onChange={setWaist}
              error={waistOk ? null : t('Waist must be 40–250 cm.')}
            />
          )}
        </div>
        {there && (
          <p className="px-4 text-sm text-slate-600 dark:text-slate-300">
            {t('This day already has a weigh-in; saving will replace it.')}
          </p>
        )}
        <p className="px-4 text-xs text-slate-500 dark:text-slate-400">
          {t('Most accurate in the morning, after the toilet and before eating')}.
        </p>
        {entry && (
          <Button variant="danger" className="w-full" onClick={() => remove(entry)}>
            {t('Delete')}
          </Button>
        )}
      </div>
    </Sheet>
  );
}
