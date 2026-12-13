import {
  getRoutineSharing,
  normalizeCheckStatus,
  type HouseholdData,
  type HouseholdMember,
  type RoutineCheckStatus,
  type RoutineItem,
} from '../types/routines';
import { getLocalDateString, shiftDate } from './date';

export interface WeekDayInfo {
  date: string;
  shortDay: string;
  label: string;
}

const SHORT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Returns the Monday (YYYY-MM-DD) of the week containing dateStr.
 */
export function getMondayOfWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=Sun, 1=Mon, ... 6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diffToMon);
  return getLocalDateString(dt);
}

/**
 * Returns the 7 days (Mon..Sun) starting from mondayStr.
 */
export function getWeekDates(mondayStr: string): WeekDayInfo[] {
  return SHORT_DAYS.map((shortDay, idx) => {
    const date = shiftDate(mondayStr, idx);
    const [, m, d] = date.split('-');
    return {
      date,
      shortDay,
      label: `${shortDay} ${Number(m)}/${Number(d)}`,
    };
  });
}

export function getOrderedMembers(
  household: HouseholdData,
  currentUid?: string
): HouseholdMember[] {
  const list = household.memberIds
    .map((uid) => household.members[uid])
    .filter((m): m is HouseholdMember => Boolean(m));

  if (!currentUid) return list;
  return [...list].sort((a, b) => {
    if (a.uid === currentUid) return -1;
    if (b.uid === currentUid) return 1;
    return a.name.localeCompare(b.name);
  });
}

