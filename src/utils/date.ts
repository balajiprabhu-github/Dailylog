/**
 * Returns local date string in YYYY-MM-DD format (avoids UTC offset bugs).
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns YYYY-MM from a YYYY-MM-DD date string.
 */
export function getMonthFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

/**
 * Shifts a YYYY-MM-DD date string by deltaDays (positive or negative).
 */
export function shiftDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateString(dt);
}

/**
 * Formats a 24-hour integer (0-24) to 12-hour AM/PM string like "4:00 AM".
 */
export function formatHour12(hour24: number): string {
  const normalized = ((hour24 % 24) + 24) % 24;
  const period = normalized >= 12 ? 'PM' : 'AM';
  const hour12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${hour12}:00 ${period}`;
}

/**
 * Formats an hour slot range, e.g., 4 -> "4:00 AM - 5:00 AM".
 */
export function formatHourSlot(startHour: number): string {
  return `${formatHour12(startHour)} - ${formatHour12(startHour + 1)}`;
}

/**
 * Generates ordered list of hour slot labels from activeStartHour to activeEndHour (exclusive).
 * Default 4..21 produces 17 slots: "4:00 AM - 5:00 AM" ... "8:00 PM - 9:00 PM".
 */
export function generateHourSlots(startHour: number, endHour: number): string[] {
  const safeStart = Math.max(0, Math.min(23, startHour));
  const safeEnd = Math.max(safeStart + 1, Math.min(24, endHour));
  const slots: string[] = [];
  for (let h = safeStart; h < safeEnd; h++) {
    slots.push(formatHourSlot(h));
  }
  return slots;
}

/**
 * Formats YYYY-MM-DD into a readable label, e.g., "Thu, Dec 10, 2026".
 */
export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Formats YYYY-MM into a readable month label, e.g., "December 2026".
 */
export function formatDisplayMonth(monthStr: string): string {
  const [y, m] = monthStr.split('-').map(Number);
  if (!y || !m) return monthStr;
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}
