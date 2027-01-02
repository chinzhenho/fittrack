import { addDays } from '@fittrack/engine';
import { getLang, t } from './i18n';

/** Today's date in the browser's time zone as YYYY-MM-DD. */
export function localToday(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** A date from the address bar; anything that is not a real day up to today counts as today. */
export function dayFromUrl(value: string | null, today: string): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value > today) return today;
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  return localToday(new Date(y, m - 1, d)) === value ? value : today;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/** "Today", "Yesterday", or e.g. "Tue, 13 Oct"; long ago "13 Oct 2025". */
export function formatDay(date: string, today = localToday()): string {
  if (date === today) return t('Today');
  if (date === addDays(today, -1)) return t('Yesterday');
  return isLongAgo(date, today) ? longDate(date) : formatDateFull(date);
}

/** So far back that the day and month alone could be taken for this year's. */
const isLongAgo = (date: string, today: string) => date < addDays(today, -300);

/** The day and month, with the year for a day long ago. */
export function pastDate(date: string, today: string): string {
  return isLongAgo(date, today) ? longDate(date) : shortDate(date);
}

/** The same inside a sentence: "today", not "Today". */
export function dayInText(date: string, today: string): string {
  const day = formatDay(date, today);
  return date >= addDays(today, -1) ? day.toLowerCase() : day;
}

/** Full date, e.g. "Tue, 13 Oct" or "10月13日 周二", without the Today/Yesterday shortcut. */
export function formatDateFull(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const wd = new Date(y, m - 1, d).getDay();
  return getLang() === 'zh'
    ? `${m}月${d}日 ${WEEKDAYS_ZH[wd]}`
    : `${WEEKDAYS[wd]}, ${d} ${MONTHS[m - 1]}`;
}

/** Day and month, e.g. "13 Oct" or "10月13日". */
export function shortDate(date: string): string {
  const m = Number(date.slice(5, 7));
  const d = Number(date.slice(8));
  return getLang() === 'zh' ? `${m}月${d}日` : `${d} ${MONTHS[m - 1]}`;
}

/** "15 Mar 2027" or "2027年3月15日". */
export function longDate(date: string): string {
  const y = date.slice(0, 4);
  return getLang() === 'zh' ? `${y}年${shortDate(date)}` : `${shortDate(date)} ${y}`;
}

/** The twelve months as they are written in a list, e.g. "Mar" or "3月". */
export function monthNames(): string[] {
  return getLang() === 'zh' ? MONTHS.map((_, i) => `${i + 1}月`) : MONTHS;
}

/** The short name of the day of the week. */
export function weekday(date: string): string {
  return (getLang() === 'zh' ? WEEKDAYS_ZH : WEEKDAYS)[new Date(`${date}T00:00:00`).getDay()]!;
}
