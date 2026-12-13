import {
  ALIGNMENT_OPTIONS,
  type AppSettings,
  DEFAULT_SETTINGS,
  type DailyLog,
  FOCUS_LEVELS,
  type FocusLevel,
  type HabitAlignment,
  type HouseholdView,
  type RhythmLogData,
  type RoutineCheckStatus,
  type RoutineItem,
} from './types.js';

type Raw = Record<string, unknown> | undefined | null;

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function num(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && v >= min && v <= max ? v : fallback;
}

/** Same rules as normalizeData() in the web app's src/utils/storage.ts. */
export function normalizeLogData(raw: Raw): RhythmLogData {
  const s = isObj(raw?.settings) ? raw.settings : {};
  const settings: AppSettings = {
    targetFocusHours: num(s.targetFocusHours, 1, 24, DEFAULT_SETTINGS.targetFocusHours),
    activeStartHour: num(s.activeStartHour, 0, 22, DEFAULT_SETTINGS.activeStartHour),
    activeEndHour: num(s.activeEndHour, 1, 24, DEFAULT_SETTINGS.activeEndHour),
    categories: Array.isArray(s.categories)
      ? s.categories.filter((c): c is string => typeof c === 'string' && c.trim() !== '')
      : [],
  };
  if (settings.activeEndHour <= settings.activeStartHour) {
    settings.activeStartHour = DEFAULT_SETTINGS.activeStartHour;
    settings.activeEndHour = DEFAULT_SETTINGS.activeEndHour;
  }

  const dailyLogs: Record<string, DailyLog> = {};
  const logs = isObj(raw?.dailyLogs) ? raw.dailyLogs : {};
  for (const [date, value] of Object.entries(logs)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isObj(value)) continue;
    const entries = Array.isArray(value.entries) ? value.entries : [];
    const r = isObj(value.retrospection) ? value.retrospection : {};
    dailyLogs[date] = {
      entries: entries.filter(isObj).map((e) => ({
        hourSlot: String(e.hourSlot ?? ''),
        ...(typeof e.planned === 'string' && e.planned !== '' ? { planned: e.planned } : {}),
        task: String(e.task ?? ''),
        categories: Array.isArray(e.categories) ? e.categories.map(String) : [],
        focus: FOCUS_LEVELS.includes(e.focus as FocusLevel) ? (e.focus as FocusLevel) : '',
        alignment: ALIGNMENT_OPTIONS.includes(e.alignment as HabitAlignment)
          ? (e.alignment as HabitAlignment)
          : '',
        notes: String(e.notes ?? ''),
      })),
      retrospection: {
        topWin: String(r.topWin ?? ''),
        flawBottleneck: String(r.flawBottleneck ?? ''),
        tomorrowsAdjustment: String(r.tomorrowsAdjustment ?? ''),
      },
    };
  }
  return { settings, dailyLogs };
}

function normalizeStatus(v: unknown): RoutineCheckStatus | null {
  if (v === true || v === 'done') return 'done';
  if (v === 'missed') return 'missed';
  if (v === 'na') return 'na';
  return null;
}

/**
 * Keeps only what the owner needs: the routine list and the owner's own
 * check-ins. Other members' names, emails and check-ins are dropped here.
 */
export function normalizeHousehold(raw: Raw, ownerUid: string): HouseholdView {
  const routines: RoutineItem[] = (Array.isArray(raw?.routines) ? raw.routines : [])
    .filter(isObj)
    .map((r) => ({
      id: String(r.id ?? ''),
      title: String(r.title ?? ''),
      icon: String(r.icon ?? ''),
      timeOfDay: String(r.timeOfDay ?? ''),
      category: String(r.category ?? ''),
      sortOrder: typeof r.sortOrder === 'number' ? r.sortOrder : 0,
      isActive: r.isActive !== false,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const ownerLogs: HouseholdView['ownerLogs'] = {};
  const logs = isObj(raw?.logs) ? raw.logs : {};
  for (const [date, byUser] of Object.entries(logs)) {
    if (!isObj(byUser)) continue;
    const mine = byUser[ownerUid];
    if (!isObj(mine)) continue;
    ownerLogs[date] = Object.fromEntries(
      Object.entries(mine).map(([id, v]) => [id, normalizeStatus(v)])
    );
  }
  return { name: typeof raw?.name === 'string' ? raw.name : 'Household', routines, ownerLogs };
}
