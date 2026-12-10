import {
  ALIGNMENT_OPTIONS,
  type DailyLog,
  FOCUS_LEVELS,
  type FocusLevel,
  type HabitAlignment,
  type HourlyEntry,
} from '../types/log';
import { getMonthFromDate, shiftDate } from './date';

export interface CategoryStat {
  category: string;
  hours: number;
  pctOfDay: number; // out of total active slots (daily) or logged hours (monthly)
}

export interface DailyMetrics {
  loggedHours: number;
  totalSlots: number;
  focusHours: number;
  flawHours: number;
  alignedHours: number;
  alignmentPct: number;
  categoryBreakdown: CategoryStat[];
}

export interface MonthlyCategoryStat {
  category: string;
  totalHours: number;
  pctOfLogged: number;
  avgHrsPerDay: number;
}

export interface BreakdownStat {
  label: string;
  hours: number;
  pctOfLogged: number;
}

export interface MonthlyMetrics {
  month: string;
  daysLogged: number;
  totalHoursLogged: number;
  focusHours: number;
  flawHours: number;
  alignedHours: number;
  alignmentPct: number;
  categoryBreakdown: MonthlyCategoryStat[];
  focusBreakdown: BreakdownStat[];
  alignmentBreakdown: BreakdownStat[];
}

export interface FlattenedHourlyRow {
  month: string;
  date: string;
  hourSlot: string;
  task: string;
  categories: string[];
  focus: FocusLevel | '';
  alignment: HabitAlignment | '';
  notes: string;
}

export interface FlattenedRetroRow {
  month: string;
  date: string;
  topWin: string;
  flawBottleneck: string;
  tomorrowsAdjustment: string;
}

export function isEntryLogged(entry: HourlyEntry): boolean {
  return (
    entry.categories.length > 0 ||
    entry.task.trim().length > 0 ||
    entry.focus !== '' ||
    entry.alignment !== ''
  );
}

export function computeDailyMetrics(
  log: DailyLog,
  totalSlots: number
): DailyMetrics {
  let loggedHours = 0;
  let focusHours = 0;
  let flawHours = 0;
  let alignedHours = 0;
  const catMap = new Map<string, number>();

  for (const entry of log.entries) {
    if (!isEntryLogged(entry)) continue;
    loggedHours += 1;

    if (entry.focus === 'High Focus') {
      focusHours += 1;
    }
    if (entry.alignment === 'Flaw / Leak') {
      flawHours += 1;
    } else if (entry.alignment === 'Aligned') {
      alignedHours += 1;
    }

    if (entry.categories.length > 0) {
      const weight = 1 / entry.categories.length;
      for (const cat of entry.categories) {
        catMap.set(cat, (catMap.get(cat) ?? 0) + weight);
      }
    }
  }

  const alignmentPct =
    loggedHours > 0 ? Math.round((alignedHours / loggedHours) * 100) : 0;

  const denom = totalSlots > 0 ? totalSlots : 17;
  const categoryBreakdown: CategoryStat[] = Array.from(catMap.entries())
    .map(([category, hours]) => ({
      category,
      hours: Math.round(hours * 10) / 10,
      pctOfDay: Math.round((hours / denom) * 1000) / 10,
    }))
    .sort((a, b) => b.hours - a.hours || a.category.localeCompare(b.category));

  return {
    loggedHours,
    totalSlots,
    focusHours,
    flawHours,
    alignedHours,
    alignmentPct,
    categoryBreakdown,
  };
}

