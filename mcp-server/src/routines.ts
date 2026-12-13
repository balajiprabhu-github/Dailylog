import type { HouseholdView } from './types.js';
import { shiftDate } from './time.js';

export function buildRoutines(h: HouseholdView, date: string, lookbackDays: number) {
  const active = h.routines.filter((r) => r.isActive);
  const day = h.ownerLogs[date] ?? {};
  const items = active.map((r) => ({
    routine: `${r.icon ? r.icon + ' ' : ''}${r.title}`.trim(),
    timeOfDay: r.timeOfDay,
    category: r.category,
    status: day[r.id] ?? 'not checked',
  }));

  const history: { date: string; done: number; missed: number; notChecked: number }[] = [];
  for (let i = lookbackDays - 1; i >= 0; i--) {
    const d = shiftDate(date, -i);
    const logs = h.ownerLogs[d] ?? {};
    let done = 0;
    let missed = 0;
    let notChecked = 0;
    for (const r of active) {
      const s = logs[r.id];
      if (s === 'done') done += 1;
      else if (s === 'missed') missed += 1;
      else if (s !== 'na') notChecked += 1;
    }
    history.push({ date: d, done, missed, notChecked });
  }

  return {
    household: h.name,
    date,
    done: items.filter((i) => i.status === 'done').length,
    activeRoutines: active.length,
    routines: items,
    lastDays: history,
  };
}
