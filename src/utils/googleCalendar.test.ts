import { describe, expect, it } from 'vitest';
import {
  mapCalendarEventsToSlotPlans,
  parseHourSlotRange,
  type GoogleCalendarEvent,
} from './googleCalendar';
import { generateHourSlots } from './date';

function localMs(date: string, hour: number, minute = 0): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, hour, minute, 0, 0).getTime();
}

describe('googleCalendar utilities', () => {
  const date = '2026-12-12';

  it('parses 12-hour slot ranges including noon and midnight', () => {
    const morning = parseHourSlotRange('4:00 AM - 5:00 AM', date);
    expect(morning).toEqual({
      startMs: localMs(date, 4, 0),
      endMs: localMs(date, 5, 0),
    });

    const noon = parseHourSlotRange('12:00 PM - 1:00 PM', date);
    expect(noon).toEqual({
      startMs: localMs(date, 12, 0),
      endMs: localMs(date, 13, 0),
    });
  });

  it('maps overlapping, multi-hour, and zero-duration events to hour slots', () => {
    const slots = generateHourSlots(4, 12);
    const events: GoogleCalendarEvent[] = [
      {
        id: '1',
        summary: 'Study',
        startMs: localMs(date, 4, 30),
        endMs: localMs(date, 5, 30),
      },
      {
        id: '2',
        summary: 'Break',
        startMs: localMs(date, 5, 30),
        endMs: localMs(date, 5, 30),
      },
      {
        id: '3',
        summary: 'Exercise',
        startMs: localMs(date, 5, 45),
        endMs: localMs(date, 6, 30),
      },
      {
        id: '4',
        summary: 'Work Zone',
        startMs: localMs(date, 9, 30),
        endMs: localMs(date, 12, 0),
      },
    ];

    const plans = mapCalendarEventsToSlotPlans(events, slots, date);

    expect(plans['4:00 AM - 5:00 AM']).toBe('Study (4:30am–5:30am)');
    expect(plans['5:00 AM - 6:00 AM']).toBe(
      'Study (4:30am–5:30am) · Break (5:30am) · Exercise (5:45am–6:30am)'
    );
    expect(plans['6:00 AM - 7:00 AM']).toBe('Exercise (5:45am–6:30am)');
    expect(plans['7:00 AM - 8:00 AM']).toBe('');
    expect(plans['9:00 AM - 10:00 AM']).toBe('Work Zone (9:30am–12pm)');
    expect(plans['10:00 AM - 11:00 AM']).toBe('Work Zone (9:30am–12pm)');
    expect(plans['11:00 AM - 12:00 PM']).toBe('Work Zone (9:30am–12pm)');
  });
});
