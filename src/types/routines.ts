export type RoutineTimeOfDay = 'Morning' | 'Daytime' | 'Evening';

export type RoutineCategory =
  | 'Health'
  | 'Household'
  | 'Work'
  | 'Parenting'
  | 'Personal';

export interface RoutineItem {
  id: string;
  title: string;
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
    icon: '🌅',
    timeOfDay: 'Morning',
    category: 'Health',
    sortOrder: 0,
    isActive: true,
  },
  {
    title: 'Morning study',
    icon: '📖',
    timeOfDay: 'Morning',
    category: 'Personal',
    sortOrder: 1,
    isActive: true,
  },
  {
    title: 'Cooking',
    icon: '🍳',
    timeOfDay: 'Morning',
    category: 'Household',
    sortOrder: 2,
    isActive: true,
  },
  {
    title: 'Office work',
    icon: '💼',
    timeOfDay: 'Daytime',
    category: 'Work',
    sortOrder: 3,
    isActive: true,
  },
  {
    title: 'Parenting',
    icon: '👨‍👩‍👧',
    timeOfDay: 'Daytime',
    category: 'Parenting',
    sortOrder: 4,
    isActive: true,
  },
  {
    title: 'Laundry',
    icon: '🧺',
    timeOfDay: 'Daytime',
    category: 'Household',
    sortOrder: 5,
    isActive: true,
  },
  {
    title: 'Dish washing',
    icon: '🍽️',
    timeOfDay: 'Evening',
    category: 'Household',
    sortOrder: 6,
    isActive: true,
  },
  {
    title: 'Declutter',
    icon: '🧹',
    timeOfDay: 'Evening',
    category: 'Household',
    sortOrder: 7,
    isActive: true,
  },
  {
    title: 'Less distraction',
    icon: '📵',
    timeOfDay: 'Evening',
    category: 'Personal',
    sortOrder: 8,
    isActive: true,
  },
  {
    title: 'Night brushing',
    icon: '🪥',
    timeOfDay: 'Evening',
    category: 'Health',
    sortOrder: 9,
    isActive: true,
  },
  {
    title: 'Bed @ 9 pm',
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
