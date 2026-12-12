export type FocusLevel =
  | 'High Focus'
  | 'Moderate'
  | 'Low / Distracted'
  | 'Rest / Off';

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

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppSettings {
  targetFocusHours: number;
  activeStartHour: number; // 0-23, default 4 (4:00 AM)
  activeEndHour: number; // 1-24, default 21 (ends at 9:00 PM)
  categories: string[];
  categoryColors?: Record<string, string>;
  theme?: ThemeMode;
}

export interface RhythmLogData {
  settings: AppSettings;
  dailyLogs: Record<string, DailyLog>; // keyed by YYYY-MM-DD
}

export type AppView = 'daily' | 'routines' | 'history' | 'monthly';

export const DEFAULT_CATEGORIES: string[] = [
  'Deep Work',
  'Meetings / Admin',
  'Learning / Reading',
  'Health / Exercise',
  'Meals / Breaks',
  'Errands / Chores',
  'Leisure / Distraction',
  'Sleep / Rest',
];

export const FOCUS_LEVELS: FocusLevel[] = [
  'High Focus',
  'Moderate',
  'Low / Distracted',
  'Rest / Off',
];

export const ALIGNMENT_OPTIONS: HabitAlignment[] = [
  'Aligned',
  'Neutral',
  'Flaw / Leak',
];

export const DEFAULT_SETTINGS: AppSettings = {
  targetFocusHours: 8,
  activeStartHour: 4,
  activeEndHour: 21,
  categories: [...DEFAULT_CATEGORIES],
  theme: 'system',
};
