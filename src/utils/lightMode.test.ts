import { describe, expect, it } from 'vitest';
import { DEFAULT_LIGHT_SETTINGS, type DailyLog, type LightSettings } from '../types/log';
import {
  canActivateLeak,
  checkInForHour,
  leakAnswerValue,
  normalizeLightDay,
  normalizeLightSettings,
  summarizeLightWeek,
  weekStartOf,
} from './lightMode';

const day = (light: DailyLog['light']): DailyLog =>
  ({ light } as unknown as DailyLog);

describe('normalizeLightSettings', () => {
  it('fills defaults when missing', () => {
    expect(normalizeLightSettings(undefined)).toEqual(DEFAULT_LIGHT_SETTINGS);
  });

  it('drops bad entries and keeps valid ones', () => {
    const s = normalizeLightSettings({
      logMode: 'audit',
      anchors: [{ id: 'a', title: 'Gym', start: '25:00', end: '07:00' }, { id: '', title: 'x' }],
      leaks: [{ id: 'l', name: 'Insta', measure: 'weird', askAt: ['night', 'nope'], active: false }],
      missReasons: [' Tired ', ''],
      weeklyFix: { weekStart: '2026-12-14', text: 'Phone away' },
    });
    expect(s.logMode).toBe('audit');
    expect(s.anchors).toEqual([{ id: 'a', title: 'Gym', start: '09:00', end: '07:00' }]);
    expect(s.leaks).toEqual([
      { id: 'l', name: 'Insta', measure: 'time', askAt: ['night'], active: false },
    ]);
    expect(s.missReasons).toEqual(['Tired']);
    expect(s.weeklyFix).toEqual({ weekStart: '2026-12-14', text: 'Phone away' });
  });

  it('never returns undefined fields (Firestore safe)', () => {
    const s = normalizeLightSettings({ anchors: [], leaks: [], missReasons: [] });
    expect('weeklyFix' in s).toBe(false);
  });
});

describe('normalizeLightDay', () => {
  it('returns undefined when empty', () => {
    expect(normalizeLightDay({ anchors: {}, leaks: {} })).toBeUndefined();
    expect(normalizeLightDay(null)).toBeUndefined();
  });

  it('keeps valid answers only', () => {
    expect(
      normalizeLightDay({
        anchors: { a: { outcome: 'missed', reason: 'YouTube' }, b: { outcome: 'nope' } },
        leaks: { yt: { morning: 'lt15', night: 'bad', afternoon: 2 } },
      })
    ).toEqual({
      anchors: { a: { outcome: 'missed', reason: 'YouTube' } },
      leaks: { yt: { morning: 'lt15', afternoon: 2 } },
    });
  });
});

describe('helpers', () => {
  it('maps hours to check-ins', () => {
    expect(checkInForHour(6)).toBe('morning');
    expect(checkInForHour(13)).toBe('afternoon');
    expect(checkInForHour(21)).toBe('night');
  });

  it('converts answers to numbers', () => {
    expect(leakAnswerValue('time', '1h')).toBe(75);
    expect(leakAnswerValue('time', 'none')).toBe(0);
    expect(leakAnswerValue('yesno', true)).toBe(1);
    expect(leakAnswerValue('count', 3)).toBe(3);
  });

  it('limits active leaks to three', () => {
    const leak = { id: 'x', name: 'x', measure: 'time' as const, askAt: [], active: true };
    expect(canActivateLeak([leak, leak])).toBe(true);
    expect(canActivateLeak([leak, leak, leak])).toBe(false);
  });

  it('finds the Monday of a week', () => {
    expect(weekStartOf('2026-12-13')).toBe('2026-12-07'); // Sunday
    expect(weekStartOf('2026-12-14')).toBe('2026-12-14'); // Monday
  });
});

describe('summarizeLightWeek', () => {
  const light: LightSettings = structuredClone(DEFAULT_LIGHT_SETTINGS);
  const logs: Record<string, DailyLog> = {
    '2026-12-07': day({
      anchors: {
        anchor_study: { outcome: 'missed', reason: 'YouTube' },
        anchor_deep: { outcome: 'shrunk' },
      },
      leaks: { leak_youtube: { morning: 'lt15', night: '1h' } },
    }),
    '2026-12-08': day({
      anchors: { anchor_study: { outcome: 'moved', reason: 'YouTube' } },
      leaks: { leak_youtube: { night: '15to60' } },
    }),
    '2026-12-15': day({
      anchors: { anchor_study: { outcome: 'done' } },
      leaks: { leak_youtube: { night: '1h' } },
    }),
  };

  it('adds up leaks by check-in and finds the hotspot', () => {
    const s = summarizeLightWeek(logs, light, '2026-12-07');
    expect(s.leaks[0].bySlot).toEqual({ morning: 10, afternoon: 0, night: 110 });
    expect(s.leaks[0].total).toBe(120);
    expect(s.leaks[0].daysAnswered).toBe(2);
    expect(s.hotspot?.slot).toBe('night');
  });

  it('counts anchor outcomes and reasons', () => {
    const s = summarizeLightWeek(logs, light, '2026-12-07');
    expect(s.anchors.byOutcome).toEqual({ done: 0, shrunk: 1, moved: 1, missed: 1 });
    expect(s.anchors.reasons).toEqual([
      { reason: 'YouTube', count: 2, anchors: ['Study', 'Study'] },
    ]);
  });

  it('stops at upToDate', () => {
    const s = summarizeLightWeek(logs, light, '2026-12-07', '2026-12-07');
    expect(s.leaks[0].total).toBe(85);
  });
});
