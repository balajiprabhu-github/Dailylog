import { describe, expect, it } from 'vitest';
import type { DailyLog, HourlyEntry } from '../types/log';
import { getActivityPicks } from './quickPicks';

const H7 = '7:00 AM - 8:00 AM';
const H10 = '10:00 AM - 11:00 AM';
const entry = (hourSlot: string, task: string, categories: string[]): HourlyEntry => ({
  hourSlot,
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
const CATS = ['Deep Work', 'Laundry', 'Cooking & Meal Prep', 'Bath'];

describe('getActivityPicks', () => {
  it('puts what you usually do at this hour first', () => {
    const logs = {
      '2026-12-11': day(entry(H7, '', ['Laundry']), entry(H10, '', ['Deep Work'])),
      '2026-12-12': day(entry(H10, '', ['Deep Work']), entry(H10, '', ['Deep Work'])),
    };
    const at7 = getActivityPicks(logs, '2026-12-13', H7, CATS).map((p) => p.label);
    expect(at7[0]).toBe('Laundry');
    const at10 = getActivityPicks(logs, '2026-12-13', H10, CATS).map((p) => p.label);
    expect(at10[0]).toBe('Deep Work');
  });

  it('lists each thing once, merging tasks named like categories', () => {
    const logs = {
      '2026-12-12': day(
        entry(H7, 'Laundry', ['Laundry']),
        entry(H7, 'laundry', []),
        entry(H7, 'Getting ready', ['Bath'])
      ),
    };
    const picks = getActivityPicks(logs, '2026-12-13', H7, CATS);
    expect(picks.filter((p) => p.label.toLowerCase() === 'laundry')).toHaveLength(1);
    const ready = picks.find((p) => p.label === 'Getting ready');
    expect(ready).toEqual({ label: 'Getting ready', kind: 'task', categories: ['Bath'] });
    expect(picks).toHaveLength(CATS.length + 1);
  });

  it('keeps unused categories in settings order', () => {
    const picks = getActivityPicks({}, '2026-12-13', H7, CATS);
    expect(picks.map((p) => p.label)).toEqual(CATS);
  });
});
