/** Date and hour helpers. Daily Pal keys days by the local date (YYYY-MM-DD). */

export function nowInZone(timeZone: string, now: Date = new Date()): { date: string; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    hour: Number(get('hour')),
    minute: Number(get('minute')),
  };
}

export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function shiftDate(date: string, deltaDays: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function daysBetweenInclusive(start: string, end: string): number {
  const toMs = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toMs(end) - toMs(start)) / 86_400_000) + 1;
}

export function formatHour12(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24;
  const period = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:00 ${period}`;
}

/** Same label the web app uses, e.g. 4 -> "4:00 AM - 5:00 AM". */
export function formatHourSlot(startHour: number): string {
  return `${formatHour12(startHour)} - ${formatHour12(startHour + 1)}`;
}

/** Start hour (0-23) of a slot label such as "4:00 PM - 5:00 PM", or null. */
export function slotStartHour(slot: string): number | null {
  const m = /^(\d{1,2}):00\s*(AM|PM)/i.exec(slot.trim());
  if (!m) return null;
  const h = Number(m[1]) % 12;
  return m[2].toUpperCase() === 'PM' ? h + 12 : h;
}
