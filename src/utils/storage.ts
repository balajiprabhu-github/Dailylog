import {
  ALIGNMENT_OPTIONS,
  type AppSettings,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  type DailyLog,
  FOCUS_LEVELS,
  type FocusLevel,
  type HabitAlignment,
  type HourlyEntry,
  type RhythmLogData,
} from '../types/log';
import { generateHourSlots } from './date';
import { normalizeLightDay, normalizeLightSettings } from './lightMode';
import { flattenHourlyHistory, flattenRetrospectionHistory } from './metrics';

export const STORAGE_KEY = 'rhythmlog_data_v1';

export function createEmptyEntry(hourSlot: string): HourlyEntry {
  return {
    hourSlot,
    task: '',
    categories: [],
    focus: '',
    alignment: '',
    notes: '',
  };
}

export function createEmptyDailyLog(
  startHour: number = DEFAULT_SETTINGS.activeStartHour,
  endHour: number = DEFAULT_SETTINGS.activeEndHour
): DailyLog {
  const slots = generateHourSlots(startHour, endHour);
  return {
    entries: slots.map(createEmptyEntry),
    retrospection: {
      topWin: '',
      flawBottleneck: '',
      tomorrowsAdjustment: '',
    },
  };
}

/**
 * Ensures a DailyLog has entries matching the configured active window,
 * preserving any already-logged entries for matching hourSlot labels.
 */
export function syncLogSlots(
  log: DailyLog | undefined,
  startHour: number,
  endHour: number
): DailyLog {
  const slots = generateHourSlots(startHour, endHour);
  if (!log) {
    return createEmptyDailyLog(startHour, endHour);
  }
  const bySlot = new Map<string, HourlyEntry>();
  for (const e of log.entries) {
    bySlot.set(e.hourSlot, e);
  }
  return {
    entries: slots.map((slot) => bySlot.get(slot) ?? createEmptyEntry(slot)),
    retrospection: {
      topWin: log.retrospection?.topWin ?? '',
      flawBottleneck: log.retrospection?.flawBottleneck ?? '',
      tomorrowsAdjustment: log.retrospection?.tomorrowsAdjustment ?? '',
    },
    ...(log.light ? { light: log.light } : {}),
  };
}

export function loadData(storageKey: string = STORAGE_KEY): RhythmLogData {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return {
        settings: {
          ...DEFAULT_SETTINGS,
          categories: [...DEFAULT_CATEGORIES],
          light: normalizeLightSettings(undefined),
        },
        dailyLogs: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<RhythmLogData>;
    return normalizeData(parsed);
  } catch {
    return {
      settings: { ...DEFAULT_SETTINGS, categories: [...DEFAULT_CATEGORIES] },
      dailyLogs: {},
    };
  }
}

