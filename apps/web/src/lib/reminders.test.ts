import { describe, expect, it } from 'vitest';
import { setLang } from './i18n';
import {
  currentReminders,
  DEFAULT_REMINDERS,
  loadReminders,
  markAdded,
  outdated,
  remindersIcs,
  saveReminders,
  timeText,
} from './reminders';

describe('calendar reminders', () => {
  it('builds one daily event with an alert for each enabled reminder', () => {
    const reminders = DEFAULT_REMINDERS.map((r) => (r.id === 'lunch' ? { ...r, on: false } : r));
    const ics = remindersIcs(
      reminders,
      '2026-10-16',
      'https://app.eathealthee.workers.dev/today',
      new Date(Date.UTC(2026, 9, 15, 10, 0, 0)),
    );
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain('DTSTART:20261016T073000');
    expect(ics).toContain('DURATION:PT5M');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('TRIGGER:PT0M');
    expect(ics).toContain('SUMMARY:EatHealthee: Log your dinner');
    expect(ics).not.toContain('Log your lunch');
    expect(ics).toContain('DTSTAMP:20261015T100000Z');
  });

  it('uses a duration, so a reminder just before midnight stays valid', () => {
    const ics = remindersIcs(
      [{ id: 'dinner', label: 'Dinner', title: 'Log your dinner', time: '23:58', on: true }],
      '2026-10-16',
      'https://x.test',
    );
    expect(ics).toContain('DTSTART:20261016T235800');
    expect(ics).not.toContain('DTEND');
  });

  it('writes the reminders in the chosen language and keeps every line within 75 bytes', () => {
    setLang('zh');
    const ics = remindersIcs(
      currentReminders(loadReminders()),
      '2026-10-16',
      'https://eathealthee-preview.eathealthee.workers.dev/today',
    );
    setLang('en');
    expect(ics).toContain('SUMMARY:EatHealthee: 记录午餐');
    expect(ics.replace(/\r\n /g, '')).toContain('打开 EatHealthee：https://');
    expect(ics).not.toMatch(/Log your|Weigh yourself|Open /);
    for (const line of ics.split('\r\n'))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it('starts a Monday to Friday reminder on a weekday', () => {
    const ics = remindersIcs(
      currentReminders(loadReminders()),
      '2026-10-17', // a Saturday
      'https://x.test',
      new Date(),
      'weekdays',
    );
    expect(ics).toContain('DTSTART:20261019T073000');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
  });

  it('remembers the choices and notices when the calendar is out of date', () => {
    const s = markAdded(
      { repeat: 'daily', times: { lunch: { time: '12:15', on: true } } },
      '2026-10-16',
    );
    saveReminders(s);
    expect(loadReminders()).toEqual(s);
    expect(outdated(s)).toBeNull();
    setLang('zh');
    expect(outdated(s)).toBe('language');
    expect(timeText('13:00')).toMatch(/^下午/);
    setLang('en');
    expect(outdated({ ...s, repeat: 'weekdays' })).toBe('times');
    localStorage.clear();
  });
});
