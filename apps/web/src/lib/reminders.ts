import { addDays } from '@fittrack/engine';
import { getLang, locale, t, tr, type Lang } from './i18n';
// Daily reminders through the phone's own calendar: we build a standard .ics file with
// repeating events and an alert at the event time. No server and no notification
// permission is needed, and the user can change or delete them in their calendar app.

export type ReminderId = 'weigh' | 'breakfast' | 'lunch' | 'dinner';

export interface Reminder {
  id: ReminderId;
  label: string;
  title: string;
  /** "HH:MM", 24-hour, local time. */
  time: string;
  on: boolean;
}

export const DEFAULT_REMINDERS: Reminder[] = tr([
  { id: 'weigh', label: 'Weigh-in', title: 'Weigh yourself', time: '07:30', on: true },
  { id: 'breakfast', label: 'Breakfast', title: 'Log your breakfast', time: '08:30', on: true },
  { id: 'lunch', label: 'Lunch', title: 'Log your lunch', time: '13:00', on: true },
  { id: 'dinner', label: 'Dinner', title: 'Log your dinner', time: '19:30', on: true },
]);

export type Repeat = 'daily' | 'weekdays';

/** What was put in the calendar last, to notice when it no longer matches. */
interface Added {
  on: string;
  lang: Lang;
  key: string;
}

export interface ReminderSettings {
  repeat: Repeat;
  times: Partial<Record<ReminderId, Pick<Reminder, 'time' | 'on'>>>;
  added?: Added;
}

// The calendar is on this device, so the choices stay here too and are not synced.
export const REMINDERS_KEY = 'eathealthee:reminders';

export function loadReminders(): ReminderSettings {
  const empty: ReminderSettings = { repeat: 'daily', times: {} };
  try {
    const v = JSON.parse(
      localStorage.getItem(REMINDERS_KEY) ?? 'null',
    ) as Partial<ReminderSettings> | null;
    if (!v || typeof v !== 'object') return empty;
    const times: ReminderSettings['times'] = {};
    for (const { id } of DEFAULT_REMINDERS) {
      const x = v.times?.[id];
      if (x && /^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))
        times[id] = { time: x.time, on: x.on === true };
    }
    return {
      repeat: v.repeat === 'weekdays' ? 'weekdays' : 'daily',
      times,
      ...(v.added && { added: v.added }),
    };
  } catch {
    return empty;
  }
}

export function saveReminders(s: ReminderSettings) {
  try {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(s));
  } catch {
    // storage blocked: the choices last until the page is closed
  }
}

/** The four reminders with the chosen times, named in the language in use now. */
export function currentReminders(s: ReminderSettings): Reminder[] {
  return DEFAULT_REMINDERS.map((r) => ({ ...r, ...s.times[r.id] }));
}

const keyOf = (s: ReminderSettings) =>
  [s.repeat, ...currentReminders(s).map((r) => (r.on ? r.time : '-'))].join(' ');

export function markAdded(s: ReminderSettings, today: string): ReminderSettings {
  return { ...s, added: { on: today, lang: getLang(), key: keyOf(s) } };
}

/** Why the calendar no longer matches this page, or null when it does (or nothing was added). */
export function outdated(s: ReminderSettings): 'language' | 'times' | null {
  if (!s.added) return null;
  if (s.added.key !== keyOf(s)) return 'times';
  return s.added.lang === getLang() ? null : 'language';
}

/** "7:30 am" or "上午7:30". The phone's own time field ignores the language of the app. */
export function timeText(time: string): string {
  return new Date(`2026-01-01T${time}:00`).toLocaleTimeString(locale(), {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/** Lines over 75 bytes continue on the next line after a space (RFC 5545). */
function fold(line: string): string {
  const bytes = new TextEncoder();
  let out = '';
  let size = 0;
  for (const ch of line) {
    const n = bytes.encode(ch).length;
    if (size + n > 75) {
      out += '\r\n ';
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Escapes text for an iCalendar TEXT value. */
function esc(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * An iCalendar file with one repeating event per enabled reminder, starting `startDate`
 * (YYYY-MM-DD). Times are "floating" (no time zone), so they follow the phone's clock.
 */
export function remindersIcs(
  reminders: Reminder[],
  startDate: string,
  appUrl: string,
  now = new Date(),
  repeat: Repeat = 'daily',
): string {
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  // The first event must itself be on a weekday when only weekdays are wanted.
  let first = startDate;
  while (repeat === 'weekdays' && [0, 6].includes(new Date(`${first}T12:00:00`).getDay()))
    first = addDays(first, 1);
  const day = first.replace(/-/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EatHealthee//Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];
  for (const r of reminders.filter((x) => x.on)) {
    const [h, m] = r.time.split(':').map(Number) as [number, number];
    lines.push(
      'BEGIN:VEVENT',
      `UID:eathealthee-${r.id}@eathealthee.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${day}T${pad(h)}${pad(m)}00`,
      'DURATION:PT5M',
      repeat === 'weekdays' ? 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR' : 'RRULE:FREQ=DAILY',
      // A later file is a newer version of the same event.
      `SEQUENCE:${Math.floor(now.getTime() / 60000)}`,
      `SUMMARY:${esc(`EatHealthee: ${r.title}`)}`,
      `DESCRIPTION:${esc(t('Open EatHealthee: {url}', { url: appUrl }))}`,
      `URL:${appUrl}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(r.title)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
