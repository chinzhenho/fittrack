import { DEMO, enterDemo } from '../data/demo';
import { Confirm, Named } from '../components/Confirm';
import { MonthCalendar } from '../components/MonthCalendar';
import { FaceMaker, useDraw } from '../components/FaceMaker';
import { READY_FACES, type Face } from '../lib/face';
import { Glyph, type IconName } from '../components/Icons';
import {
  EngineInputError,
  INPUT_LIMITS,
  RATE_PCT_PER_WEEK,
  type ActivityLevel,
  type FormulaSex,
  type Goal,
} from '@fittrack/engine';
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { TargetCompare } from '../components/TargetCompare';
import { Picker } from '../components/Picker';
import { useToast } from '../components/Toast';
import {
  BackButton,
  Button,
  cardClass,
  CheckList,
  Choices,
  Field,
  groupTitleClass,
  inputClass,
  InputRow,
  linkRowClass,
  List,
  mintClass,
  Notice,
  PageTitle,
  rowsClass,
  Segmented,
  SegmentRow,
  SelectRow,
  Sheet,
  Stepper,
  Switch,
  textLinkClass,
  ToggleRow,
} from '../components/ui';
import { saveProfile, setHideNumbers, setLanguage, updateProfileDetails } from '../data/actions';
import { useAuth } from '../data/auth';
import {
  deleteAccount,
  deleteHealthRecords,
  signOut,
  useSync,
  type SyncStatus,
} from '../data/sync';
import { isPersistent, newId, replaceState, update, useAppState } from '../data/store';
import { emptyState, type Profile } from '../data/types';
import { useGoBack } from '../lib/nav';
import { useToday } from '../lib/useToday';
import { formatDay, localToday, longDate } from '../lib/dates';
import {
  currentReminders,
  loadReminders,
  markAdded,
  outdated,
  remindersIcs,
  saveReminders,
  timeText,
  type Reminder,
  type ReminderId,
  type ReminderSettings,
  type Repeat,
} from '../lib/reminders';
import { Logo } from '../components/Logo';
import { fmt1, fmtInt } from '../lib/format';
import { ACTIVITY_LABELS, fieldMessage, GOAL_LABELS, rejectMessage } from '../lib/messages';
import { setTheme, useTheme, type Theme } from '../lib/theme';
import { latestWeight, planFor, planForSaved, targetFromPlan, targetOn } from '../logic/targets';
import { gap, setLang, t, tn, tr, useLang, type Lang } from '../lib/i18n';
import { Avatar, avatarInitial } from '../components/Avatar';
import { AvatarCropper } from '../components/AvatarCropper';
import { FaqGroups } from './Info';
import { TargetsPage } from './Targets';
import { WeightsPage } from './Weights';
import { GoalWeightSheet } from '../components/GoalWeightSheet';
import { WeighInSheet } from '../components/WeighInSheet';

const RATE_OPTIONS: Record<Goal, number[]> = {
  fat_loss: [0.25, 0.5, 0.75, 1],
  maintain: [0],
  muscle_gain: [0.1, 0.25, 0.5],
  weight_gain: [0.25, 0.5],
};

const PACE_LABELS: Record<number, string> = tr({
  0.1: 'Gentle',
  0.25: 'Gentle',
  0.5: 'Moderate',
  0.75: 'Faster',
  1: 'Fastest',
});

const formTitleClass = 'mb-3 text-[1.1875rem] leading-tight font-semibold';

const SYNC_TEXT: Record<SyncStatus, string> = tr({
  off: '',
  syncing: 'Syncing…',
  synced: '✓ Your logs are synced to your account',
  offline: "You're offline: logs are saved on this device and sync when you reconnect.",
  error: 'Sync failed. It will retry automatically.',
});

/** Every quarter of an hour, plus the time chosen earlier. */
const timesOfDay = (chosen: string) =>
  [
    ...new Set([
      chosen,
      ...Array.from(
        { length: 96 },
        (_, i) =>
          `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`,
      ),
    ]),
  ].sort();

type Mode =
  'home' | 'plan' | 'profile' | 'targets' | 'reminders' | 'data' | 'about' | 'help' | 'weights';

/** A row that opens a page: what it is on the left, its present value on the right. */
function Row({
  to,
  title,
  value,
  icon,
}: {
  to: string;
  title: string;
  value?: ReactNode;
  icon?: IconName;
}) {
  const { pathname } = useLocation();
  return (
    <Link to={to} state={{ from: pathname }} className={linkRowClass}>
      <span className="flex min-w-0 items-center gap-3 text-[1.0625rem]">
        {icon && <Glyph name={icon} className="size-5.5 shrink-0" />}
        {title}
      </span>
      <span className="flex shrink-0 items-center gap-1.5 text-[1.0625rem] text-slate-500 dark:text-slate-400">
        <span className="tabular-nums">{value}</span>
        <Glyph name="chevronRight" className="size-4 shrink-0 text-slate-400" />
      </span>
    </Link>
  );
}

/** A row that only tells something. */
const goalClass =
  'press min-w-0 py-1 text-left transition-opacity first:pr-3 hover:opacity-70 not-first:pl-4';

