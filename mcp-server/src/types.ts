// Mirrors the shapes the Daily Pal web app stores in Firestore
// (see ../src/types/log.ts and ../src/types/routines.ts).

export type FocusLevel = 'High Focus' | 'Moderate' | 'Low / Distracted' | 'Rest / Off';
export type HabitAlignment = 'Aligned' | 'Neutral' | 'Flaw / Leak';

export interface HourlyEntry {
  hourSlot: string;
  planned?: string;
  task: string;
  categories: string[];
  focus: FocusLevel | '';
  alignment: HabitAlignment | '';
  notes: string;
}

export interface DailyRetrospection {
  topWin: string;
  flawBottleneck: string;
  tomorrowsAdjustment: string;
}

export interface DailyLog {
  entries: HourlyEntry[];
  retrospection: DailyRetrospection;
}

export interface AppSettings {
  targetFocusHours: number;
  activeStartHour: number;
  activeEndHour: number;
  categories: string[];
}

export interface RhythmLogData {
  settings: AppSettings;
  dailyLogs: Record<string, DailyLog>;
}

export type RoutineCheckStatus = 'done' | 'missed' | 'na';

export interface RoutineItem {
  id: string;
  title: string;
  icon: string;
  timeOfDay: string;
  category: string;
  sortOrder: number;
  isActive: boolean;
}

export interface HouseholdView {
  name: string;
  routines: RoutineItem[];
  /** Only the owner's own check-ins: logs[date][routineId] */
  ownerLogs: Record<string, Record<string, RoutineCheckStatus | null>>;
}

/** Read-only access to one person's Daily Pal data. */
export interface DailyPalSource {
  getLogData(): Promise<RhythmLogData>;
  getHousehold(): Promise<HouseholdView | null>;
}

export const FOCUS_LEVELS: FocusLevel[] = ['High Focus', 'Moderate', 'Low / Distracted', 'Rest / Off'];
export const ALIGNMENT_OPTIONS: HabitAlignment[] = ['Aligned', 'Neutral', 'Flaw / Leak'];

export const DEFAULT_SETTINGS: AppSettings = {
  targetFocusHours: 8,
  activeStartHour: 4,
  activeEndHour: 21,
  categories: [],
};
