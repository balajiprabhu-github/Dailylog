import type { DailyLog } from '../types/log';
import { shiftDate } from './date';

export interface QuickActivity {
  task: string;
  categories: string[];
  count: number;
}

/**
 * The activities you log most often, so an hour can be filled with one tap.
 * Looks back `days` days from `date` (inclusive) and returns the top `limit`
 * task names with the categories you last used with them.
 */
export function getQuickActivities(
  dailyLogs: Record<string, DailyLog>,
  date: string,
  days = 21,
  limit = 8
): QuickActivity[] {
  const byKey = new Map<string, QuickActivity & { lastSeen: string }>();
  for (let i = 0; i < days; i++) {
    const d = shiftDate(date, -i);
    const log = dailyLogs[d];
    if (!log) continue;
    for (const entry of log.entries) {
      const task = entry.task.trim();
      if (!task) continue;
      const key = task.toLowerCase();
      const existing = byKey.get(key);
      if (existing) {
        existing.count += 1;
        if (d > existing.lastSeen && entry.categories.length > 0) {
          existing.categories = [...entry.categories];
          existing.lastSeen = d;
        }
      } else {
        byKey.set(key, {
          task,
          categories: [...entry.categories],
          count: 1,
          lastSeen: d,
        });
      }
    }
  }
  return [...byKey.values()]
    .sort((a, b) => b.count - a.count || a.task.localeCompare(b.task))
    .slice(0, limit)
    .map(({ task, categories, count }) => ({ task, categories, count }));
}
