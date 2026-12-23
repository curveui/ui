/** Days are "2026-12-18" and months "2026-12", so nothing here depends on a time zone. */
const two = (n: number) => String(n).padStart(2, "0");
const at = (day: string) => new Date(`${day}T00:00:00Z`);
const keep = (d: Date) => d.toISOString().slice(0, 10);

export const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const addDays = (day: string, n: number) => { const d = at(day); d.setUTCDate(d.getUTCDate() + n); return keep(d); };
export const addMonths = (month: string, n: number) => { const d = at(`${month}-01`); d.setUTCMonth(d.getUTCMonth() + n); return keep(d).slice(0, 7); };
const lastOf = (month: string) => Number(addDays(`${addMonths(month, 1)}-01`, -1).slice(8));
/** The same day in another month, or that month's last day when it is shorter. */
export const sameDay = (day: string, month: string) => `${month}-${two(Math.min(Number(day.slice(8)), lastOf(month)))}`;
/** Making a formatter is slow, and a page needs dozens, so each kind is made once. */
const formats = new Map<string, Intl.DateTimeFormat>();
export function show(day: string, locale: string, options: Intl.DateTimeFormatOptions) {
  const key = locale + JSON.stringify(options);
  let format = formats.get(key);
  if (!format) formats.set(key, (format = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" })));
  return format.format(at(day));
}

/** The weeks a month's page shows, with the days that fill its first and last week. */
export function weeksOf(month: string, weekStartsOn: number) {
  const first = `${month}-01`, start = addDays(first, -((at(first).getUTCDay() - weekStartsOn + 7) % 7)), weeks: string[][] = [];
  for (let day = start; day.slice(0, 7) <= month; day = addDays(day, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  return weeks;
}