function GoalFigure({ label, value }: { label: string; value: string | null }) {
  return (
    <>
      <span className="block text-sm text-slate-600 dark:text-slate-300">{label}</span>
      <span className="block text-[1.25rem] leading-snug font-bold tabular-nums">
        {value ?? '—'}
      </span>
    </>
  );
}

const pillClass =
  'press flex min-h-12 items-center justify-center rounded-xl px-4 text-base font-semibold';

const rowButtonClass =
  'flex min-h-12 w-full items-center gap-3 py-2.5 text-left transition-opacity hover:opacity-70 active:opacity-40';

/** Daily reminders added to the phone's own calendar (see lib/reminders.ts). */
const REMINDER_ICONS: Record<ReminderId, IconName> = {
  weigh: 'scale',
  breakfast: 'egg',
  lunch: 'fork',
  dinner: 'moon',
};

function RemindersCard() {
  const today = useToday();
  const toast = useToast();
  const [settings, setSettings] = useState(loadReminders);
  const reminders = currentReminders(settings);
  const chosen = reminders.filter((r) => r.on);
  const example = chosen[0];
  const stale = outdated(settings);
  const save = (next: ReminderSettings) => {
    setSettings(next);
    saveReminders(next);
  };
  const setOne = ({ id, time, on }: Reminder, patch: Partial<Pick<Reminder, 'time' | 'on'>>) =>
    save({ ...settings, times: { ...settings.times, [id]: { time, on, ...patch } } });
  const download = () => {
    const ics = remindersIcs(
      reminders,
      localToday(),
      `${window.location.origin}/today`,
      new Date(),
      settings.repeat,
    );
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eathealthee-reminders.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    save(markAdded(settings, localToday()));
    toast({ text: t('Open the downloaded file to add the reminders to your calendar') });
  };
  return (
    <section aria-label={t('Reminders')} className="space-y-5">
      {example && (
        <div className={mintClass}>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t('This is how it looks on your phone')}
          </p>
          <div className="mt-2.5 flex items-center gap-3 rounded-xl bg-card p-3">
            <Logo className="size-10 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block leading-snug font-semibold">EatHealthee: {example.title}</span>
              <span className="block text-sm text-slate-500 dark:text-slate-400">
                {timeText(example.time)}
              </span>
            </span>
          </div>
        </div>
      )}

      <List>
        {reminders.map((r) => (
          <div key={r.id} className="flex min-h-14 items-center gap-3 py-2">
            <Glyph name={REMINDER_ICONS[r.id]} className="size-5.5 shrink-0" />
            <span
              className={`min-w-0 flex-1 text-[1.0625rem] ${r.on ? '' : 'text-slate-500 dark:text-slate-400'}`}
            >
              {r.label}
            </span>
            <Picker
              label={t('{label} reminder time', { label: r.label })}
              value={r.time}
              disabled={!r.on}
              options={timesOfDay(r.time).map((time) => ({ value: time, label: timeText(time) }))}
              onChange={(time) => setOne(r, { time })}
              className="press flex min-h-11 items-center gap-1.5 rounded-xl bg-field px-2.5 text-base tabular-nums disabled:opacity-40"
            >
              {timeText(r.time)}
              <Glyph
                name="chevronDown"
                className="size-4 text-slate-500 max-[359px]:hidden"
                strokeWidth={2.2}
              />
            </Picker>
            <Switch label={r.label} checked={r.on} onChange={(on) => setOne(r, { on })} />
          </div>
        ))}
        <SelectRow<Repeat>
          icon="calendar"
          label={t('Repeat')}
          value={settings.repeat}
          options={[
            { value: 'daily', label: t('Every day') },
            { value: 'weekdays', label: t('Monday to Friday') },
          ]}
          onChange={(repeat) => save({ ...settings, repeat })}
        />
      </List>

      {settings.added && (
        <p role="status" className="text-sm">
          {stale === 'language'
            ? t(
                'The reminders in your calendar are still in the other language. Delete the old EatHealthee events there, then add them again.',
              )
            : stale === 'times'
              ? t(
                  'You changed something since. Delete the old EatHealthee events in your calendar, then add them again.',
                )
              : t('Calendar file made: {date}', { date: formatDay(settings.added.on, today) })}
        </p>
      )}
      <div>
        <Button className="w-full" disabled={chosen.length === 0} onClick={download}>
          {t('Add to my calendar')}
        </Button>
        <p className="mt-2.5 text-sm text-slate-500 dark:text-slate-400">
          {t(
            "Reminders are added to your phone's calendar (iPhone Calendar, Google Calendar or Outlook). To change or stop them later, edit or delete the EatHealthee events there.",
          )}
        </p>
      </div>
    </section>
  );
}

