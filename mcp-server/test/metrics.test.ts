import { describe, expect, it } from 'vitest';
import { normalizeHousehold, normalizeLogData } from '../src/normalize.js';
import { buildDay, buildProgress, buildRangeSummary } from '../src/metrics.js';
import { buildRoutines } from '../src/routines.js';
import { nowInZone, slotStartHour } from '../src/time.js';
import { rawHousehold, rawUserDoc } from './fixtures.js';

const data = normalizeLogData(rawUserDoc);

describe('normalize', () => {
  it('drops keys that are not dates', () => {
    expect(Object.keys(data.dailyLogs).sort()).toEqual(['2026-12-12', '2026-12-13']);
  });
  it('keeps only the owner\'s routine check-ins', () => {
    const h = normalizeHousehold(rawHousehold, 'owner');
    expect(h.ownerLogs['2026-12-13']).toEqual({ r1: 'done', r2: 'missed' });
    expect(JSON.stringify(h)).not.toContain('partner@example.com');
  });
});

describe('buildDay', () => {
  it('matches the app scorecard', () => {
    const day = buildDay(data, '2026-12-12');
    expect(day.found).toBe(true);
    if (!day.found) return;
    expect(day.metrics).toMatchObject({ loggedHours: 2, focusHours: 0, flawHours: 1, alignedHours: 1, alignmentPct: 50, totalSlots: 17 });
    expect(day.retrospection?.topWin).toBe('Studied early');
  });
  it('says when a day has no log', () => {
    expect(buildDay(data, '2026-01-01').found).toBe(false);
  });
});

describe('buildProgress', () => {
  it('compares planned and actual for elapsed hours', () => {
    const p = buildProgress(data, '2026-12-13', 10, 15);
    expect(p.dayStatus).toBe('in progress');
    expect(p.elapsedSlots).toBe(6);
    expect(p.loggedElapsedSlots).toBe(1);
    expect(p.plannedButNotLogged).toEqual([{ hour: '5:00 AM - 6:00 AM', planned: 'Exercise' }]);
    expect(p.currentSlot?.planned).toBe('Standup');
    expect(p.metrics.focusHours).toBe(1);
  });
});

describe('buildRangeSummary', () => {
  it('totals days in range', () => {
    const s = buildRangeSummary(data, '2026-12-01', '2026-12-31', true);
    expect(s.daysLogged).toBe(2);
    expect(s.totals).toMatchObject({ loggedHours: 3, focusHours: 1, flawHours: 1, alignedHours: 2, daysHittingFocusTarget: 0 });
    expect(s.topLeakHours[0]).toEqual({ hour: '4:00 AM - 5:00 AM', count: 1 });
    expect(s.reflections).toHaveLength(1);
  });
});

describe('buildRoutines', () => {
  it('lists active routines with the owner\'s status', () => {
    const r = buildRoutines(normalizeHousehold(rawHousehold, 'owner'), '2026-12-13', 2);
    expect(r.activeRoutines).toBe(2);
    expect(r.done).toBe(1);
    expect(r.lastDays).toEqual([
      { date: '2026-12-12', done: 1, missed: 0, notChecked: 0 },
      { date: '2026-12-13', done: 1, missed: 1, notChecked: 0 },
    ]);
  });
});

describe('time', () => {
  it('uses the owner\'s time zone for today', () => {
    expect(nowInZone('Asia/Kolkata', new Date('2026-12-12T20:00:00Z'))).toMatchObject({ date: '2026-12-13', hour: 1, minute: 30 });
  });
  it('parses slot labels', () => {
    expect(slotStartHour('12:00 PM - 1:00 PM')).toBe(12);
    expect(slotStartHour('12:00 AM - 1:00 AM')).toBe(0);
    expect(slotStartHour('8:00 PM - 9:00 PM')).toBe(20);
  });
});
