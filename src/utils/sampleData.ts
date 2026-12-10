import { type DailyLog, type RhythmLogData, DEFAULT_SETTINGS } from '../types/log';
import { getLocalDateString, shiftDate } from './date';
import { syncLogSlots } from './storage';

export function generateSampleData(baseDate: string = getLocalDateString()): RhythmLogData {
  const { activeStartHour, activeEndHour } = DEFAULT_SETTINGS;

  const makeDay = (
    date: string,
    overrides: Record<
      number,
      {
        task: string;
        categories: string[];
        focus: DailyLog['entries'][0]['focus'];
        alignment: DailyLog['entries'][0]['alignment'];
        notes?: string;
      }
    >,
    retro: DailyLog['retrospection']
  ): [string, DailyLog] => {
    const log = syncLogSlots(undefined, activeStartHour, activeEndHour);
    for (const [idxStr, val] of Object.entries(overrides)) {
      const idx = Number(idxStr);
      if (log.entries[idx]) {
        log.entries[idx] = {
          ...log.entries[idx],
          task: val.task,
          categories: val.categories,
          focus: val.focus,
          alignment: val.alignment,
          notes: val.notes ?? '',
        };
      }
    }
    log.retrospection = retro;
    return [date, log];
  };

  // Slot index 0 = 4-5 AM, 1 = 5-6 AM, 2 = 6-7 AM, 3 = 7-8 AM, 4 = 8-9 AM,
  // 5 = 9-10 AM, 6 = 10-11 AM, 7 = 11-12 PM, 8 = 12-1 PM, 9 = 1-2 PM,
  // 10 = 2-3 PM, 11 = 3-4 PM, 12 = 4-5 PM, 13 = 5-6 PM, 14 = 6-7 PM,
  // 15 = 7-8 PM, 16 = 8-9 PM

  const days = [
    makeDay(
      baseDate,
      {
        0: { task: 'Still asleep', categories: ['Sleep / Rest'], focus: 'Rest / Off', alignment: 'Neutral' },
        1: { task: 'Morning run & stretch', categories: ['Health / Exercise'], focus: 'High Focus', alignment: 'Aligned' },
        2: { task: 'Breakfast & coffee', categories: ['Meals / Breaks'], focus: 'Moderate', alignment: 'Aligned' },
        3: { task: 'Architecture spec & PR reviews', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        4: { task: 'Core feature implementation', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        5: { task: 'Core feature implementation', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        6: { task: 'Standup & sprint sync', categories: ['Meetings / Admin'], focus: 'Moderate', alignment: 'Aligned' },
        7: { task: 'API integration & tests', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        8: { task: 'Lunch break', categories: ['Meals / Breaks'], focus: 'Rest / Off', alignment: 'Aligned' },
        9: { task: 'Unplanned YouTube rabbit hole', categories: ['Leisure / Distraction'], focus: 'Low / Distracted', alignment: 'Flaw / Leak', notes: 'Watched tech videos right after lunch instead of starting afternoon block' },
        10: { task: 'Bug triage & email cleanup', categories: ['Meetings / Admin'], focus: 'Moderate', alignment: 'Neutral' },
        11: { task: 'Deep work sprint: UI polish', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
      },
      {
        topWin: 'Shipped core feature + tests before noon with 4 uninterrupted deep work hours.',
        flawBottleneck: 'Post-lunch YouTube drift cost 1 hour of prime afternoon energy.',
        tomorrowsAdjustment: 'Set a 15-min timer after lunch and keep phone in another room.',
      }
    ),
    makeDay(
      shiftDate(baseDate, -1),
      {
        0: { task: 'Overslept', categories: ['Sleep / Rest'], focus: 'Rest / Off', alignment: 'Flaw / Leak', notes: 'Stayed up too late reading' },
        1: { task: 'Skipped workout, rushed prep', categories: ['Errands / Chores'], focus: 'Low / Distracted', alignment: 'Flaw / Leak', notes: 'Morning routine derailed by oversleeping' },
        2: { task: 'Quick breakfast', categories: ['Meals / Breaks'], focus: 'Moderate', alignment: 'Neutral' },
        3: { task: 'System design reading', categories: ['Learning / Reading'], focus: 'High Focus', alignment: 'Aligned' },
        4: { task: 'Database schema refactor', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        5: { task: 'Database schema refactor', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        6: { task: '1:1 & design review', categories: ['Meetings / Admin'], focus: 'Moderate', alignment: 'Aligned' },
        7: { task: 'Code review & docs', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        8: { task: 'Lunch & walk', categories: ['Meals / Breaks', 'Health / Exercise'], focus: 'Rest / Off', alignment: 'Aligned' },
        9: { task: 'Performance profiling', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        10: { task: 'Performance profiling', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        11: { task: 'Grocery run', categories: ['Errands / Chores'], focus: 'Moderate', alignment: 'Aligned' },
        12: { task: 'Social media scrolling', categories: ['Leisure / Distraction'], focus: 'Low / Distracted', alignment: 'Flaw / Leak', notes: 'Unstructured break turned into 1 hour' },
        13: { task: 'Strength training', categories: ['Health / Exercise'], focus: 'High Focus', alignment: 'Aligned' },
        14: { task: 'Dinner & family time', categories: ['Meals / Breaks'], focus: 'Rest / Off', alignment: 'Aligned' },
        15: { task: 'Technical book chapter', categories: ['Learning / Reading'], focus: 'Moderate', alignment: 'Aligned' },
        16: { task: 'Wind down & plan tomorrow', categories: ['Meals / Breaks'], focus: 'Rest / Off', alignment: 'Aligned' },
      },
      {
        topWin: 'Recovered from a slow morning to hit 6 High Focus hours.',
        flawBottleneck: '4–6 AM sleep/routine slip and 4 PM unstructured phone break.',
        tomorrowsAdjustment: 'Screens off by 9:30 PM to wake up cleanly at 4:45 AM.',
      }
    ),
    makeDay(
      shiftDate(baseDate, -2),
      {
        1: { task: '5k run', categories: ['Health / Exercise'], focus: 'High Focus', alignment: 'Aligned' },
        2: { task: 'Breakfast & journal', categories: ['Meals / Breaks'], focus: 'Moderate', alignment: 'Aligned' },
        3: { task: 'Deep work: analytics engine', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        4: { task: 'Deep work: analytics engine', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        5: { task: 'Deep work: unit tests', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        6: { task: 'Team planning', categories: ['Meetings / Admin'], focus: 'Moderate', alignment: 'Aligned' },
        7: { task: 'Planning follow-ups', categories: ['Meetings / Admin'], focus: 'Moderate', alignment: 'Neutral' },
        8: { task: 'Lunch', categories: ['Meals / Breaks'], focus: 'Rest / Off', alignment: 'Aligned' },
        9: { task: 'Left charger at home, errand', categories: ['Errands / Chores'], focus: 'Low / Distracted', alignment: 'Flaw / Leak', notes: 'Forgot laptop charger, lost 1 hr commuting back' },
        10: { task: 'Documentation & RFC', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        11: { task: 'Documentation & RFC', categories: ['Deep Work'], focus: 'High Focus', alignment: 'Aligned' },
        12: { task: 'Reading research papers', categories: ['Learning / Reading'], focus: 'High Focus', alignment: 'Aligned' },
        14: { task: 'Dinner prep', categories: ['Meals / Breaks'], focus: 'Rest / Off', alignment: 'Aligned' },
        15: { task: 'Evening walk', categories: ['Health / Exercise'], focus: 'Moderate', alignment: 'Aligned' },
      },
      {
        topWin: 'Hit 8 High Focus hours despite the midday errand.',
        flawBottleneck: 'Forgot charger in backpack — cost an hour of focus.',
        tomorrowsAdjustment: 'Pack bag the night before right after daily retrospection.',
      }
    ),
  ];

  const dailyLogs: Record<string, DailyLog> = {};
  for (const [date, log] of days) {
    dailyLogs[date] = log;
  }

  return {
    settings: {
      ...DEFAULT_SETTINGS,
      categories: [...DEFAULT_SETTINGS.categories],
    },
    dailyLogs,
  };
}