export function getActiveRoutines(routines: RoutineItem[]): RoutineItem[] {
  return [...routines]
    .filter((r) => r.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Personal routines are only visible to their own person. */
export function isRoutineVisibleTo(
  routine: RoutineItem,
  viewerUid: string,
  targetUid: string
): boolean {
  return getRoutineSharing(routine) !== 'personal' || viewerUid === targetUid;
}

/** Whether `uid` may change this routine's check-in for `targetUid`. */
export function canSetRoutineStatus(
  routine: RoutineItem,
  uid: string,
  targetUid: string
): boolean {
  const sharing = getRoutineSharing(routine);
  if (sharing === 'personal') return uid === targetUid;
  if (sharing === 'mine' && routine.ownerUid) return routine.ownerUid === uid;
  return true;
}

/** Who a single tick writes to: everyone for "both", otherwise one person. */
export function getCheckInTargets(
  household: HouseholdData,
  routine: RoutineItem,
  targetUid: string
): string[] {
  return getRoutineSharing(routine) === 'both'
    ? [...household.memberIds]
    : [targetUid];
}

export interface ResolvedRoutineStatus {
  status: RoutineCheckStatus | null;
  /** For "either" routines: the partner who already did it. */
  coveredBy?: string;
}

export function resolveRoutineStatus(
  household: HouseholdData,
  date: string,
  routine: RoutineItem,
  uid: string
): ResolvedRoutineStatus {
  const own = normalizeCheckStatus(household.logs[date]?.[uid]?.[routine.id]);
  const sharing = getRoutineSharing(routine);
  if (sharing !== 'both' && sharing !== 'either') return { status: own };

  const doneBy = household.memberIds.find(
    (id) =>
      normalizeCheckStatus(household.logs[date]?.[id]?.[routine.id]) === 'done'
  );
  if (sharing === 'both') {
    return { status: own === 'done' || doneBy ? 'done' : own };
  }
  if (own === 'done') return { status: 'done' };
  if (doneBy && doneBy !== uid) return { status: own, coveredBy: doneBy };
  return { status: own };
}

export function computeDayPoints(
  household: HouseholdData,
  date: string,
  uid: string
): number {
  const dayLog = household.logs[date]?.[uid];
  if (!dayLog) return 0;
  return Object.values(dayLog).filter((v) => normalizeCheckStatus(v) === 'done')
    .length;
}

export function computeDayNaCount(
  household: HouseholdData,
  date: string,
  uid: string,
  activeRoutineIds: Set<string>
): number {
  const dayLog = household.logs[date]?.[uid];
  if (!dayLog) return 0;
  let na = 0;
  for (const [rid, val] of Object.entries(dayLog)) {
    if (activeRoutineIds.has(rid) && normalizeCheckStatus(val) === 'na') {
      na += 1;
    }
  }
  return na;
}

export interface WeeklyRoutineRow {
  routine: RoutineItem;
  pointsByMember: Record<string, number>;
  combinedPoints: number;
}

export interface WeeklySummary {
  weekStart: string;
  weekDays: WeekDayInfo[];
  pointsByMember: Record<string, number>;
  totalPoints: number;
  possiblePoints: number;
  completionPct: number;
  rows: WeeklyRoutineRow[];
}

export function computeWeeklySummary(
  household: HouseholdData,
  mondayStr: string
): WeeklySummary {
  const weekDays = getWeekDates(mondayStr);
  const activeRoutines = getActiveRoutines(household.routines);
  const memberIds = household.memberIds;

  const pointsByMember: Record<string, number> = {};
  for (const uid of memberIds) {
    pointsByMember[uid] = 0;
  }

  let naCount = 0;
  const rows: WeeklyRoutineRow[] = activeRoutines.map((routine) => {
    const routineByMember: Record<string, number> = {};
    let combined = 0;

    for (const uid of memberIds) {
      let pts = 0;
      for (const day of weekDays) {
        const status = normalizeCheckStatus(
          household.logs[day.date]?.[uid]?.[routine.id]
        );
        if (status === 'done') {
          pts += 1;
        } else if (status === 'na') {
          naCount += 1;
        }
      }
      routineByMember[uid] = pts;
      pointsByMember[uid] = (pointsByMember[uid] ?? 0) + pts;
      combined += pts;
    }

    return {
      routine,
      pointsByMember: routineByMember,
      combinedPoints: combined,
    };
  });

  const totalPoints = Object.values(pointsByMember).reduce((a, b) => a + b, 0);
  const rawPossible = activeRoutines.length * 7 * Math.max(memberIds.length, 1);
  const possiblePoints = Math.max(0, rawPossible - naCount);
  const completionPct =
    possiblePoints > 0 ? Math.round((totalPoints / possiblePoints) * 100) : 0;

  return {
    weekStart: mondayStr,
    weekDays,
    pointsByMember,
    totalPoints,
    possiblePoints,
    completionPct,
    rows,
  };
}

export interface RoutineBreakdownRow {
  routine: RoutineItem;
  pointsByMember: Record<string, number>;
  combinedTotal: number;
}

export interface WeeklyTrendRow {
  weekStart: string;
  pointsByMember: Record<string, number>;
  totalPoints: number;
  completionPct: number;
}

export interface HouseholdDashboardStats {
  totalPointsByMember: Record<string, number>;
  totalCombinedPoints: number;
  overallCompletionPct: number;
  routineBreakdown: RoutineBreakdownRow[];
  weeklyTrends: WeeklyTrendRow[];
}

export function computeHouseholdDashboard(
  household: HouseholdData,
  currentDate: string = getLocalDateString()
): HouseholdDashboardStats {
  const memberIds = household.memberIds;
  const allRoutines = [...household.routines].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
  const activeCount = Math.max(getActiveRoutines(household.routines).length, 1);

  const totalPointsByMember: Record<string, number> = {};
  for (const uid of memberIds) {
    totalPointsByMember[uid] = 0;
  }

  const routineMap = new Map<string, Record<string, number>>();
  for (const r of allRoutines) {
    const rec: Record<string, number> = {};
    for (const uid of memberIds) rec[uid] = 0;
    routineMap.set(r.id, rec);
  }

  const weekSet = new Set<string>([getMondayOfWeek(currentDate)]);
  const weekPointsMap = new Map<string, Record<string, number>>();
  const weekNaMap = new Map<string, number>();

  for (const [date, byUser] of Object.entries(household.logs)) {
    const weekStart = getMondayOfWeek(date);
    weekSet.add(weekStart);

    if (!weekPointsMap.has(weekStart)) {
      const rec: Record<string, number> = {};
      for (const uid of memberIds) rec[uid] = 0;
      weekPointsMap.set(weekStart, rec);
    }
    const weekRec = weekPointsMap.get(weekStart)!;

    for (const [uid, byRoutine] of Object.entries(byUser)) {
      if (!memberIds.includes(uid)) continue;
      for (const [routineId, rawVal] of Object.entries(byRoutine)) {
        const status = normalizeCheckStatus(rawVal);
        if (status === 'na') {
          weekNaMap.set(weekStart, (weekNaMap.get(weekStart) ?? 0) + 1);
          continue;
        }
        if (status !== 'done') continue;
        totalPointsByMember[uid] = (totalPointsByMember[uid] ?? 0) + 1;
        weekRec[uid] = (weekRec[uid] ?? 0) + 1;
        const rRec = routineMap.get(routineId);
        if (rRec) {
          rRec[uid] = (rRec[uid] ?? 0) + 1;
        }
      }
    }
  }

  const weeks = Array.from(weekSet).sort((a, b) => b.localeCompare(a));
  let totalNa = 0;
  const weeklyTrends: WeeklyTrendRow[] = weeks.map((weekStart) => {
    const pts = weekPointsMap.get(weekStart) ?? {};
    const total = Object.values(pts).reduce((a, b) => a + b, 0);
    const naInWeek = weekNaMap.get(weekStart) ?? 0;
    totalNa += naInWeek;
    const possible = Math.max(
      0,
      activeCount * 7 * Math.max(memberIds.length, 1) - naInWeek
    );
    return {
      weekStart,
      pointsByMember: pts,
      totalPoints: total,
      completionPct: possible > 0 ? Math.round((total / possible) * 100) : 0,
    };
  });

  const routineBreakdown: RoutineBreakdownRow[] = allRoutines
    .map((routine) => {
      const pts = routineMap.get(routine.id) ?? {};
      const combined = Object.values(pts).reduce((a, b) => a + b, 0);
      return {
        routine,
        pointsByMember: pts,
        combinedTotal: combined,
      };
    })
    .sort((a, b) => b.combinedTotal - a.combinedTotal);

  const totalCombinedPoints = Object.values(totalPointsByMember).reduce(
    (a, b) => a + b,
    0
  );
  const totalPossible = Math.max(
    0,
    weeks.length * activeCount * 7 * Math.max(memberIds.length, 1) - totalNa
  );
  const overallCompletionPct =
    totalPossible > 0
      ? Math.round((totalCombinedPoints / totalPossible) * 100)
      : 0;

  return {
    totalPointsByMember,
    totalCombinedPoints,
    overallCompletionPct,
    routineBreakdown,
    weeklyTrends,
  };
}

function escapeCsv(val: string): string {
  if (val.includes('"') || val.includes(',') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function exportHouseholdCsv(household: HouseholdData): string {
  const headers = [
    'Week Starting',
    'Date',
    'Member',
    'Routine',
    'Category',
    'Completed',
    'Points',
  ];
  const routineById = new Map(household.routines.map((r) => [r.id, r]));
  const lines = [headers.map(escapeCsv).join(',')];

  const dates = Object.keys(household.logs).sort((a, b) => b.localeCompare(a));
  for (const date of dates) {
    const weekStart = getMondayOfWeek(date);
    const byUser = household.logs[date];
    for (const [uid, byRoutine] of Object.entries(byUser)) {
      const memberName = household.members[uid]?.name ?? uid;
      for (const [routineId, rawVal] of Object.entries(byRoutine)) {
        const routine = routineById.get(routineId);
        if (!routine) continue;
        const status = normalizeCheckStatus(rawVal);
        const label =
          status === 'done' ? 'Yes' : status === 'na' ? 'N/A' : 'No';
        lines.push(
          [
            weekStart,
            date,
            memberName,
            routine.title,
            routine.category,
            label,
            status === 'done' ? '1' : '0',
          ]
            .map(escapeCsv)
            .join(',')
        );
      }
    }
  }
  return lines.join('\n');
}
