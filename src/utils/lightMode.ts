import {
  ANCHOR_OUTCOMES,
  CHECK_IN_SLOTS,
  DEFAULT_LIGHT_SETTINGS,
  MAX_ACTIVE_LEAKS,
  TIME_BUCKETS,
  type AnchorDef,
  type AnchorLog,
  type AnchorOutcome,
  type CheckInSlot,
  type DailyLog,
  type LeakAnswer,
  type LeakDef,
  type LeakMeasure,
  type LightDay,
  type LightSettings,
  type TimeBucket,
} from '../types/log';
import { shiftDate } from './date';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Cleans stored light-mode settings, filling defaults for anything missing. */
export function normalizeLightSettings(raw: unknown): LightSettings {
  if (!isObj(raw)) return structuredClone(DEFAULT_LIGHT_SETTINGS);
  const anchors: AnchorDef[] = Array.isArray(raw.anchors)
    ? raw.anchors
        .filter(isObj)
        .map((a) => ({
          id: String(a.id ?? ''),
          title: String(a.title ?? '').trim(),
          start: HHMM.test(String(a.start)) ? String(a.start) : '09:00',
          end: HHMM.test(String(a.end)) ? String(a.end) : '10:00',
        }))
        .filter((a) => a.id && a.title)
    : structuredClone(DEFAULT_LIGHT_SETTINGS.anchors);
  const leaks: LeakDef[] = Array.isArray(raw.leaks)
    ? raw.leaks
        .filter(isObj)
        .map((l) => ({
          id: String(l.id ?? ''),
          name: String(l.name ?? '').trim(),
          measure: (['time', 'yesno', 'count'] as LeakMeasure[]).includes(
            l.measure as LeakMeasure
          )
            ? (l.measure as LeakMeasure)
            : 'time',
          askAt: Array.isArray(l.askAt)
            ? CHECK_IN_SLOTS.filter((s) => (l.askAt as unknown[]).includes(s))
            : [...CHECK_IN_SLOTS],
          active: l.active !== false,
        }))
        .filter((l) => l.id && l.name)
    : structuredClone(DEFAULT_LIGHT_SETTINGS.leaks);
  const missReasons = Array.isArray(raw.missReasons)
    ? raw.missReasons.map((r) => String(r).trim()).filter(Boolean)
    : [...DEFAULT_LIGHT_SETTINGS.missReasons];
  const settings: LightSettings = {
    logMode: raw.logMode === 'audit' ? 'audit' : 'light',
    anchors,
    leaks,
    missReasons,
  };
  if (
    isObj(raw.weeklyFix) &&
    typeof raw.weeklyFix.weekStart === 'string' &&
    typeof raw.weeklyFix.text === 'string'
  ) {
    settings.weeklyFix = {
      weekStart: raw.weeklyFix.weekStart,
      text: raw.weeklyFix.text,
    };
  }
  return settings;
}

function isLeakAnswer(v: unknown): v is LeakAnswer {
  return (
    typeof v === 'boolean' ||
    (typeof v === 'number' && Number.isFinite(v) && v >= 0) ||
    TIME_BUCKETS.includes(v as TimeBucket)
  );
}

/** Cleans a stored day of light-mode check-ins; undefined when empty. */
export function normalizeLightDay(raw: unknown): LightDay | undefined {
  if (!isObj(raw)) return undefined;
  const anchors: Record<string, AnchorLog> = {};
  if (isObj(raw.anchors)) {
    for (const [id, v] of Object.entries(raw.anchors)) {
      if (!isObj(v) || !ANCHOR_OUTCOMES.includes(v.outcome as AnchorOutcome)) continue;
      anchors[id] = {
        outcome: v.outcome as AnchorOutcome,
        ...(typeof v.reason === 'string' && v.reason ? { reason: v.reason } : {}),
      };
    }
  }
  const leaks: LightDay['leaks'] = {};
  if (isObj(raw.leaks)) {
    for (const [id, bySlot] of Object.entries(raw.leaks)) {
      if (!isObj(bySlot)) continue;
      const clean: Partial<Record<CheckInSlot, LeakAnswer>> = {};
      for (const slot of CHECK_IN_SLOTS) {
        if (isLeakAnswer(bySlot[slot])) clean[slot] = bySlot[slot] as LeakAnswer;
      }
      if (Object.keys(clean).length) leaks[id] = clean;
    }
  }
  if (!Object.keys(anchors).length && !Object.keys(leaks).length) return undefined;
  return { anchors, leaks };
}

/** Which check-in a time of day belongs to. */
export function checkInForHour(hour: number): CheckInSlot {
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'night';
}

/** Minutes assumed for each time bucket when adding up a week. */
export const TIME_BUCKET_MINUTES: Record<TimeBucket, number> = {
  none: 0,
  lt15: 10,
  '15to60': 35,
  '1h': 75,
};

