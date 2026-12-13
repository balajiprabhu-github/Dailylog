export type RoutineTimeOfDay = 'Morning' | 'Daytime' | 'Evening';

export type RoutineCategory =
  | 'Health'
  | 'Household'
  | 'Work'
  | 'Parenting'
  | 'Personal';

/**
 * How a routine is shared inside a household.
 * - both: done together; one tick by either person credits both.
 * - either: one person does it; the other is covered. Credit goes to who did it.
 * - mine: one person's own job, visible to the partner (planning aid).
 * - personal: private habit; never shown to the partner.
 */
export type RoutineSharing = 'both' | 'either' | 'mine' | 'personal';

export interface RoutineItem {
  id: string;
  title: string;
  sharing?: RoutineSharing;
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

export const ROUTINE_SHARING: RoutineSharing[] = [
  'both',
  'either',
  'mine',
  'personal',
];

export const ROUTINE_SHARING_LABELS: Record<
  RoutineSharing,
  { label: string; hint: string }
> = {
  both: { label: 'Both', hint: 'Done together. One tick credits both.' },
  either: {
    label: 'Either',
    hint: 'Whoever does it. The other is covered.',
  },
  mine: { label: 'Mine', hint: 'One person’s job. Partner can see it.' },
  personal: { label: 'Personal', hint: 'Private. Partner never sees it.' },
};

/** Suggested sharing for the starter routines, matched by title. */
const SHARING_BY_TITLE: Record<string, RoutineSharing> = {
  cooking: 'both',
  parenting: 'both',
  'dish washing': 'either',
  declutter: 'either',
  laundry: 'mine',
  'wake up @ 4:30 am': 'personal',
  'morning study': 'personal',
  'office work': 'personal',
  'less distraction': 'personal',
  'night brushing': 'personal',
  'bed @ 9 pm': 'personal',
};

/**
 * Resolves a routine's sharing type. Routines saved before sharing existed
 * are matched by title, and anything unknown stays visible ("mine"), which
 * is how every routine behaved before.
 */
export function getRoutineSharing(
  routine: Pick<RoutineItem, 'title' | 'sharing'>
): RoutineSharing {
  if (routine.sharing) return routine.sharing;
  return SHARING_BY_TITLE[routine.title.trim().toLowerCase()] ?? 'mine';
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
    sharing: 'personal',
    icon: '🌅',
    timeOfDay: 'Morning',
    category: 'Health',
    sortOrder: 0,
    isActive: true,
  },
  {
    title: 'Morning study',
    sharing: 'personal',
    icon: '📖',
    timeOfDay: 'Morning',
    category: 'Personal',
    sortOrder: 1,
    isActive: true,
  },
  {
    title: 'Cooking',
    sharing: 'both',
    icon: '🍳',
    timeOfDay: 'Morning',
    category: 'Household',
    sortOrder: 2,
    isActive: true,
  },
  {
    title: 'Office work',
    sharing: 'personal',
    icon: '💼',
    timeOfDay: 'Daytime',
    category: 'Work',
    sortOrder: 3,
    isActive: true,
  },
  {
    title: 'Parenting',
    sharing: 'both',
    icon: '👨‍👩‍👧',
    timeOfDay: 'Daytime',
    category: 'Parenting',
    sortOrder: 4,
    isActive: true,
  },
  {
    title: 'Laundry',
    sharing: 'mine',
    icon: '🧺',
    timeOfDay: 'Daytime',
    category: 'Household',
    sortOrder: 5,
    isActive: true,
  },
  {
    title: 'Dish washing',
    sharing: 'either',
    icon: '🍽️',
    timeOfDay: 'Evening',
    category: 'Household',
    sortOrder: 6,
    isActive: true,
  },
  {
    title: 'Declutter',
    sharing: 'either',
    icon: '🧹',
    timeOfDay: 'Evening',
    category: 'Household',
    sortOrder: 7,
    isActive: true,
  },
  {
    title: 'Less distraction',
    sharing: 'personal',
    icon: '📵',
    timeOfDay: 'Evening',
    category: 'Personal',
    sortOrder: 8,
    isActive: true,
  },
  {
    title: 'Night brushing',
    sharing: 'personal',
    icon: '🪥',
    timeOfDay: 'Evening',
    category: 'Health',
    sortOrder: 9,
    isActive: true,
  },
  {
    title: 'Bed @ 9 pm',
    sharing: 'personal',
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
