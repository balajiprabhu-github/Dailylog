export type RoutineTimeOfDay = 'Morning' | 'Daytime' | 'Evening';

export type RoutineCategory =
  | 'Health'
  | 'Household'
  | 'Work'
  | 'Parenting'
  | 'Personal';

/**
 * Who can see a routine.
 * - shared: both partners see it and each ticks it when they do it. The day
 *   shows who covered it ("Balaji covered", "Keerthi covered" or "Both").
 * - private: only visible to its owner. A private routine with no owner
 *   (from before visibility existed) is private to each person separately.
 */
export type RoutineVisibility = 'private' | 'shared';

export interface RoutineItem {
  id: string;
  title: string;
  visibility?: RoutineVisibility;
  /** Set on private routines created for one person. */
  ownerUid?: string;
  icon: string;
  timeOfDay: RoutineTimeOfDay;
  category: RoutineCategory;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface HouseholdMember {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  color: string;
}

export type RoutineCheckStatus = 'done' | 'missed' | 'na';

export type HouseholdLogValue = boolean | RoutineCheckStatus | null;

export function normalizeCheckStatus(
  val: HouseholdLogValue | undefined
): RoutineCheckStatus | null {
  if (val === true || val === 'done') return 'done';
  if (val === 'missed') return 'missed';
  if (val === 'na') return 'na';
  return null;
}

/**
 * Check-in map: logs[YYYY-MM-DD][uid][routineId] = boolean | 'done' | 'missed' | 'na' | null
 */
export type HouseholdLogs = Record<
  string,
  Record<string, Record<string, HouseholdLogValue>>
>;

export interface HouseholdData {
  id: string;
  name: string;
  inviteCode: string;
  memberIds: string[];
  members: Record<string, HouseholdMember>;
  routines: RoutineItem[];
  logs: HouseholdLogs;
}

/** Starter routines that are household chores, matched by title. */
const SHARED_TITLES = new Set([
  'cooking',
  'parenting',
  'dish washing',
  'declutter',
  'laundry',
]);

/** Personal habits from the starter list, matched by title. */
const PRIVATE_TITLES = new Set([
  'wake up @ 4:30 am',
  'morning study',
  'office work',
  'less distraction',
  'night brushing',
  'bed @ 9 pm',
]);

/**
 * Resolves a routine's visibility. Routines saved before visibility existed
 * are matched by title; anything unknown stays shared, which is how every
 * routine behaved before.
 */
export function getRoutineVisibility(
  routine: Pick<RoutineItem, 'title' | 'visibility'>
): RoutineVisibility {
  if (routine.visibility) return routine.visibility;
  const key = routine.title.trim().toLowerCase();
  if (PRIVATE_TITLES.has(key)) return 'private';
  if (SHARED_TITLES.has(key)) return 'shared';
  return 'shared';
}

export const ROUTINE_TIME_OF_DAY: RoutineTimeOfDay[] = [
  'Morning',
  'Daytime',
  'Evening',
];

export const ROUTINE_CATEGORIES: RoutineCategory[] = [
  'Health',
  'Household',
  'Work',
  'Parenting',
  'Personal',
];

export const STARTER_ROUTINES: Omit<RoutineItem, 'id' | 'createdAt'>[] = [
  {
    title: 'Wake up @ 4:30 am',
    visibility: 'private',
    icon: '🌅',
    timeOfDay: 'Morning',
    category: 'Health',
    sortOrder: 0,
    isActive: true,
  },
  {
    title: 'Morning study',
    visibility: 'private',
    icon: '📖',
    timeOfDay: 'Morning',
    category: 'Personal',
    sortOrder: 1,
    isActive: true,
  },
  {
    title: 'Cooking',
    visibility: 'shared',
    icon: '🍳',
    timeOfDay: 'Morning',
    category: 'Household',
    sortOrder: 2,
    isActive: true,
  },
  {
    title: 'Office work',
    visibility: 'private',
    icon: '💼',
    timeOfDay: 'Daytime',
    category: 'Work',
    sortOrder: 3,
    isActive: true,
  },
  {
    title: 'Parenting',
    visibility: 'shared',
    icon: '👨‍👩‍👧',
    timeOfDay: 'Daytime',
    category: 'Parenting',
    sortOrder: 4,
    isActive: true,
  },
  {
    title: 'Laundry',
    visibility: 'shared',
    icon: '🧺',
    timeOfDay: 'Daytime',
    category: 'Household',
    sortOrder: 5,
    isActive: true,
  },
  {
    title: 'Dish washing',
    visibility: 'shared',
    icon: '🍽️',
    timeOfDay: 'Evening',
    category: 'Household',
    sortOrder: 6,
    isActive: true,
  },
  {
    title: 'Declutter',
    visibility: 'shared',
    icon: '🧹',
    timeOfDay: 'Evening',
    category: 'Household',
    sortOrder: 7,
    isActive: true,
  },
  {
    title: 'Less distraction',
    visibility: 'private',
    icon: '📵',
    timeOfDay: 'Evening',
    category: 'Personal',
    sortOrder: 8,
    isActive: true,
  },
  {
    title: 'Night brushing',
    visibility: 'private',
    icon: '🪥',
    timeOfDay: 'Evening',
    category: 'Health',
    sortOrder: 9,
    isActive: true,
  },
  {
    title: 'Bed @ 9 pm',
    visibility: 'private',
    icon: '🌙',
    timeOfDay: 'Evening',
    category: 'Health',
    sortOrder: 10,
    isActive: true,
  },
];

export function createStarterRoutines(nowIso: string = new Date().toISOString()): RoutineItem[] {
  return STARTER_ROUTINES.map((r, idx) => ({
    ...r,
    id: `routine_${idx + 1}`,
    createdAt: nowIso,
  }));
}
