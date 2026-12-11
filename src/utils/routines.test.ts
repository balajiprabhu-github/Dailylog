import { describe, expect, it } from 'vitest';
import { createStarterRoutines, type HouseholdData } from '../types/routines';
import {
  computeHouseholdDashboard,
  computeWeeklySummary,
  exportHouseholdCsv,
  getMondayOfWeek,
  getWeekDates,
} from './routinesMetrics';

function makeHousehold(): HouseholdData {
  const routines = createStarterRoutines('2026-12-07T00:00:00.000Z').slice(0, 2);
  return {
    id: 'hh1',
    name: 'Balaji & Keerthi',
    inviteCode: 'BK2026',
    memberIds: ['u1', 'u2'],
    members: {
      u1: {
        uid: 'u1',
        name: 'Balaji',
        email: 'balaji@example.com',
        photoURL: null,
        color: '#2563EB',
      },
      u2: {
        uid: 'u2',
        name: 'Keerthi',
        email: 'keerthi@example.com',
        photoURL: null,
        color: '#10B981',
      },
    },
    routines,
    logs: {
      '2026-12-07': {
        u1: { [routines[0].id]: true, [routines[1].id]: true },
        u2: { [routines[0].id]: true },
      },
      '2026-12-10': {
        u1: { [routines[0].id]: true },
        u2: { [routines[1].id]: true },
      },
    },
  };
}

describe('routines metrics', () => {
  it('resolves Monday of any date in the week', () => {
    expect(getMondayOfWeek('2026-12-10')).toBe('2026-12-07'); // Thursday -> Monday
    expect(getMondayOfWeek('2026-12-13')).toBe('2026-12-07'); // Sunday -> Monday
    expect(getMondayOfWeek('2026-12-07')).toBe('2026-12-07'); // Monday -> Monday
  });

  it('generates 7 consecutive days Mon-Sun', () => {
    const days = getWeekDates('2026-12-07');
    expect(days).toHaveLength(7);
    expect(days[0].shortDay).toBe('Mon');
    expect(days[6].shortDay).toBe('Sun');
    expect(days[6].date).toBe('2026-12-13');
  });

  it('computes weekly summary and completion percentage', () => {
    const hh = makeHousehold();
    const summary = computeWeeklySummary(hh, '2026-12-07');
    expect(summary.pointsByMember.u1).toBe(3);
    expect(summary.pointsByMember.u2).toBe(2);
    expect(summary.totalPoints).toBe(5);
    // 2 routines * 7 days * 2 members = 28 possible -> 5/28 = 18%
    expect(summary.possiblePoints).toBe(28);
    expect(summary.completionPct).toBe(18);
  });

  it('computes household dashboard totals, breakdown, and CSV export', () => {
    const hh = makeHousehold();
    const dash = computeHouseholdDashboard(hh, '2026-12-10');
    expect(dash.totalPointsByMember.u1).toBe(3);
    expect(dash.totalPointsByMember.u2).toBe(2);
    expect(dash.totalCombinedPoints).toBe(5);
    expect(dash.weeklyTrends).toHaveLength(1);
    expect(dash.routineBreakdown[0].combinedTotal).toBe(3);

    const csv = exportHouseholdCsv(hh);
    expect(csv).toContain('Week Starting,Date,Member,Routine,Category,Completed,Points');
    expect(csv).toContain('Balaji');
    expect(csv).toContain('Keerthi');
  });

  it('excludes N/A entries from possiblePoints and awards 0 pts for missed', () => {
    const hh = makeHousehold();
    const r0 = hh.routines[0].id;
    const r1 = hh.routines[1].id;
    hh.logs['2026-12-08'] = {
      u1: { [r0]: 'missed', [r1]: 'na' },
      u2: { [r0]: 'na', [r1]: 'na' },
    };
    const summary = computeWeeklySummary(hh, '2026-12-07');
    expect(summary.totalPoints).toBe(5);
    // 28 raw possible - 3 N/A = 25 possible -> 5/25 = 20%
    expect(summary.possiblePoints).toBe(25);
    expect(summary.completionPct).toBe(20);
  });
});