/** A leak answer as a number: minutes, yes = 1, or the count. */
export function leakAnswerValue(measure: LeakMeasure, answer: LeakAnswer): number {
  if (measure === 'time') {
    return typeof answer === 'string' ? TIME_BUCKET_MINUTES[answer] : 0;
  }
  if (measure === 'yesno') return answer === true ? 1 : 0;
  return typeof answer === 'number' ? answer : 0;
}

export function countActiveLeaks(leaks: LeakDef[]): number {
  return leaks.filter((l) => l.active).length;
}

export function canActivateLeak(leaks: LeakDef[]): boolean {
  return countActiveLeaks(leaks) < MAX_ACTIVE_LEAKS;
}

export interface LeakWeek {
  leak: LeakDef;
  total: number;
  bySlot: Record<CheckInSlot, number>;
  /** Days in the week that had any answer for this leak. */
  daysAnswered: number;
}

export interface AnchorWeek {
  planned: number;
  byOutcome: Record<AnchorOutcome, number>;
  /** Reason -> anchor titles it was given for (one per miss). */
  reasons: { reason: string; count: number; anchors: string[] }[];
}

export interface LightWeekSummary {
  weekStart: string;
  leaks: LeakWeek[];
  anchors: AnchorWeek;
  /** The leak and check-in with the biggest total, if any. */
  hotspot: { leak: LeakDef; slot: CheckInSlot } | null;
}

/** Adds up a Monday-to-Sunday week of light-mode check-ins. */
export function summarizeLightWeek(
  dailyLogs: Record<string, DailyLog>,
  light: LightSettings,
  weekStart: string,
  upToDate?: string
): LightWeekSummary {
  const days = Array.from({ length: 7 }, (_, i) => shiftDate(weekStart, i)).filter(
    (d) => !upToDate || d <= upToDate
  );
  const leaks: LeakWeek[] = light.leaks
    .filter((l) => l.active)
    .map((leak) => {
      const bySlot = { morning: 0, afternoon: 0, night: 0 };
      let daysAnswered = 0;
      for (const d of days) {
        const answers = dailyLogs[d]?.light?.leaks[leak.id];
        if (!answers || !Object.keys(answers).length) continue;
        daysAnswered += 1;
        for (const slot of CHECK_IN_SLOTS) {
          const a = answers[slot];
          if (a !== undefined) bySlot[slot] += leakAnswerValue(leak.measure, a);
        }
      }
      return {
        leak,
        bySlot,
        daysAnswered,
        total: bySlot.morning + bySlot.afternoon + bySlot.night,
      };
    });

  const byOutcome: Record<AnchorOutcome, number> = {
    done: 0,
    shrunk: 0,
    moved: 0,
    missed: 0,
  };
  const reasonMap = new Map<string, { count: number; anchors: string[] }>();
  const titleById = new Map(light.anchors.map((a) => [a.id, a.title]));
  for (const d of days) {
    const anchors = dailyLogs[d]?.light?.anchors ?? {};
    for (const [id, log] of Object.entries(anchors)) {
      byOutcome[log.outcome] += 1;
      if (log.reason && (log.outcome === 'missed' || log.outcome === 'moved')) {
        const r = reasonMap.get(log.reason) ?? { count: 0, anchors: [] };
        r.count += 1;
        r.anchors.push(titleById.get(id) ?? 'Removed anchor');
        reasonMap.set(log.reason, r);
      }
    }
  }
  const reasons = [...reasonMap.entries()]
    .map(([reason, v]) => ({ reason, ...v }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));

  let hotspot: LightWeekSummary['hotspot'] = null;
  let best = 0;
  for (const lw of leaks) {
    // Compare time leaks in minutes and others in occurrences, scaled to minutes.
    const scale = lw.leak.measure === 'time' ? 1 : 30;
    for (const slot of CHECK_IN_SLOTS) {
      const v = lw.bySlot[slot] * scale;
      if (v > best) {
        best = v;
        hotspot = { leak: lw.leak, slot };
      }
    }
  }

  return {
    weekStart,
    leaks,
    anchors: { planned: light.anchors.length * days.length, byOutcome, reasons },
    hotspot,
  };
}

/** "2h 05m", "45m" */
export function formatMinutes(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}

/** "04:30" -> "4:30 AM" */
export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Minutes since midnight for "HH:MM". */
export function clockMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** The Monday on or before a "YYYY-MM-DD" date. */
export function weekStartOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay(); // 0 = Sunday
  return shiftDate(date, -((dow + 6) % 7));
}

/** A short random id for new anchors and leaks. */
export function newLightId(prefix: 'anchor' | 'leak'): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
