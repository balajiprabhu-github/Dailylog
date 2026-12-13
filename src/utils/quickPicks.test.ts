import { describe, expect, it } from 'vitest';
import type { DailyLog, HourlyEntry } from '../types/log';
import { getQuickActivities } from './quickPicks';

const entry = (task: string, categories: string[]): HourlyEntry => ({
  hourSlot: 'x',
  task,
  categories,
  focus: '',
  alignment: '',
  notes: '',
});
const day = (...entries: HourlyEntry[]): DailyLog => ({
  entries,
  retrospection: { topWin: '', flawBottleneck: '', tomorrowsAdjustment: '' },
});

describe('getQuickActivities', () => {
  it('ranks tasks by how often they were logged, case-insensitively', () => {
    const logs = {
      '2026-12-12': day(entry('Deep work', ['Deep Work']), entry('Cooking', ['Meals / Breaks'])),
      '2026-12-13': day(entry('deep work', ['Deep Work']), entry('', ['Sleep / Rest'])),
    };
    const picks = getQuickActivities(logs, '2026-12-13');
    expect(picks.map((p) => p.task)).toEqual(['deep work', 'Cooking']);
    expect(picks[0].count).toBe(2);
  });

  it('uses the most recent categories for a task and ignores old days', () => {
    const logs = {
      '2026-11-01': day(entry('Study', ['Old'])),
      '2026-12-10': day(entry('Study', ['Learning / Reading'])),
      '2026-12-12': day(entry('Study', ['Learning / Reading', 'Deep Work'])),
    };
    const [study] = getQuickActivities(logs, '2026-12-13');
    expect(study.categories).toEqual(['Learning / Reading', 'Deep Work']);
    expect(study.count).toBe(2);
  });
});