export function saveData(
  data: RhythmLogData,
  storageKey: string = STORAGE_KEY
): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function normalizeData(parsed: Partial<RhythmLogData>): RhythmLogData {
  const settings: AppSettings = {
    targetFocusHours:
      typeof parsed.settings?.targetFocusHours === 'number' &&
      parsed.settings.targetFocusHours >= 1 &&
      parsed.settings.targetFocusHours <= 24
        ? parsed.settings.targetFocusHours
        : DEFAULT_SETTINGS.targetFocusHours,
    activeStartHour:
      typeof parsed.settings?.activeStartHour === 'number' &&
      parsed.settings.activeStartHour >= 0 &&
      parsed.settings.activeStartHour <= 22
        ? parsed.settings.activeStartHour
        : DEFAULT_SETTINGS.activeStartHour,
    activeEndHour:
      typeof parsed.settings?.activeEndHour === 'number' &&
      parsed.settings.activeEndHour >= 1 &&
      parsed.settings.activeEndHour <= 24
        ? parsed.settings.activeEndHour
        : DEFAULT_SETTINGS.activeEndHour,
    categories:
      Array.isArray(parsed.settings?.categories) &&
      parsed.settings.categories.length > 0
        ? parsed.settings.categories.filter((c) => typeof c === 'string' && c.trim() !== '')
        : [...DEFAULT_CATEGORIES],
    categoryColors:
      parsed.settings?.categoryColors &&
      typeof parsed.settings.categoryColors === 'object'
        ? Object.fromEntries(
            Object.entries(parsed.settings.categoryColors).filter(
              ([k, v]) => typeof k === 'string' && typeof v === 'string'
            )
          )
        : undefined,
    theme:
      parsed.settings?.theme === 'light' ||
      parsed.settings?.theme === 'dark' ||
      parsed.settings?.theme === 'system'
        ? parsed.settings.theme
        : 'system',
    light: normalizeLightSettings(parsed.settings?.light),
  };

  if (settings.activeEndHour <= settings.activeStartHour) {
    settings.activeStartHour = DEFAULT_SETTINGS.activeStartHour;
    settings.activeEndHour = DEFAULT_SETTINGS.activeEndHour;
  }

  const dailyLogs: Record<string, DailyLog> = {};
  if (parsed.dailyLogs && typeof parsed.dailyLogs === 'object') {
    for (const [dateKey, log] of Object.entries(parsed.dailyLogs)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !log) continue;
      dailyLogs[dateKey] = {
        entries: Array.isArray(log.entries)
          ? log.entries.map((e) => ({
              hourSlot: String(e.hourSlot ?? ''),
              ...(typeof e.planned === 'string' && e.planned !== ''
                ? { planned: e.planned }
                : {}),
              task: String(e.task ?? ''),
              categories: Array.isArray(e.categories)
                ? e.categories.map(String)
                : [],
              focus: FOCUS_LEVELS.includes(e.focus as FocusLevel)
                ? (e.focus as FocusLevel)
                : '',
              alignment: ALIGNMENT_OPTIONS.includes(e.alignment as HabitAlignment)
                ? (e.alignment as HabitAlignment)
                : '',
              notes: String(e.notes ?? ''),
            }))
          : [],
        retrospection: {
          topWin: String(log.retrospection?.topWin ?? ''),
          flawBottleneck: String(log.retrospection?.flawBottleneck ?? ''),
          tomorrowsAdjustment: String(
            log.retrospection?.tomorrowsAdjustment ?? ''
          ),
        },
      };
      const light = normalizeLightDay(log.light);
      if (light) dailyLogs[dateKey].light = light;
    }
  }

  return { settings, dailyLogs };
}

export function exportAsJson(data: RhythmLogData): string {
  return JSON.stringify(data, null, 2);
}

export function parseImportedJson(raw: string): RhythmLogData {
  const parsed = JSON.parse(raw) as Partial<RhythmLogData>;
  if (!parsed || typeof parsed !== 'object' || !parsed.dailyLogs) {
    throw new Error('Invalid Daily Pal JSON format: missing "dailyLogs".');
  }
  return normalizeData(parsed);
}

