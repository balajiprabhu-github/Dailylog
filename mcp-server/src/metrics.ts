import type { DailyLog, HourlyEntry, RhythmLogData } from './types.js';
import { formatHourSlot, slotStartHour } from './time.js';

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Same rule as isEntryLogged() in the web app's src/utils/metrics.ts. */
export function isEntryLogged(e: HourlyEntry): boolean {
  return e.categories.length > 0 || e.task.trim() !== '' || e.focus !== '' || e.alignment !== '';
}

export function hasRetro(log: DailyLog): boolean {
  const r = log.retrospection;
  return r.topWin.trim() !== '' || r.flawBottleneck.trim() !== '' || r.tomorrowsAdjustment.trim() !== '';
}

export interface DayMetrics {
  loggedHours: number;
  totalSlots: number;
  focusHours: number;
  targetFocusHours: number;
  flawHours: number;
  alignedHours: number;
  alignmentPct: number;
  hoursByCategory: { category: string; hours: number }[];
}

/** Matches the scorecard on the Daily Log tab. */
export function computeDayMetrics(log: DailyLog, totalSlots: number, targetFocusHours: number): DayMetrics {
  let loggedHours = 0;
  let focusHours = 0;
  let flawHours = 0;
  let alignedHours = 0;
  const cats = new Map<string, number>();
  for (const e of log.entries) {
    if (!isEntryLogged(e)) continue;
    loggedHours += 1;
    if (e.focus === 'High Focus') focusHours += 1;
    if (e.alignment === 'Flaw / Leak') flawHours += 1;
    else if (e.alignment === 'Aligned') alignedHours += 1;
    if (e.categories.length > 0) {
      const w = 1 / e.categories.length;
      for (const c of e.categories) cats.set(c, (cats.get(c) ?? 0) + w);
    }
  }
  return {
    loggedHours,
    totalSlots,
    focusHours,
    targetFocusHours,
    flawHours,
    alignedHours,
    alignmentPct: loggedHours > 0 ? Math.round((alignedHours / loggedHours) * 100) : 0,
    hoursByCategory: [...cats.entries()]
      .map(([category, hours]) => ({ category, hours: round1(hours) }))
      .sort((a, b) => b.hours - a.hours || a.category.localeCompare(b.category)),
  };
}

function slotCount(data: RhythmLogData): number {
  return data.settings.activeEndHour - data.settings.activeStartHour;
}

/** Hourly rows trimmed for reading: empty fields are left out. */
export function compactEntry(e: HourlyEntry) {
  return {
    hour: e.hourSlot,
    ...(e.planned ? { planned: e.planned } : {}),
    ...(e.task.trim() ? { task: e.task.trim() } : {}),
    ...(e.categories.length ? { categories: e.categories } : {}),
    ...(e.focus ? { focus: e.focus } : {}),
    ...(e.alignment ? { alignment: e.alignment } : {}),
    ...(e.notes.trim() ? { notes: e.notes.trim() } : {}),
    logged: isEntryLogged(e),
  };
}

export function buildDay(data: RhythmLogData, date: string) {
  const log = data.dailyLogs[date];
  if (!log) {
    return { date, found: false as const, message: `Nothing is logged for ${date}.` };
  }
  return {
    date,
    found: true as const,
    metrics: computeDayMetrics(log, slotCount(data), data.settings.targetFocusHours),
    entries: log.entries.map(compactEntry),
    retrospection: hasRetro(log) ? log.retrospection : null,
  };
}

/**
 * Planned vs actual for one day up to a given hour. Slots that started before
 * `currentHour` are "elapsed"; the slot containing it is "current".
 */