export function computeMonthlyMetrics(
  dailyLogs: Record<string, DailyLog>,
  month: string
): MonthlyMetrics {
  const matchingDates = Object.keys(dailyLogs)
    .filter((date) => getMonthFromDate(date) === month)
    .sort();

  let daysLogged = 0;
  let totalHoursLogged = 0;
  let focusHours = 0;
  let flawHours = 0;
  let alignedHours = 0;

  const catMap = new Map<string, number>();
  const focusMap = new Map<FocusLevel, number>(
    FOCUS_LEVELS.map((f) => [f, 0])
  );
  const alignMap = new Map<HabitAlignment, number>(
    ALIGNMENT_OPTIONS.map((a) => [a, 0])
  );

  for (const date of matchingDates) {
    const log = dailyLogs[date];
    const loggedEntries = log.entries.filter(isEntryLogged);
    const hasRetro =
      log.retrospection.topWin.trim() !== '' ||
      log.retrospection.flawBottleneck.trim() !== '' ||
      log.retrospection.tomorrowsAdjustment.trim() !== '';

    if (loggedEntries.length > 0 || hasRetro) {
      daysLogged += 1;
    }

    for (const entry of loggedEntries) {
      totalHoursLogged += 1;

      if (entry.focus) {
        focusMap.set(entry.focus, (focusMap.get(entry.focus) ?? 0) + 1);
        if (entry.focus === 'High Focus') focusHours += 1;
      }

      if (entry.alignment) {
        alignMap.set(
          entry.alignment,
          (alignMap.get(entry.alignment) ?? 0) + 1
        );
        if (entry.alignment === 'Flaw / Leak') flawHours += 1;
        if (entry.alignment === 'Aligned') alignedHours += 1;
      }

      if (entry.categories.length > 0) {
        const weight = 1 / entry.categories.length;
        for (const cat of entry.categories) {
          catMap.set(cat, (catMap.get(cat) ?? 0) + weight);
        }
      }
    }
  }

  const alignmentPct =
    totalHoursLogged > 0
      ? Math.round((alignedHours / totalHoursLogged) * 100)
      : 0;

  const categoryBreakdown: MonthlyCategoryStat[] = Array.from(catMap.entries())
    .map(([category, hours]) => ({
      category,
      totalHours: Math.round(hours * 10) / 10,
      pctOfLogged:
        totalHoursLogged > 0
          ? Math.round((hours / totalHoursLogged) * 1000) / 10
          : 0,
      avgHrsPerDay:
        daysLogged > 0 ? Math.round((hours / daysLogged) * 10) / 10 : 0,
    }))
    .sort(
      (a, b) =>
        b.totalHours - a.totalHours || a.category.localeCompare(b.category)
    );

  const focusBreakdown: BreakdownStat[] = FOCUS_LEVELS.map((level) => {
    const hours = focusMap.get(level) ?? 0;
    return {
      label: level,
      hours,
      pctOfLogged:
        totalHoursLogged > 0
          ? Math.round((hours / totalHoursLogged) * 1000) / 10
          : 0,
    };
  });

  const alignmentBreakdown: BreakdownStat[] = ALIGNMENT_OPTIONS.map((opt) => {
    const hours = alignMap.get(opt) ?? 0;
    return {
      label: opt,
      hours,
      pctOfLogged:
        totalHoursLogged > 0
          ? Math.round((hours / totalHoursLogged) * 1000) / 10
          : 0,
    };
  });

  return {
    month,
    daysLogged,
    totalHoursLogged,
    focusHours,
    flawHours,
    alignedHours,
    alignmentPct,
    categoryBreakdown,
    focusBreakdown,
    alignmentBreakdown,
  };
}

export function flattenHourlyHistory(
  dailyLogs: Record<string, DailyLog>
): FlattenedHourlyRow[] {
  const rows: FlattenedHourlyRow[] = [];
  const dates = Object.keys(dailyLogs).sort((a, b) => b.localeCompare(a));

  for (const date of dates) {
    const log = dailyLogs[date];
    const month = getMonthFromDate(date);
    for (const entry of log.entries) {
      if (!isEntryLogged(entry) && entry.notes.trim() === '') continue;
      rows.push({
        month,
        date,
        hourSlot: entry.hourSlot,
        task: entry.task,
        categories: entry.categories,
        focus: entry.focus,
        alignment: entry.alignment,
        notes: entry.notes,
      });
    }
  }
  return rows;
}