function escapeCsvCell(value: string): string {
  if (value.includes('"') || value.includes(',') || value.includes('\n') || value.includes('\r')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportHourlyCsv(dailyLogs: Record<string, DailyLog>): string {
  const headers = [
    'Month',
    'Date',
    'Hour',
    'Task / Activity',
    'Category',
    'Focus / Energy',
    'Habit Alignment',
    'Retrospection / Flaw Notes',
  ];
  const rows = flattenHourlyHistory(dailyLogs);
  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const r of rows) {
    lines.push(
      [
        r.month,
        r.date,
        r.hourSlot,
        r.task,
        r.categories.join('; '),
        r.focus,
        r.alignment,
        r.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}

export function exportRetroCsv(dailyLogs: Record<string, DailyLog>): string {
  const headers = [
    'Month',
    'Date',
    'Top Win',
    'Flaw / Bottleneck',
    "Tomorrow's Adjustment",
  ];
  const rows = flattenRetrospectionHistory(dailyLogs);
  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const r of rows) {
    lines.push(
      [r.month, r.date, r.topWin, r.flawBottleneck, r.tomorrowsAdjustment]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      if (ch === '\r') i++;
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function mergeImportedHourlyCsv(
  csvText: string,
  existing: RhythmLogData
): RhythmLogData {
  const rows = parseCsvRows(csvText.trim());
  if (rows.length < 2) {
    throw new Error('CSV file has no data rows.');
  }
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const dateIdx = header.indexOf('date');
  const hourIdx = header.indexOf('hour');
  if (dateIdx === -1 || hourIdx === -1) {
    throw new Error('CSV must include "Date" and "Hour" columns.');
  }

  const taskIdx = header.findIndex((h) => h.includes('task'));
  const catIdx = header.findIndex((h) => h.includes('category'));
  const focusIdx = header.findIndex((h) => h.includes('focus'));
  const alignIdx = header.findIndex((h) => h.includes('alignment'));
  const notesIdx = header.findIndex((h) => h.includes('notes') || h.includes('flaw'));

  const nextLogs: Record<string, DailyLog> = { ...existing.dailyLogs };
  const customCategories = new Set(existing.settings.categories);

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    const date = (cols[dateIdx] ?? '').trim();
    const hourSlot = (cols[hourIdx] ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !hourSlot) continue;

    const currentLog = syncLogSlots(
      nextLogs[date],
      existing.settings.activeStartHour,
      existing.settings.activeEndHour
    );

    const catsRaw = catIdx !== -1 ? (cols[catIdx] ?? '').trim() : '';
    const categories = catsRaw
      ? catsRaw
          .split(';')
          .map((c) => c.trim())
          .filter(Boolean)
      : [];
    categories.forEach((c) => customCategories.add(c));

    const focusRaw = focusIdx !== -1 ? (cols[focusIdx] ?? '').trim() : '';
    const focus = FOCUS_LEVELS.includes(focusRaw as FocusLevel)
      ? (focusRaw as FocusLevel)
      : '';

    const alignRaw = alignIdx !== -1 ? (cols[alignIdx] ?? '').trim() : '';
    const alignment = ALIGNMENT_OPTIONS.includes(alignRaw as HabitAlignment)
      ? (alignRaw as HabitAlignment)
      : '';

    const entry: HourlyEntry = {
      hourSlot,
      task: taskIdx !== -1 ? (cols[taskIdx] ?? '').trim() : '',
      categories,
      focus,
      alignment,
      notes: notesIdx !== -1 ? (cols[notesIdx] ?? '').trim() : '',
    };

    const existingIdx = currentLog.entries.findIndex(
      (e) => e.hourSlot === hourSlot
    );
    if (existingIdx >= 0) {
      currentLog.entries[existingIdx] = entry;
    } else {
      currentLog.entries.push(entry);
    }

    nextLogs[date] = currentLog;
  }

  return {
    settings: {
      ...existing.settings,
      categories: Array.from(customCategories),
    },
    dailyLogs: nextLogs,
  };
}

export function renameCategoryInData(
  data: RhythmLogData,
  oldName: string,
  rawNewName: string
): RhythmLogData {
  const trimmed = rawNewName.trim();
  if (!trimmed || trimmed === oldName) return data;

  const duplicate = data.settings.categories.some(
    (c) => c !== oldName && c.toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) return data;

  const nextCategories = data.settings.categories.map((c) =>
    c === oldName ? trimmed : c
  );

  const nextColors = data.settings.categoryColors
    ? { ...data.settings.categoryColors }
    : undefined;
  if (nextColors && nextColors[oldName]) {
    nextColors[trimmed] = nextColors[oldName];
    delete nextColors[oldName];
  }

  const nextLogs: Record<string, DailyLog> = {};
  for (const [date, log] of Object.entries(data.dailyLogs)) {
    nextLogs[date] = {
      ...log,
      entries: log.entries.map((entry) => ({
        ...entry,
        categories: entry.categories.map((c) => (c === oldName ? trimmed : c)),
      })),
    };
  }

  return {
    ...data,
    settings: {
      ...data.settings,
      categories: nextCategories,
      ...(nextColors ? { categoryColors: nextColors } : {}),
    },
    dailyLogs: nextLogs,
  };
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
