import type { DailyLog } from '../types/log';
import { shiftDate } from './date';

export interface ActivityPick {
  /** What the chip shows. */
  label: string;
  /** A category from settings, or a free-text task you have typed before. */
  kind: 'category' | 'task';
  /** Categories a task pick applies (empty for category picks). */
  categories: string[];
}

/**
 * One ordered list of things you can tap for an hour. Categories and your
 * own frequent tasks are merged (no duplicates), ranked by how often you did
 * them at this hour, then overall, over the last `days` days. Categories you
 * never used follow in settings order.
 */
export function getActivityPicks(
  dailyLogs: Record<string, DailyLog>,
  date: string,
  hourSlot: string,
  availableCategories: string[],
  days = 21
): ActivityPick[] {
  const catByKey = new Map(availableCategories.map((c) => [c.toLowerCase(), c]));
  const scores = new Map<string, number>();
  const tasks = new Map<string, { label: string; categories: string[]; lastSeen: string }>();
  const bump = (key: string, atHour: boolean) =>
    scores.set(key, (scores.get(key) ?? 0) + (atHour ? 4 : 1));

  for (let i = 0; i < days; i++) {
    const d = shiftDate(date, -i);
    const log = dailyLogs[d];
    if (!log) continue;
    for (const entry of log.entries) {
      const atHour = entry.hourSlot === hourSlot;
      for (const c of entry.categories) {
        if (catByKey.has(c.toLowerCase())) bump(`c:${c.toLowerCase()}`, atHour);
      }
      const task = entry.task.trim();
      const key = task.toLowerCase();
      // A task named like a category, or like its own categories, is not new.
      if (
        !task ||
        catByKey.has(key) ||
        entry.categories.join(', ').toLowerCase() === key
      ) {
        continue;
      }
      bump(`t:${key}`, atHour);
      const seen = tasks.get(key);
      if (!seen || d > seen.lastSeen) {
        tasks.set(key, { label: task, categories: [...entry.categories], lastSeen: d });
      }
    }
  }

  const picks: (ActivityPick & { score: number; order: number })[] = [];
  availableCategories.forEach((c, order) =>
    picks.push({
      label: c,
      kind: 'category',
      categories: [],
      score: scores.get(`c:${c.toLowerCase()}`) ?? 0,
      order,
    })
  );
  for (const [key, t] of tasks) {
    picks.push({
      label: t.label,
      kind: 'task',
      categories: t.categories,
      score: scores.get(`t:${key}`) ?? 0,
      order: availableCategories.length,
    });
  }
  return picks
    .sort((a, b) => b.score - a.score || a.order - b.order || a.label.localeCompare(b.label))
    .map(({ label, kind, categories }) => ({ label, kind, categories }));
}
