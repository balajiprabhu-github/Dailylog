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
  /** Light-mode check-ins for the day (anchors and leaks). */
  light?: LightDay;
}

/** The three daily check-ins in light mode. */
export type CheckInSlot = 'morning' | 'afternoon' | 'night';

export const CHECK_IN_SLOTS: CheckInSlot[] = ['morning', 'afternoon', 'night'];

export const CHECK_IN_LABELS: Record<CheckInSlot, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  night: 'Night',
};

/** How a leak is asked about at a check-in. */
export type LeakMeasure = 'time' | 'yesno' | 'count';

/** Rough time spent on a leak since the last check-in. */
export type TimeBucket = 'none' | 'lt15' | '15to60' | '1h';

export const TIME_BUCKETS: TimeBucket[] = ['none', 'lt15', '15to60', '1h'];

export const TIME_BUCKET_LABELS: Record<TimeBucket, string> = {
  none: 'None',
  lt15: '<15m',
  '15to60': '15–60m',
  '1h': '1h+',
};

export type LeakAnswer = TimeBucket | boolean | number;

export interface LeakDef {
  id: string;
  name: string;
  measure: LeakMeasure;
  askAt: CheckInSlot[];
  active: boolean;
}

export interface AnchorDef {
  id: string;
  title: string;
  /** 24h "HH:MM". */
  start: string;
  end: string;
}

export type AnchorOutcome = 'done' | 'shrunk' | 'moved' | 'missed';

export const ANCHOR_OUTCOMES: AnchorOutcome[] = ['done', 'shrunk', 'moved', 'missed'];

export const ANCHOR_OUTCOME_LABELS: Record<AnchorOutcome, string> = {
  done: 'Done',
  shrunk: 'Shrunk',
  moved: 'Moved',
  missed: 'Missed',
};

export interface AnchorLog {
  outcome: AnchorOutcome;
  /** Why it was missed or moved (one of the miss reasons). */
  reason?: string;
}

export interface LightDay {
  anchors: Record<string, AnchorLog>;
  leaks: Record<string, Partial<Record<CheckInSlot, LeakAnswer>>>;
}

export type LogMode = 'light' | 'audit';

export interface LightSettings {
  /** "light": anchors and check-ins. "audit": the full hour-by-hour log. */
  logMode: LogMode;
  anchors: AnchorDef[];
  leaks: LeakDef[];
  missReasons: string[];
  /** The one change you chose for a week. */
  weeklyFix?: { weekStart: string; text: string };
}

export const MAX_ACTIVE_LEAKS = 3;

export const DEFAULT_LIGHT_SETTINGS: LightSettings = {
  logMode: 'light',
  anchors: [
    { id: 'anchor_study', title: 'Study', start: '04:30', end: '05:30' },
    { id: 'anchor_deep', title: 'Deep work', start: '10:00', end: '12:00' },
    { id: 'anchor_family', title: 'Family time', start: '18:00', end: '20:00' },
  ],
  leaks: [
    {
      id: 'leak_youtube',
      name: 'YouTube',
      measure: 'time',
      askAt: ['morning', 'afternoon', 'night'],
      active: true,
    },
  ],
  missReasons: [
    'YouTube',
    'Started late',
    'Low energy',
    'Interrupted',
    'Planned too much',
  ],
};

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppSettings {
  targetFocusHours: number;
  activeStartHour: number; // 0-23, default 4 (4:00 AM)
  activeEndHour: number; // 1-24, default 21 (ends at 9:00 PM)
  categories: string[];
  categoryColors?: Record<string, string>;
  theme?: ThemeMode;
  light: LightSettings;
}

export interface RhythmLogData {
  settings: AppSettings;
  dailyLogs: Record<string, DailyLog>; // keyed by YYYY-MM-DD
}

export type AppView = 'log' | 'analytics' | 'settings';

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
  light: DEFAULT_LIGHT_SETTINGS,
};