export function buildProgress(
  data: RhythmLogData,
  date: string,
  currentHour: number,
  currentMinute: number
) {
  const { activeStartHour, activeEndHour, targetFocusHours } = data.settings;
  const log = data.dailyLogs[date];
  const bySlot = new Map((log?.entries ?? []).map((e) => [e.hourSlot, e]));

  const elapsed: ReturnType<typeof compactEntry>[] = [];
  const upcomingPlanned: { hour: string; planned: string }[] = [];
  let current: ReturnType<typeof compactEntry> | null = null;

  for (let h = activeStartHour; h < activeEndHour; h++) {
    const label = formatHourSlot(h);
    const entry = bySlot.get(label) ?? {
      hourSlot: label,
      task: '',
      categories: [],
      focus: '' as const,
      alignment: '' as const,
      notes: '',
    };
    if (h < currentHour) elapsed.push(compactEntry(entry));
    else if (h === currentHour) current = compactEntry(entry);
    else if (entry.planned) upcomingPlanned.push({ hour: label, planned: entry.planned });
  }

  const loggedElapsed = elapsed.filter((e) => e.logged);
  const metrics = log
    ? computeDayMetrics(log, activeEndHour - activeStartHour, targetFocusHours)
    : computeDayMetrics({ entries: [], retrospection: { topWin: '', flawBottleneck: '', tomorrowsAdjustment: '' } }, activeEndHour - activeStartHour, targetFocusHours);

  return {
    date,
    localTime: `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`,
    dayWindow: `${formatHourSlot(activeStartHour).split(' - ')[0]} to ${formatHourSlot(activeEndHour - 1).split(' - ')[1]}`,
    dayStatus:
      currentHour < activeStartHour ? 'not started' : currentHour >= activeEndHour ? 'day window over' : 'in progress',
    metrics,
    elapsedSlots: elapsed.length,
    loggedElapsedSlots: loggedElapsed.length,
    unloggedElapsedHours: elapsed.filter((e) => !e.logged).map((e) => e.hour),
    plannedButNotLogged: elapsed.filter((e) => e.planned && !e.logged).map((e) => ({ hour: e.hour, planned: e.planned })),
    plannedVsActual: elapsed
      .filter((e) => e.planned || e.logged)
      .map((e) => ({ hour: e.hour, planned: e.planned ?? null, actual: e.task ?? null, alignment: e.alignment ?? null, focus: e.focus ?? null })),
    currentSlot: current,
    upcomingPlanned,
  };
}

export function buildRangeSummary(data: RhythmLogData, start: string, end: string, includeReflections: boolean) {
  const target = data.settings.targetFocusHours;
  const totalSlots = slotCount(data);
  const dates = Object.keys(data.dailyLogs)
    .filter((d) => d >= start && d <= end)
    .sort();

  const days: {
    date: string;
    loggedHours: number;
    focusHours: number;
    flawHours: number;
    alignmentPct: number;
    hitFocusTarget: boolean;
    hasReflection: boolean;
  }[] = [];
  const cats = new Map<string, number>();
  const leakSlots = new Map<string, number>();
  const leakCats = new Map<string, number>();
  const reflections: { date: string; topWin: string; flawBottleneck: string; tomorrowsAdjustment: string }[] = [];
  let logged = 0;
  let focus = 0;
  let flaw = 0;
  let aligned = 0;

  for (const date of dates) {
    const log = data.dailyLogs[date];
    const m = computeDayMetrics(log, totalSlots, target);
    if (m.loggedHours === 0 && !hasRetro(log)) continue;
    days.push({
      date,
      loggedHours: m.loggedHours,
      focusHours: m.focusHours,
      flawHours: m.flawHours,
      alignmentPct: m.alignmentPct,
      hitFocusTarget: m.focusHours >= target,
      hasReflection: hasRetro(log),
    });
    logged += m.loggedHours;
    focus += m.focusHours;
    flaw += m.flawHours;
    aligned += m.alignedHours;
    for (const c of m.hoursByCategory) cats.set(c.category, (cats.get(c.category) ?? 0) + c.hours);
    for (const e of log.entries) {
      if (e.alignment !== 'Flaw / Leak') continue;
      leakSlots.set(e.hourSlot, (leakSlots.get(e.hourSlot) ?? 0) + 1);
      const w = e.categories.length ? 1 / e.categories.length : 0;
      for (const c of e.categories) leakCats.set(c, (leakCats.get(c) ?? 0) + w);
    }
    if (includeReflections && hasRetro(log)) reflections.push({ date, ...log.retrospection });
  }

  const daysLogged = days.length;
  return {
    start,
    end,
    daysLogged,
    totals: {
      loggedHours: logged,
      focusHours: focus,
      flawHours: flaw,
      alignedHours: aligned,
      alignmentPct: logged > 0 ? Math.round((aligned / logged) * 100) : 0,
      avgFocusHoursPerLoggedDay: daysLogged ? round1(focus / daysLogged) : 0,
      targetFocusHours: target,
      daysHittingFocusTarget: days.filter((d) => d.hitFocusTarget).length,
    },
    hoursByCategory: [...cats.entries()]
      .map(([category, hours]) => ({ category, hours: round1(hours) }))
      .sort((a, b) => b.hours - a.hours),
    topLeakHours: [...leakSlots.entries()]
      .map(([hour, count]) => ({ hour, count }))
      .sort((a, b) => b.count - a.count || (slotStartHour(a.hour) ?? 0) - (slotStartHour(b.hour) ?? 0))
      .slice(0, 5),
    topLeakCategories: [...leakCats.entries()]
      .map(([category, hours]) => ({ category, hours: round1(hours) }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 5),
    days,
    ...(includeReflections ? { reflections } : {}),
  };
}