/** Bottom sheet to choose the profile picture: a photo, an emoji or the initial. */
function AvatarSheet({
  draft,
  email,
  onPick,
  onClose,
}: {
  draft: Profile;
  email: string;
  onPick: (next: Profile) => void;
  onClose: () => void;
}) {
  const without = (p: Profile, ...keys: ('avatar' | 'avatarPhoto' | 'avatarFace')[]) => {
    const next: Profile = { ...p };
    for (const k of keys) delete next[k];
    return next;
  };
  // A new photo opens the round editor first (move and zoom, like Instagram).
  const [cropping, setCropping] = useState<File | null>(null);
  const [making, setMaking] = useState(false);
  const { draw, again } = useDraw();
  const pickFace = (avatarFace: Face, avatarPhoto: string) =>
    onPick({ ...without(draft, 'avatar'), avatarFace, avatarPhoto });
  const fromFile = (file: File | undefined) => {
    if (file) setCropping(file);
  };
  const fileButton = (label: string, capture: boolean) => (
    <label className="flex min-h-12 cursor-pointer items-center text-[1.0625rem] text-emerald-strong dark:text-emerald">
      {label}
      <input
        type="file"
        accept="image/*"
        {...(capture && { capture: 'user' as const })}
        className="sr-only"
        onChange={(e) => {
          fromFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </label>
  );
  if (making && draw)
    return (
      <FaceMaker
        start={draft.avatarFace}
        draw={draw}
        onCancel={() => setMaking(false)}
        onDone={pickFace}
      />
    );
  return (
    <>
      <Sheet title={t('Change picture')} onClose={onClose}>
        <div className="space-y-6">
          {draw === false ? (
            <div className={`${cardClass} py-6 text-center`}>
              <Glyph name="person" className="mx-auto size-10 text-slate-400" />
              <p role="alert" className="mt-2 font-semibold">
                {navigator.onLine ? t('The app was updated') : t('No connection')}
              </p>
              <p className="mx-auto mt-1 max-w-[30ch] text-sm text-balance text-slate-600 dark:text-slate-300">
                {navigator.onLine
                  ? t('Refresh the page to see the avatars.')
                  : t('The avatars appear once you are online again.')}
              </p>
              <Button className="mt-4" onClick={again}>
                {navigator.onLine ? t('Refresh') : t('Try again')}
              </Button>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={!draw}
                onClick={() => setMaking(true)}
                className={`${mintClass} flex w-full items-center gap-4 text-left`}
              >
                <span className="size-16 shrink-0 overflow-hidden rounded-full bg-white/60 dark:bg-white/10">
                  {draw && <img src={draw(draft.avatarFace ?? READY_FACES[2]!)} alt="" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[1.0625rem] font-semibold">
                    {draft.avatarFace ? t('Change your avatar') : t('Make your avatar')}
                  </span>
                  <span className="block text-sm text-slate-600 dark:text-slate-300">
                    {t('Skin, hair, eyes, glasses, headscarf, clothes')}
                  </span>
                </span>
                <Glyph name="chevronRight" className="size-5 shrink-0 text-slate-400" />
              </button>
              <section aria-label={t('Or pick one')}>
                <h3 className={groupTitleClass}>{t('Or pick one')}</h3>
                <div className={`${cardClass} grid grid-cols-4 justify-items-center gap-y-4`}>
                  <button
                    type="button"
                    aria-label={t('Use my initial')}
                    onClick={() => onPick(without(draft, 'avatar', 'avatarPhoto', 'avatarFace'))}
                    className="flex size-14 items-center justify-center rounded-full bg-emerald-strong text-2xl font-semibold text-white"
                  >
                    {avatarInitial(draft, email)}
                  </button>
                  {READY_FACES.map((f, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={!draw}
                      aria-label={t('Avatar {a}', { a: i + 1 })}
                      onClick={() => draw && pickFace(f, draw(f))}
                      className={`size-14 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700 ${draw ? '' : 'animate-pulse'}`}
                    >
                      {draw && <img src={draw(f)} alt="" />}
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
          <List title={t('Photo')}>
            {fileButton(t('Take a photo'), true)}
            {fileButton(t('Choose from album'), false)}
            {draw === false && (
              <button
                type="button"
                onClick={() => onPick(without(draft, 'avatar', 'avatarPhoto', 'avatarFace'))}
                className="min-h-12 w-full text-left text-[1.0625rem] text-emerald-strong dark:text-emerald"
              >
                {t('Use my initial')}
              </button>
            )}
            {draft.avatarPhoto && !draft.avatarFace && (
              <button
                type="button"
                onClick={() => onPick(without(draft, 'avatarPhoto'))}
                className="min-h-12 w-full text-left text-[1.0625rem] text-[#c4001a] dark:text-[#ff7b74]"
              >
                {t('Remove photo')}
              </button>
            )}
          </List>
        </div>
      </Sheet>
      {cropping && (
        <AvatarCropper
          file={cropping}
          onCancel={() => setCropping(null)}
          onDone={(avatarPhoto) => {
            setCropping(null);
            onPick({ ...without(draft, 'avatarFace'), avatarPhoto });
          }}
        />
      )}
    </>
  );
}

export function Me({ mode = 'home' }: { mode?: Mode }) {
  const s = useAppState();
  const toast = useToast();
  const navigate = useNavigate();
  // After saving, back to where this page was opened: Settings, Today or Progress.
  const leave = useGoBack('/me');
  const theme = useTheme();
  const lang = useLang();
  const today = useToday();
  const profile = s.profile;
  const [draft, setDraft] = useState<Profile | null>(profile);
  const [heightText, setHeightText] = useState(String(profile?.heightCm ?? ''));
  const [confirming, setConfirming] = useState(false);
  const [picking, setPicking] = useState(false);
  const [danger, setDanger] = useState<'records' | 'account' | 'device' | null>(null);
  const [deleteWord, setDeleteWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [weighing, setWeighing] = useState(false);
  const [aiming, setAiming] = useState(false);
  const [dating, setDating] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const auth = useAuth();
  const sync = useSync();
  if (!profile || !draft) return null;
  const signedIn = auth.status === 'signedIn';
  const email = signedIn ? (auth.user.email ?? '') : '';

  const target = targetOn(s.targets, today);
  // With every weigh-in deleted, the weight behind the current plan still counts.
  const weight = latestWeight(s.weights)?.weightKg ?? target?.weightKg ?? 0;
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft({ ...draft, [k]: v });
  // After a change of goal the old target weight may lie on the wrong side of today's weight.
  const goalKg = profile.targetWeightKg;
  const goalKgMisfits =
    goalKg !== undefined &&
    draft.goal !== profile.goal &&
    draft.goal !== 'maintain' &&
    (draft.goal === 'fat_loss' ? goalKg >= weight : goalKg <= weight);
  // The profile as it would be saved: typed height applied, empty
  // optional texts removed (exactOptionalPropertyTypes: no undefined values).
  const candidate: Profile = (() => {
    const rest: Profile = { ...draft };
    delete rest.targetWeightKg;
    delete rest.nickname;
    const nickname = draft.nickname?.trim().slice(0, 20);
    return {
      ...rest,
      heightCm: Number(heightText),
      ...(goalKg !== undefined &&
        draft.goal !== 'maintain' &&
        !goalKgMisfits && { targetWeightKg: goalKg }),
      ...(nickname && { nickname }),
    };
  })();
  // Fields managed elsewhere (display toggle, dates) do not count as an edit.
  const comparable = (p: Profile) =>
    JSON.stringify(
      Object.entries({ ...p, hideNumbers: false, goalStartDate: '', consentedAt: '' }).sort(
        ([a], [b]) => a.localeCompare(b),
      ),
    );
  const changed = comparable(candidate) !== comparable(profile);
  // Name, avatar and target weight do not change the calorie target.
  const forTarget = (p: Profile) => {
    const rest: Profile = { ...p };
    delete rest.nickname;
    delete rest.avatar;
    delete rest.avatarPhoto;
    delete rest.avatarFace;
    delete rest.language;
    delete rest.targetWeightKg;
    delete rest.waterActivity;
    delete rest.waterMl;
    return comparable(rest);
  };
  const targetChanges = forTarget(candidate) !== forTarget(profile);

  let preview: ReturnType<typeof planFor> | null = null;
  let invalid: string | null = null;
  try {
    // A goal weight and goal that stay as they were are not judged again.
    const sameGoal =
      candidate.targetWeightKg === profile.targetWeightKg && candidate.goal === profile.goal;
    preview = (sameGoal ? planForSaved : planFor)(candidate, weight, today);
  } catch (e) {
    if (e instanceof EngineInputError) invalid = e.field;
    else throw e;
  }

  const save = () => {
    if (!preview?.ok) return;
    if (!targetChanges) {
      update((x) =>
        updateProfileDetails(x, { ...candidate, goalStartDate: profile.goalStartDate }),
      );
      toast({ text: t('Saved') });
      leave();
      return;
    }
    const next: Profile = {
      ...candidate,
      goalStartDate:
        draft.goal !== profile.goal || draft.ratePctPerWeek !== profile.ratePctPerWeek
          ? today
          : profile.goalStartDate,
    };
    const now = new Date().toISOString();
    update((x) =>
      saveProfile(
        x,
        next,
        targetFromPlan(
          preview.plan,
          { id: newId(), effectiveFrom: today, createdAt: now, reason: 'profile_change' },
          weight,
        ),
      ),
    );
    toast({
      text: t('Updated. Your new daily target is {v1} kcal', {
        v1: fmtInt(preview.plan.caloriesKcal),
      }),
    });
    leave();
  };

  /** The new answers with the target the person typed in. */
  const saveDetails = () => {
    update((x) => updateProfileDetails(x, { ...candidate, goalStartDate: profile.goalStartDate }));
    toast({ text: t('Saved. Your own target stays as it is.') });
    leave();
  };

  const keepPlan = () => {
    setDraft(profile);
    setHeightText(String(profile.heightCm));
    setConfirming(false);
    toast({ text: t('Kept your current plan. Nothing changed.') });
    leave();
  };

  // The button stays in reach at the bottom of a long form, above the menu on phones.
  const saveBar = (
    <>
      <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-20 -mx-4 space-y-3 bg-mist px-4 py-3 sm:-mx-6 sm:px-6 lg:bottom-0 lg:mx-0 lg:px-0">
        {changed && preview && !preview.ok && (
          <Notice tone="warn" title={rejectMessage(preview.reason).title}>
            {rejectMessage(preview.reason).body}
          </Notice>
        )}
        <Button
          className="min-h-12 w-full text-base"
          disabled={!changed || !preview?.ok}
          onClick={() => (targetChanges && target ? setConfirming(true) : save())}
        >
          {t('Save changes')}
        </Button>
      </div>
      {confirming && preview?.ok && target && (
        <Confirm title={t('Update daily target?')} onClose={() => setConfirming(false)}>
          <TargetCompare
            asked
            before={target}
            after={{ caloriesKcal: preview.plan.caloriesKcal, ...preview.plan.macros }}
            own={target.manual === true}
            onConfirm={save}
            onKeep={target.manual ? saveDetails : keepPlan}
          />
        </Confirm>
      )}
    </>
  );

  const run = async (job: () => Promise<string | null>, onDone: () => void) => {
    setBusy(true);
    setError(null);
    const err = await job();
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    onDone();
  };

  const closeDanger = () => {
    setDanger(null);
    setDeleteWord('');
    setError(null);
  };

  const account = email || t('your account');
  // What the questions in Privacy & data are about, by name and number.
  const count = (n: number, one: string, many: string) =>
    n ? [t(n === 1 ? one : many, { n })] : [];
  const logs =
    [
      ...count(s.meals.length, '{n} food log', '{n} food logs'),
      ...count(s.weights.length, '{n} weigh-in', '{n} weigh-ins'),
    ].join(t(' and ')) || t('all food and weight logs');
  const copyFirst = (
    <p className="mt-2">
      <Link to="/me/report" className="text-emerald-strong hover:underline dark:text-emerald">
        {t('Download your data first')}
      </Link>
      {gap()}
      {t('if you want a copy.')}
    </p>
  );
  const dangerAsk =
    danger === 'records' ? (
      <Confirm
        title={t('Delete all logs?')}
        action={t('Delete logs')}
        busyLabel={t('Deleting…')}
        busy={busy}
        error={error}
        onClose={closeDanger}
        onAction={() =>
          void run(deleteHealthRecords, () => {
            closeDanger();
            toast({ text: t('All logs deleted') });
          })
        }
      >
        <p>
          {tn(
            signedIn
              ? "This will permanently delete {what} from your account and this device. This can't be undone. Your profile and plan stay."
              : "This will permanently delete {what} from this device. This can't be undone. Your profile and plan stay.",
            { what: <Named>{logs}</Named> },
          )}
        </p>
        {copyFirst}
      </Confirm>
    ) : danger === 'device' ? (
      <Confirm
        title={t('Delete everything on this device?')}
        action={t('Delete everything')}
        onClose={closeDanger}
        onAction={() => {
          replaceState(emptyState);
          navigate('/welcome', { replace: true });
        }}
      >
        <p>
          {tn(
            "This will permanently delete {what}, your profile and your plan. This can't be undone, and you start again from the welcome page.",
            { what: <Named>{logs}</Named> },
          )}
        </p>
        {copyFirst}
      </Confirm>
    ) : danger === 'account' ? (
      <Confirm
        title={t('Delete account?')}
        action={t('Delete account')}
        busyLabel={t('Deleting…')}
        busy={busy}
        disabled={!['DELETE', t('DELETE')].includes(deleteWord.trim())}
        error={error}
        onClose={closeDanger}
        onAction={() => void run(deleteAccount, () => navigate('/welcome', { replace: true }))}
      >
        <p>
          {tn(
            "This will permanently delete {what} with all logs, your plan and your settings. This can't be undone.",
            { what: <Named>{account}</Named> },
          )}
        </p>
        {copyFirst}
        <div className="mt-4">
          <Field label={t('Type DELETE to confirm')}>
            {(p) => (
              <input
                {...p}
                value={deleteWord}
                onChange={(e) => setDeleteWord(e.target.value)}
                className={inputClass}
                autoComplete="off"
              />
            )}
          </Field>
        </div>
      </Confirm>
    ) : null;

  if (mode === 'profile') {
    return (
      <div className="space-y-7">
        <PageTitle back={<BackButton fallback="/me" />}>{t('Edit profile')}</PageTitle>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setPicking(true)}
            aria-label={t('Change picture')}
            className="press rounded-full"
          >
            <Avatar profile={draft} email={email} className="size-24 text-5xl" />
          </button>
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="press min-h-11 text-sm font-medium text-emerald-strong dark:text-emerald"
          >
            {t('Change picture')}
          </button>
        </div>

        <List>
          <InputRow
            label={t('Nickname')}
            maxLength={20}
            placeholder={t('What should we call you?')}
            value={draft.nickname ?? ''}
            onChange={(e) => setDraft({ ...draft, nickname: e.target.value })}
          />
        </List>

        {picking && (
          <AvatarSheet
            draft={draft}
            email={email}
            onPick={(next) => {
              setDraft(next);
              setPicking(false);
            }}
            onClose={() => setPicking(false)}
          />
        )}

        {saveBar}
      </div>
    );
  }

  if (mode === 'plan') {
    const rates = RATE_OPTIONS[draft.goal];
    const fieldError = (field: string) =>
      invalid === field && (
        <p className="mt-1 text-sm text-[#c4001a] dark:text-[#ff7b74]">{fieldMessage(field)}</p>
      );
    return (
      <div className="space-y-7">
        <PageTitle
          back={<BackButton fallback="/me" />}
          sub={t('Your daily calorie target is worked out from these answers.')}
        >
          {t('Goal & lifestyle')}
        </PageTitle>
        <section>
          <h2 className={formTitleClass}>{t('Your goal')}</h2>
          <Choices
            label={t('Your goal')}
            value={draft.goal}
            options={[
              {
                value: 'fat_loss',
                label: t('Lose fat'),
                sub: t('Eat a little less than you burn'),
              },
              { value: 'maintain', label: t('Maintain'), sub: t('Keep your weight steady') },
              {
                value: 'muscle_gain',
                label: t('Build muscle'),
                sub: t('More protein, a small surplus'),
              },
              {
                value: 'weight_gain',
                label: t('Gain weight'),
                sub: t('Eat a little more than you burn'),
              },
            ]}
            onPick={(g) =>
              setDraft({ ...draft, goal: g, ratePctPerWeek: RATE_PCT_PER_WEEK[g].default })
            }
          />
          {goalKgMisfits && (
            <div className="mt-3">
              <Notice>
                {t(
                  'Your target weight does not fit this goal, so it is removed when you save. You can set a new one on the Me page.',
                )}
              </Notice>
            </div>
          )}
        </section>

        {draft.goal !== 'maintain' && (
          <section>
            <h2 className={formTitleClass}>{t('Pace')}</h2>
            <Segmented
              strong
              label={t('Pace')}
              value={String(draft.ratePctPerWeek)}
              options={rates.map((r) => ({ value: String(r), label: PACE_LABELS[r]! }))}
              onChange={(v) => set('ratePctPerWeek', Number(v))}
            />
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {weight && !profile.hideNumbers
                ? t('About {kg} kg a week ({r}% of your weight).', {
                    kg: ((draft.ratePctPerWeek / 100) * weight).toFixed(2),
                    r: draft.ratePctPerWeek,
                  })
                : t('{r}% of your weight a week.', { r: draft.ratePctPerWeek })}
              {gap()}
              {draft.ratePctPerWeek === RATE_PCT_PER_WEEK[draft.goal].default
                ? t('Recommended for most people.')
                : t('A slower pace is easier to keep up and helps you keep muscle.')}
            </p>
          </section>
        )}

        <section>
          <h2 className={formTitleClass}>{t('How active are you?')}</h2>
          <Choices
            label={t('How active are you?')}
            value={draft.activityLevel}
            options={(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((a) => ({
              value: a,
              label: ACTIVITY_LABELS[a].name,
              sub: ACTIVITY_LABELS[a].hint,
            }))}
            onPick={(v) => set('activityLevel', v)}
          />
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {t('Count your job and exercise together.')}
          </p>
        </section>
        <section>
          <h2 className={formTitleClass}>{t('Body details')}</h2>
          <Segmented<FormulaSex>
            strong
            label={t('Sex')}
            value={draft.formulaSex}
            options={[
              { value: 'male', label: t('Male') },
              { value: 'female', label: t('Female') },
              { value: 'neutral', label: t('Prefer not to say') },
            ]}
            onChange={(v) => set('formulaSex', v)}
          />
          <p className="mt-2 mb-3 text-sm text-slate-600 dark:text-slate-300">
            {t(
              'Only for the calorie estimate. If you prefer not to say, we use the average of the male and female formulas.',
            )}
          </p>
          <div className={rowsClass}>
            <div>
              <button
                type="button"
                aria-expanded={dating}
                onClick={() => setDating((v) => !v)}
                className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-[1.0625rem]"
              >
                {t('Date of birth')}
                <span className="flex items-center gap-1.5 text-emerald-strong dark:text-emerald">
                  {longDate(draft.birthDate)}
                  <Glyph name="calendar" className="size-5" />
                </span>
              </button>
              {dating && (
                <div className="animate-fade pb-4">
                  <MonthCalendar
                    value={draft.birthDate}
                    max={today}
                    oldest={Number(today.slice(0, 4)) - INPUT_LIMITS.age.max}
                    onPick={(v) => {
                      set('birthDate', v);
                      setDating(false);
                    }}
                  />
                </div>
              )}
              {fieldError('birthDate')}
            </div>
            <Stepper
              label={t('Height')}
              unit="cm"
              step={1}
              fallback={profile.heightCm}
              value={heightText}
              onChange={setHeightText}
              error={invalid === 'heightCm' ? fieldMessage('heightCm') : null}
            />
            <button
              type="button"
              onClick={() => setWeighing(true)}
              className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-[1.0625rem] hover:opacity-60"
            >
              <span>{t('Current weight')}</span>
              <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                {profile.hideNumbers ? t('Hidden') : t('{v1} kg', { v1: fmt1(weight) })}
                <Glyph name="chevronRight" className="size-4 text-slate-400" />
              </span>
            </button>
          </div>
        </section>

        <section>
          <h2 className={formTitleClass}>{t('Health conditions (optional)')}</h2>
          <CheckList
            label={t('Health conditions (optional)')}
            hidden
            hint={t(
              'Some conditions need a different calorie or protein target, so we ask only for that. Your answers are kept with your own records, and only you can see them.',
            )}
            options={[
              {
                key: 'pregnantOrLactating',
                label: t('Pregnant or breastfeeding'),
                checked: draft.screening.pregnantOrLactating,
              },
              {
                key: 'eatingDisorderHistory',
                label: t('Eating disorder'),
                sub: t('diagnosed or in treatment'),
                checked: draft.screening.eatingDisorderHistory,
              },
              {
                key: 'kidneyDisease',
                label: t('Kidney disease'),
                checked: draft.screening.kidneyDisease,
              },
            ]}
            onToggle={(k, v) => set('screening', { ...draft.screening, [k]: v })}
          />
        </section>

        {saveBar}
        {weighing && <WeighInSheet onClose={() => setWeighing(false)} />}
      </div>
    );
  }

  if (mode === 'targets') {
    return (
      <TargetsPage
        back={<BackButton fallback="/me" />}
        profile={profile}
        target={target}
        targets={s.targets}
        weight={weight}
        today={today}
      />
    );
  }

  if (mode === 'weights')
    return <WeightsPage s={s} today={today} back={<BackButton fallback="/me" />} />;

  if (mode === 'reminders') {
    return (
      <div className="space-y-7">
        <PageTitle back={<BackButton fallback="/me" />}>{t('Reminders')}</PageTitle>
        <RemindersCard />
      </div>
    );
  }

  if (mode === 'data') {
    return (
      <div className="space-y-7">
        <PageTitle back={<BackButton fallback="/me" />}>{t('Privacy & data')}</PageTitle>
        <List
          title={t('Your data')}
          footer={
            signedIn
              ? [
                  t(
                    'Your data is in your account (servers in Singapore) and on this device. Only you can see it.',
                  ),
                  SYNC_TEXT[sync.status],
                ].join(' ')
              : isPersistent()
                ? t(
                    "Your data is only on this device. Sign up so you don't lose it if you change phones.",
                  )
                : t("This browser can't save data (maybe private browsing).")
          }
        >
          <Row to="/me/report" title={t('Download my data')} value="PDF" />
        </List>
        <List title={t('Delete data')}>
          <button
            type="button"
            aria-label={t('Delete all health records')}
            className={rowButtonClass}
            onClick={() => {
              closeDanger();
              setDanger('records');
            }}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[1.0625rem] text-[#c4001a] dark:text-[#ff7b74]">
                {t('Delete all my logs')}
              </span>
              <span className="block text-sm text-slate-500 dark:text-slate-400">
                {t('Removes your food and weight logs. Your account, profile and plan stay.')}
              </span>
            </span>
          </button>
          {!signedIn && (
            <button
              type="button"
              className={rowButtonClass}
              onClick={() => {
                closeDanger();
                setDanger('device');
              }}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[1.0625rem] text-[#c4001a] dark:text-[#ff7b74]">
                  {t('Delete everything on this device')}
                </span>
                <span className="block text-sm text-slate-500 dark:text-slate-400">
                  {t('Removes everything saved on this device, and you start over.')}
                </span>
              </span>
            </button>
          )}
          {signedIn && (
            <button
              type="button"
              className={rowButtonClass}
              onClick={() => {
                closeDanger();
                setDanger('account');
              }}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[1.0625rem] text-[#c4001a] dark:text-[#ff7b74]">
                  {t('Delete account')}
                </span>
                <span className="block text-sm text-slate-500 dark:text-slate-400">
                  {t("Removes your account, login and all your data. This can't be undone.")}
                </span>
              </span>
            </button>
          )}
        </List>
        {dangerAsk}
      </div>
    );
  }

  if (mode === 'help') {
    return (
      <div className="space-y-7">
        <PageTitle back={<BackButton fallback="/me" />}>{t('Help & support')}</PageTitle>
        <FaqGroups />
        <List title={t('Read more')}>
          <Row to="/how-we-calculate" title={t('How we calculate')} />
          <Row to="/legal/disclaimer" title={t('Health disclaimer')} />
        </List>
      </div>
    );
  }

  if (mode === 'about') {
    return (
      <div className="space-y-7">
        <PageTitle back={<BackButton fallback="/me" />}>{t('About EatHealthee')}</PageTitle>
        <div className="flex flex-col items-center gap-1 py-4 text-center">
          <Logo className="size-20" />
          <p className="mt-3 text-[1.375rem] leading-tight font-bold">{t('EatHealthee')}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('Version {v}', { v: __APP_VERSION__ })}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">© 2026 EatHealthee</p>
        </div>
        <List>
          <Row to="/legal/credits" title={t('Data sources')} />
        </List>
        {!DEMO && (
          <List
            footer={t(
              'Shows the app filled with invented records in this tab. Your own records are not touched.',
            )}
          >
            <button
              type="button"
              onClick={enterDemo}
              className="flex min-h-12 w-full items-center text-left text-[1.0625rem] text-emerald-strong dark:text-emerald"
            >
              {t('Look at the sample account')}
            </button>
          </List>
        )}
      </div>
    );
  }

  const hide = profile.hideNumbers;
  const googleOnly = signedIn && String(auth.user.app_metadata?.providers ?? '') === 'google';

  const logoutAsk = leaving && (
    <Confirm
      title={t('Log out of your account?')}
      action={t('Log out')}
      busyLabel={t('Logging out…')}
      busy={busy}
      onClose={() => setLeaving(false)}
      onAction={async () => {
        setBusy(true);
        const problem = await signOut();
        if (!problem) return navigate('/welcome', { replace: true });
        setBusy(false);
        setLeaving(false);
        toast({ text: problem });
      }}
    />
  );

  return (
    <div className="space-y-7">
      <PageTitle>{t('Me')}</PageTitle>

      <div>
        <Link
          to="/me/profile"
          aria-label={t('Edit profile')}
          className="flex items-center gap-4 transition-opacity hover:opacity-70 active:opacity-40"
        >
          <Avatar profile={profile} email={email} className="size-20 text-4xl" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[1.25rem] leading-tight font-semibold">
              {profile.nickname ?? (signedIn ? t('No nickname yet') : t('Guest'))}
            </span>
            <span className="mt-1 block truncate text-sm text-slate-600 dark:text-slate-300">
              {signedIn ? email : t('Not logged in')}
            </span>
            <span className="mt-1 block text-sm font-medium text-emerald-strong dark:text-emerald">
              {t('Edit profile')}
            </span>
          </span>
          <Glyph name="chevronRight" className="size-4 shrink-0 text-slate-400" />
        </Link>
        {/* Only when something is wrong. */}
        {signedIn && (sync.status === 'offline' || sync.status === 'error') && (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {SYNC_TEXT[sync.status]}
          </p>
        )}
        {!signedIn && (
          <div className="mt-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t(
                "Your data is only on this device. Sign up so you don't lose it if you change phones.",
              )}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <Link to="/signup" className={`${pillClass} bg-action text-white`}>
                {t('Sign up')}
              </Link>
              <Link
                to="/login"
                className={`${pillClass} bg-slate-100 text-emerald-strong dark:bg-slate-700 dark:text-emerald`}
              >
                {t('Log in')}
              </Link>
            </div>
          </div>
        )}
      </div>

      <section aria-label={t('My goals')} className={mintClass}>
        <h2 className="text-[1.0625rem] font-semibold">{t('My goals')}</h2>
        <div className="mt-2 grid grid-cols-2 divide-x divide-slate-300/70 dark:divide-white/15">
          <Link to="/me/targets" state={{ from: '/me' }} className={goalClass}>
            <GoalFigure
              label={t('Daily calories')}
              value={!hide && target ? t('{n} kcal', { n: fmtInt(target.caloriesKcal) }) : null}
            />
          </Link>
          {profile.goal !== 'maintain' && (
            <button type="button" onClick={() => setAiming(true)} className={goalClass}>
              <GoalFigure
                label={t('Target weight')}
                value={
                  hide
                    ? null
                    : profile.targetWeightKg !== undefined
                      ? t('{v1} kg', { v1: fmt1(profile.targetWeightKg) })
                      : t('Not set')
                }
              />
            </button>
          )}
        </div>
        <Link to="/me/plan" className={`${textLinkClass} mt-1 -mb-2 gap-1`}>
          {t('Edit goals')}
          <Glyph name="chevronRight" className="size-4" />
        </Link>
      </section>

      <List title={t('My plan')}>
        <Row
          icon="target"
          to="/me/plan"
          title={t('Goal & lifestyle')}
          value={GOAL_LABELS[profile.goal]}
        />
        <Row icon="fork" to="/me/targets" title={t('Daily nutrition targets')} />
        <Row
          icon="scale"
          to="/me/weights"
          title={t('Weight log')}
          value={hide || !weight ? undefined : t('{v1} kg', { v1: fmt1(weight) })}
        />
      </List>
      <List
        title={t('Preferences')}
        footer={t(
          'Hiding calories and weight helps if the numbers stress you out, or someone can see your screen. Your records are kept.',
        )}
      >
        {/* Each language is named in itself, so it can be found in either language. */}
        <SegmentRow<Lang>
          icon="globe"
          label={t('Language')}
          value={lang}
          options={[
            { value: 'en', label: 'English' },
            { value: 'zh', label: '中文' },
          ]}
          onChange={(l) => {
            setLang(l);
            update((x) => setLanguage(x, l));
          }}
        />
        <SegmentRow<Theme>
          icon="moon"
          label={t('Appearance')}
          value={theme}
          options={[
            { value: 'system', label: t('System') },
            { value: 'light', label: t('Light') },
            { value: 'dark', label: t('Dark') },
          ]}
          onChange={setTheme}
        />
        <Row
          icon="bell"
          to="/me/reminders"
          title={t('Reminders')}
          value={outdated(loadReminders()) ? t('Needs an update') : undefined}
        />
        <ToggleRow
          icon="eyeOff"
          label={t('Hide calories and weight')}
          checked={hide}
          onChange={(v) => update((x) => setHideNumbers(x, v))}
        />
      </List>
      <List title={t('Account')}>
        {signedIn && !DEMO && !googleOnly && (
          <Row icon="lock" to="/me/password" title={t('Change password')} />
        )}
        <Row icon="download" to="/me/data" title={t('Privacy & data')} />
        {signedIn && (
          <button
            type="button"
            onClick={() => setLeaving(true)}
            className="flex min-h-12 w-full items-center gap-3 text-left text-[1.0625rem] text-[#c4001a] transition-opacity active:opacity-40 dark:text-[#ff7b74]"
          >
            <Glyph name="logout" className="size-5.5" />
            {t('Log out')}
          </button>
        )}
      </List>

      <List title={t('Support & legal')}>
        <Row icon="help" to="/me/help" title={t('Help & support')} />
        <Row icon="shield" to="/legal/privacy" title={t('Privacy policy')} />
        <Row icon="doc" to="/legal/terms" title={t('Terms of Service')} />
        <Row icon="info" to="/me/about" title={t('About EatHealthee')} />
      </List>

      {logoutAsk}
      {aiming && <GoalWeightSheet onClose={() => setAiming(false)} />}
    </div>
  );
}
