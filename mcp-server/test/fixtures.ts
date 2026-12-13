import { normalizeHousehold, normalizeLogData } from '../src/normalize.js';
import type { DailyPalSource } from '../src/types.js';

export const rawUserDoc = {
  email: 'owner@example.com',
  settings: { targetFocusHours: 4, activeStartHour: 4, activeEndHour: 21 },
  dailyLogs: {
    '2026-12-12': {
      entries: [
        { hourSlot: '4:00 AM - 5:00 AM', planned: 'Fresh up · Study', task: 'Fresh up', categories: ['Sleep'], focus: 'Rest / Off', alignment: 'Flaw / Leak', notes: '' },
        { hourSlot: '5:00 AM - 6:00 AM', planned: 'Study', task: 'Study', categories: ['Brush', 'Side Projects'], focus: 'Moderate', alignment: 'Aligned', notes: '' },
        { hourSlot: '6:00 AM - 7:00 AM', planned: 'Exercise', task: '', categories: [], focus: '', alignment: '', notes: '' },
      ],
      retrospection: { topWin: 'Studied early', flawBottleneck: 'Slept in', tomorrowsAdjustment: 'Bed by 9' },
    },
    '2026-12-13': {
      entries: [
        { hourSlot: '4:00 AM - 5:00 AM', planned: 'Study', task: 'LLM course', categories: ['Learning'], focus: 'High Focus', alignment: 'Aligned', notes: '' },
        { hourSlot: '5:00 AM - 6:00 AM', planned: 'Exercise', task: '', categories: [], focus: '', alignment: '', notes: '' },
        { hourSlot: '10:00 AM - 11:00 AM', planned: 'Standup', task: '', categories: [], focus: '', alignment: '', notes: '' },
      ],
      retrospection: { topWin: '', flawBottleneck: '', tomorrowsAdjustment: '' },
    },
    'not-a-date': { entries: [] },
  },
};

export const rawHousehold = {
  name: 'Our Household',
  memberIds: ['owner', 'partner'],
  members: { partner: { name: 'Partner', email: 'partner@example.com' } },
  routines: [
    { id: 'r1', title: 'Morning study', icon: '📖', timeOfDay: 'Morning', category: 'Personal', sortOrder: 1, isActive: true },
    { id: 'r2', title: 'Laundry', icon: '🧺', timeOfDay: 'Daytime', category: 'Household', sortOrder: 2, isActive: true },
    { id: 'r3', title: 'Old', icon: '', timeOfDay: 'Evening', category: 'Personal', sortOrder: 3, isActive: false },
  ],
  logs: {
    '2026-12-13': { owner: { r1: true, r2: 'missed' }, partner: { r1: 'done', r2: 'done' } },
    '2026-12-12': { owner: { r1: 'done', r2: 'na' } },
  },
};

export function fakeSource(): DailyPalSource {
  return {
    getLogData: async () => normalizeLogData(rawUserDoc),
    getHousehold: async () => normalizeHousehold(rawHousehold, 'owner'),
  };
}