export function flattenRetrospectionHistory(
  dailyLogs: Record<string, DailyLog>
): FlattenedRetroRow[] {
  const rows: FlattenedRetroRow[] = [];
  const dates = Object.keys(dailyLogs).sort((a, b) => b.localeCompare(a));

  for (const date of dates) {
    const r = dailyLogs[date].retrospection;
    if (
      r.topWin.trim() === '' &&
      r.flawBottleneck.trim() === '' &&
      r.tomorrowsAdjustment.trim() === ''
    ) {
      continue;
    }
    rows.push({
      month: getMonthFromDate(date),
      date,
      topWin: r.topWin,
      flawBottleneck: r.flawBottleneck,
      tomorrowsAdjustment: r.tomorrowsAdjustment,
    });
  }
  return rows;
}

export interface LeakSlotStat {
  hourSlot: string;
  count: number;
}

export interface MonthlyLeakInsights {
  topLeakHours: LeakSlotStat[];
  topLeakCategories: BreakdownStat[];
  recentReflections: {
    date: string;
    flawBottleneck: string;
    tomorrowsAdjustment: string;
  }[];
}

/**
 * Computes consecutive days hitting targetFocusHours ending on referenceDate
 * (or yesterday if referenceDate hasn't hit the target yet).
 */
export function computeFocusStreak(
  dailyLogs: Record<string, DailyLog>,
  targetFocusHours: number,
  referenceDate: string
): number {
  const countHighFocus = (date: string): number => {
    const log = dailyLogs[date];
    if (!log) return 0;
    return log.entries.filter((e) => e.focus === 'High Focus').length;
  };

  let cursor = referenceDate;
  if (countHighFocus(cursor) < targetFocusHours) {
    cursor = shiftDate(referenceDate, -1);
  }

  let streak = 0;
  // Guard against infinite loops; at most number of logged days + 1
  const maxSteps = Object.keys(dailyLogs).length + 1;
  for (let i = 0; i < maxSteps; i++) {
    if (countHighFocus(cursor) >= targetFocusHours) {
      streak += 1;
      cursor = shiftDate(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeMonthlyLeakInsights(
  dailyLogs: Record<string, DailyLog>,
  month: string
): MonthlyLeakInsights {
  const matchingDates = Object.keys(dailyLogs)
    .filter((date) => getMonthFromDate(date) === month)
    .sort((a, b) => b.localeCompare(a));

  const slotMap = new Map<string, number>();
  const catMap = new Map<string, number>();
  let totalLeaks = 0;
  const recentReflections: MonthlyLeakInsights['recentReflections'] = [];

  for (const date of matchingDates) {
    const log = dailyLogs[date];
    const r = log.retrospection;
    if (r.flawBottleneck.trim() || r.tomorrowsAdjustment.trim()) {
      recentReflections.push({
        date,
        flawBottleneck: r.flawBottleneck.trim(),
        tomorrowsAdjustment: r.tomorrowsAdjustment.trim(),
      });
    }

    for (const entry of log.entries) {
      if (entry.alignment !== 'Flaw / Leak') continue;
      totalLeaks += 1;
      slotMap.set(entry.hourSlot, (slotMap.get(entry.hourSlot) ?? 0) + 1);
      if (entry.categories.length > 0) {
        const w = 1 / entry.categories.length;
        for (const cat of entry.categories) {
          catMap.set(cat, (catMap.get(cat) ?? 0) + w);
        }
      }
    }
  }

  const topLeakHours: LeakSlotStat[] = Array.from(slotMap.entries())
    .map(([hourSlot, count]) => ({ hourSlot, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const topLeakCategories: BreakdownStat[] = Array.from(catMap.entries())
    .map(([category, hours]) => ({
      label: category,
      hours: Math.round(hours * 10) / 10,
      pctOfLogged:
        totalLeaks > 0 ? Math.round((hours / totalLeaks) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 5);

  return {
    topLeakHours,
    topLeakCategories,
    recentReflections: recentReflections.slice(0, 5),
  };
}
