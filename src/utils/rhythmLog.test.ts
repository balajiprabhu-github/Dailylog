import { describe, expect, it } from 'vitest';
import {
  formatHourSlot,
  generateHourSlots,
  getLocalDateString,
  shiftDate,
} from './date';
import {
  computeDailyMetrics,
  computeFocusStreak,
  computeMonthlyLeakInsights,
  computeMonthlyMetrics,
  flattenHourlyHistory,
} from './metrics';
import {
  createEmptyDailyLog,
  exportAsJson,
  exportHourlyCsv,
  mergeImportedHourlyCsv,
  parseImportedJson,
  renameCategoryInData,
  syncLogSlots,
} from './storage';
import { DEFAULT_SETTINGS, type RhythmLogData } from '../types/log';

describe('date utilities', () => {
  it('generates 17 active hour slots from 4 AM to 9 PM', () => {
    const slots = generateHourSlots(4, 21);
    expect(slots).toHaveLength(17);
    expect(slots[0]).toBe('4:00 AM - 5:00 AM');
    expect(slots[8]).toBe('12:00 PM - 1:00 PM');
    expect(slots[16]).toBe('8:00 PM - 9:00 PM');
  });

  it('formats midnight and noon boundaries accurately', () => {
    expect(formatHourSlot(0)).toBe('12:00 AM - 1:00 AM');
    expect(formatHourSlot(11)).toBe('11:00 AM - 12:00 PM');
    expect(formatHourSlot(23)).toBe('11:00 PM - 12:00 AM');
  });

  it('shifts local dates across month boundaries', () => {
    expect(shiftDate('2026-12-01', -1)).toBe('2026-11-30');
    expect(shiftDate('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('formats local date string as YYYY-MM-DD', () => {
    const d = new Date(2026, 11, 10, 23, 55, 0);
    expect(getLocalDateString(d)).toBe('2026-12-10');
  });
});

describe('metrics calculations', () => {
  it('computes daily scorecard metrics accurately', () => {
    const log = createEmptyDailyLog(4, 21);
    log.entries[0] = {
      hourSlot: '4:00 AM - 5:00 AM',
      task: 'Deep coding',
      categories: ['Deep Work'],
      focus: 'High Focus',
      alignment: 'Aligned',
      notes: '',
    };
    log.entries[1] = {
      hourSlot: '5:00 AM - 6:00 AM',
      task: 'YouTube drift',
      categories: ['Leisure / Distraction'],
      focus: 'Low / Distracted',
      alignment: 'Flaw / Leak',
      notes: 'Watched random clips',
    };
    log.entries[2] = {
      hourSlot: '6:00 AM - 7:00 AM',
      task: 'Run + breakfast',
      categories: ['Health / Exercise', 'Meals / Breaks'],
      focus: 'Moderate',
      alignment: 'Aligned',
      notes: '',
    };

    const metrics = computeDailyMetrics(log, 17);
    expect(metrics.loggedHours).toBe(3);
    expect(metrics.focusHours).toBe(1);
    expect(metrics.flawHours).toBe(1);
    expect(metrics.alignedHours).toBe(2);
    expect(metrics.alignmentPct).toBe(67);
    expect(
      metrics.categoryBreakdown.find((c) => c.category === 'Deep Work')?.hours
    ).toBe(1);
    expect(
      metrics.categoryBreakdown.find((c) => c.category === 'Health / Exercise')
        ?.hours
    ).toBe(0.5);
  });

  it('computes monthly metrics across multiple days', () => {
    const day1 = createEmptyDailyLog(4, 21);
    day1.entries[3] = {
      hourSlot: '7:00 AM - 8:00 AM',
      task: 'Spec writing',
      categories: ['Deep Work'],
      focus: 'High Focus',
      alignment: 'Aligned',
      notes: '',
    };

    const day2 = createEmptyDailyLog(4, 21);
    day2.entries[3] = {
      hourSlot: '7:00 AM - 8:00 AM',
      task: 'Distracted',
      categories: ['Leisure / Distraction'],
      focus: 'Low / Distracted',
      alignment: 'Flaw / Leak',
      notes: 'Phone scrolling',
    };

    const monthly = computeMonthlyMetrics(
      {
        '2026-12-09': day1,
        '2026-12-10': day2,
        '2026-11-30': day1, // different month, excluded
      },
      '2026-12'
    );

    expect(monthly.daysLogged).toBe(2);
    expect(monthly.totalHoursLogged).toBe(2);
    expect(monthly.focusHours).toBe(1);
    expect(monthly.flawHours).toBe(1);
    expect(monthly.alignmentPct).toBe(50);
  });

  it('computes focus streak and monthly leak insights', () => {
    const d1 = createEmptyDailyLog(4, 21);
    d1.entries[3].focus = 'High Focus';
    d1.entries[4].focus = 'High Focus';
    d1.entries[9].alignment = 'Flaw / Leak';
    d1.entries[9].categories = ['Leisure / Distraction'];
    d1.retrospection.flawBottleneck = 'Post-lunch drift';
    d1.retrospection.tomorrowsAdjustment = 'Take a 10m walk';

    const d2 = createEmptyDailyLog(4, 21);
    d2.entries[3].focus = 'High Focus';
    d2.entries[4].focus = 'High Focus';
    d2.entries[9].alignment = 'Flaw / Leak';
    d2.entries[9].categories = ['Leisure / Distraction'];

    const logs = { '2026-12-09': d1, '2026-12-10': d2 };
    expect(computeFocusStreak(logs, 2, '2026-12-10')).toBe(2);

    const insights = computeMonthlyLeakInsights(logs, '2026-12');
    expect(insights.topLeakHours[0]).toEqual({
      hourSlot: '1:00 PM - 2:00 PM',
      count: 2,
    });
    expect(insights.topLeakCategories[0].label).toBe('Leisure / Distraction');
    expect(insights.recentReflections[0].tomorrowsAdjustment).toBe(
      'Take a 10m walk'
    );
  });
});

describe('storage, sync, and export/import', () => {
  it('preserves existing slots when waking window expands', () => {
    const log = createEmptyDailyLog(4, 21);
    log.entries[0].task = 'Early meditation';
    const synced = syncLogSlots(log, 4, 23);
    expect(synced.entries).toHaveLength(19);
    expect(synced.entries[0].task).toBe('Early meditation');
  });

  it('round-trips JSON export and import', () => {
    const log = createEmptyDailyLog(4, 21);
    log.entries[4].task = 'Design review';
    log.entries[4].categories = ['Meetings / Admin'];
    log.retrospection.topWin = 'Finished PRD';

    const data: RhythmLogData = {
      settings: { ...DEFAULT_SETTINGS },
      dailyLogs: { '2026-12-10': log },
    };

    const json = exportAsJson(data);
    const restored = parseImportedJson(json);
    expect(restored.dailyLogs['2026-12-10'].entries[4].task).toBe(
      'Design review'
    );
    expect(restored.dailyLogs['2026-12-10'].retrospection.topWin).toBe(
      'Finished PRD'
    );
  });

  it('exports and merges hourly CSV with commas and quotes', () => {
    const log = createEmptyDailyLog(4, 21);
    log.entries[0] = {
      hourSlot: '4:00 AM - 5:00 AM',
      task: 'Write "clean" code, tests',
      categories: ['Deep Work', 'Learning / Reading'],
      focus: 'High Focus',
      alignment: 'Aligned',
      notes: 'No leaks, felt great',
    };

    const csv = exportHourlyCsv({ '2026-12-10': log });
    const merged = mergeImportedHourlyCsv(csv, {
      settings: { ...DEFAULT_SETTINGS },
      dailyLogs: {},
    });

    const rows = flattenHourlyHistory(merged.dailyLogs);
    expect(rows).toHaveLength(1);
    expect(rows[0].task).toBe('Write "clean" code, tests');
    expect(rows[0].categories).toEqual(['Deep Work', 'Learning / Reading']);
    expect(rows[0].notes).toBe('No leaks, felt great');
  });

  it('renames a category across settings, colors, and existing daily logs', () => {
    const log = createEmptyDailyLog(4, 21);
    log.entries[0].categories = ['Meetings / Admin', 'Deep Work'];
    const data: RhythmLogData = {
      settings: {
        ...DEFAULT_SETTINGS,
        categories: [...DEFAULT_SETTINGS.categories],
        categoryColors: { 'Meetings / Admin': 'teal' },
      },
      dailyLogs: { '2026-12-10': log },
    };

    const updated = renameCategoryInData(
      data,
      'Meetings / Admin',
      'Meetings & Ops'
    );
    expect(updated.settings.categories).toContain('Meetings & Ops');
    expect(updated.settings.categories).not.toContain('Meetings / Admin');
    expect(updated.settings.categoryColors?.['Meetings & Ops']).toBe('teal');
    expect(updated.dailyLogs['2026-12-10'].entries[0].categories).toEqual([
      'Meetings & Ops',
      'Deep Work',
    ]);
  });
});
