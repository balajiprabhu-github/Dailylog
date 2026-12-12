import React, { useEffect, useState } from 'react';
import { Copy, RotateCcw, CheckSquare, X, Check, Pencil } from 'lucide-react';
import {
  ALIGNMENT_OPTIONS,
  FOCUS_LEVELS,
  type FocusLevel,
  type HabitAlignment,
  type HourlyEntry,
} from '../types/log';
import { ALIGNMENT_STYLES, FOCUS_STYLES } from '../utils/colors';
import { formatHourSlot } from '../utils/date';
import { isEntryLogged } from '../utils/metrics';
import { CategoryPicker } from './CategoryPicker';

interface DailyGridProps {
  entries: HourlyEntry[];
  availableCategories: string[];
  categoryColors?: Record<string, string>;
  isToday: boolean;
  onUpdateEntry: (hourSlot: string, patch: Partial<HourlyEntry>) => void;
  onBulkUpdateEntries: (hourSlots: string[], patch: Partial<HourlyEntry>) => void;
  onAddCategory: (name: string) => void;
  onManageCategories: () => void;
}

interface PlannedItem {
  title: string;
  time?: string;
}

function parsePlannedItems(raw: string): PlannedItem[] {
  return raw
    .split(/\s*·\s*|\n+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = part.match(/^(.*?)\s*\(([^()]+)\)$/);
      if (match && match[1].trim()) {
        return { title: match[1].trim(), time: match[2].trim() };
      }
      return { title: part };
    });
}

function stripEmojis(text: string): string {
  return text
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolvePlannedCategory(
  rawTitle: string,
  availableCategories: string[]
): string {
  const cleaned = stripEmojis(rawTitle) || rawTitle.trim();
  const existing = availableCategories.find(
    (c) => c.toLowerCase() === cleaned.toLowerCase()
  );
  return existing ?? cleaned;
}

interface PlannedCellProps {
  value: string;
  availableCategories: string[];
  selectedCategories: string[];
  onChange: (next: string) => void;
  onToggleItem: (item: PlannedItem) => void;
  rowIndex?: number;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
}

const PlannedCell: React.FC<PlannedCellProps> = ({
  value,
  availableCategories,
  selectedCategories,
  onChange,
  onToggleItem,
  rowIndex,
  onKeyDown,
  placeholder = 'Add plan…',
}) => {
  const [editing, setEditing] = useState(false);
  const items = parsePlannedItems(value);

  if (editing) {
    return (
      <textarea
        autoFocus
        rows={Math.max(2, items.length)}
        data-row={rowIndex}
        data-col={rowIndex !== undefined ? 'planned' : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setEditing(false);
            return;
          }
          onKeyDown?.(e);
        }}
        placeholder={placeholder}
        className="w-full resize-y rounded-lg border border-blue-400 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-blue-500 dark:bg-slate-800 dark:text-slate-200 dark:placeholder:text-slate-600 dark:focus:ring-blue-900"
      />
    );
  }

  if (items.length === 0) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="w-full rounded-lg border border-transparent px-2.5 py-1.5 text-left text-xs text-slate-300 transition hover:border-slate-200 hover:bg-slate-50/70 hover:text-slate-400 dark:text-slate-600 dark:hover:border-slate-700 dark:hover:bg-slate-800/50 dark:hover:text-slate-400"
      >
        {placeholder}
      </button>
    );
  }

  return (
    <div className="group/planned relative flex w-full flex-col gap-1">
      {items.map((item, i) => {
        const resolvedCat = resolvePlannedCategory(
          item.title,
          availableCategories
        );
        const isChecked = selectedCategories.some(
          (c) => c.toLowerCase() === resolvedCat.toLowerCase()
        );
        return (
          <button
            key={`${item.title}-${item.time ?? ''}-${i}`}
            type="button"
            onClick={() => onToggleItem(item)}
            title={
              isChecked
                ? `Uncheck "${resolvedCat}" from category`
                : `Followed plan: add "${resolvedCat}" to category`
            }
            className={`flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1 text-left transition ${
              isChecked
                ? 'border-emerald-300/80 bg-emerald-50/80 dark:border-emerald-500/35 dark:bg-emerald-950/35'
                : 'border-indigo-200/60 bg-indigo-50/60 hover:border-indigo-300 dark:border-indigo-500/20 dark:bg-indigo-950/35 dark:hover:border-indigo-400/40'
            }`}
          >
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <span
                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition ${
                  isChecked
                    ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500'
                    : 'border-indigo-300 bg-white/80 dark:border-indigo-500/50 dark:bg-slate-900/60'
                }`}
              >
                {isChecked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </span>
              <span
                className={`min-w-0 flex-1 truncate text-[11px] font-medium leading-snug ${
                  isChecked
                    ? 'text-emerald-900 dark:text-emerald-200'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                {item.title}
              </span>
            </span>
            {item.time && (
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${
                  isChecked
                    ? 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                    : 'bg-white/80 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300'
                }`}
              >
                {item.time}
              </span>
            )}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setEditing(true)}
        title="Edit planned text"
        aria-label="Edit planned text"
        className="absolute -right-1 -top-1 hidden rounded-md border border-slate-200 bg-white p-1 text-slate-400 shadow-2xs hover:text-slate-700 group-hover/planned:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
      >
        <Pencil className="h-2.5 w-2.5" />
      </button>
    </div>
  );
};

const FOCUS_SHORT: Record<FocusLevel, string> = {
  'High Focus': 'High',
  Moderate: 'Mod',
  'Low / Distracted': 'Low',
  'Rest / Off': 'Rest',
};

const ALIGNMENT_SHORT: Record<HabitAlignment, string> = {
  Aligned: 'Aligned',
  Neutral: 'Neutral',
  'Flaw / Leak': 'Leak',
};

export const DailyGrid: React.FC<DailyGridProps> = ({
  entries,
  availableCategories,
  categoryColors,
  isToday,
  onUpdateEntry,
  onBulkUpdateEntries,
  onAddCategory,
  onManageCategories,
}) => {
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [lastClickedIdx, setLastClickedIdx] = useState<number | null>(null);
  const [nowHourSlot, setNowHourSlot] = useState<string>(() =>
    formatHourSlot(new Date().getHours())
  );

  const toggleSlotSelection = (idx: number, shiftKey: boolean) => {
    const slot = entries[idx]?.hourSlot;
    if (!slot) return;

    if (shiftKey && lastClickedIdx !== null) {
      const start = Math.min(lastClickedIdx, idx);
      const end = Math.max(lastClickedIdx, idx);
      const rangeSlots = entries.slice(start, end + 1).map((e) => e.hourSlot);
      setSelectedSlots((prev) => Array.from(new Set([...prev, ...rangeSlots])));
    } else {
      setSelectedSlots((prev) =>
        prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
      );
    }
    setLastClickedIdx(idx);
  };

  const allSelected =
    entries.length > 0 && selectedSlots.length === entries.length;

  const toggleAllSlots = () => {
    if (allSelected) {
      setSelectedSlots([]);
    } else {
      setSelectedSlots(entries.map((e) => e.hourSlot));
    }
  };

  useEffect(() => {
    if (!isToday) return;
    const id = window.setInterval(() => {
      setNowHourSlot(formatHourSlot(new Date().getHours()));
    }, 60_000);
    return () => window.clearInterval(id);
  }, [isToday]);

  const currentHourSlot = isToday ? nowHourSlot : null;

  const handleRowKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
    rowIndex: number,
    col: 'planned' | 'task' | 'notes'
  ) => {
    const isTextarea = e.currentTarget.tagName === 'TEXTAREA';
    if (e.key === 'Enter' && (!isTextarea || !e.shiftKey)) {
      e.preventDefault();
      const next = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        `[data-row="${rowIndex + 1}"][data-col="${col}"]`
      );
      next?.focus();
    } else if (!isTextarea && e.key === 'ArrowDown') {
      e.preventDefault();
      const next = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        `[data-row="${rowIndex + 1}"][data-col="${col}"]`
      );
      next?.focus();
    } else if (!isTextarea && e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        `[data-row="${rowIndex - 1}"][data-col="${col}"]`
      );
      prev?.focus();
    }
  };

  const togglePlannedItem = (entry: HourlyEntry, item: PlannedItem) => {
    const categoryName = resolvePlannedCategory(
      item.title,
      availableCategories
    );
    if (!categoryName) return;

    const alreadySelected = entry.categories.some(
      (c) => c.toLowerCase() === categoryName.toLowerCase()
    );

    if (alreadySelected) {
      onUpdateEntry(entry.hourSlot, {
        categories: entry.categories.filter(
          (c) => c.toLowerCase() !== categoryName.toLowerCase()
        ),
      });
      return;
    }

    const existsInAvailable = availableCategories.some(
      (c) => c.toLowerCase() === categoryName.toLowerCase()
    );
    if (!existsInAvailable) {
      onAddCategory(categoryName);
    }

    const patch: Partial<HourlyEntry> = {
      categories: [...entry.categories, categoryName],
    };
    if (!entry.alignment) {
      patch.alignment = 'Aligned';
    }
    if (!entry.task.trim()) {
      patch.task = categoryName;
    }
    onUpdateEntry(entry.hourSlot, patch);
  };

  const copyFromPrevious = (idx: number) => {
    if (idx <= 0) return;
    const prev = entries[idx - 1];
    const target = entries[idx];
    onUpdateEntry(target.hourSlot, {
      task: prev.task,
      categories: [...prev.categories],
      focus: prev.focus,
      alignment: prev.alignment,
    });
  };

  const clearRow = (hourSlot: string) => {
    onUpdateEntry(hourSlot, {
      task: '',
      categories: [],
      focus: '',
      alignment: '',
      notes: '',
    });
  };

  return (
    <div className="space-y-2.5">
      {/* Bulk Multi-Select Action Bar */}
      {selectedSlots.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-blue-200 bg-blue-50/90 px-3.5 py-2.5 shadow-xs dark:border-blue-800 dark:bg-blue-950/60">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <span className="text-xs font-bold text-blue-900 dark:text-blue-100">
              {selectedSlots.length}{' '}
              {selectedSlots.length === 1 ? 'hour' : 'hours'} selected
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-44">
              <CategoryPicker
                selected={[]}
                availableCategories={availableCategories}
                categoryColors={categoryColors}
                placeholder="Apply category…"
                onChange={(categories) => {
                  if (categories.length > 0) {
                    onBulkUpdateEntries(selectedSlots, { categories });
                  }
                }}
                onAddCategory={onAddCategory}
                onManageCategories={onManageCategories}
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-blue-200 bg-white/80 p-1 dark:border-blue-800 dark:bg-slate-900/70">
              {FOCUS_LEVELS.map((level) => {
                const style = FOCUS_STYLES[level];
                return (
                  <button
                    key={level}
                    type="button"
                    title={`Set ${level} for selected`}
                    onClick={() =>
                      onBulkUpdateEntries(selectedSlots, { focus: level })
                    }
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition hover:opacity-90 ${style.bg} ${style.text} border ${style.border}`}
                  >
                    {FOCUS_SHORT[level]}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-blue-200 bg-white/80 p-1 dark:border-blue-800 dark:bg-slate-900/70">
              {ALIGNMENT_OPTIONS.map((opt) => {
                const style = ALIGNMENT_STYLES[opt];
                return (
                  <button
                    key={opt}
                    type="button"
                    title={`Set ${opt} for selected`}
                    onClick={() =>
                      onBulkUpdateEntries(selectedSlots, { alignment: opt })
                    }
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition hover:opacity-90 ${style.bg} ${style.text} border ${style.border}`}
                  >
                    {ALIGNMENT_SHORT[opt]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                onBulkUpdateEntries(selectedSlots, {
                  task: '',
                  categories: [],
                  focus: '',
                  alignment: '',
                  notes: '',
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950"
            >
              <RotateCcw className="h-3 w-3" />
              Clear
            </button>

            <button
              type="button"
              onClick={() => setSelectedSlots([])}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              title="Deselect all"
            >
              <X className="h-3 w-3" />
              Done
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Desktop Table View */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="w-9 px-3 py-2.5 text-center">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAllSlots}
                    aria-label="Select all hours"
                    title="Select all hours (Shift+Click rows for range)"
                    className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-blue-600 dark:border-slate-600"
                  />
                </th>
                <th className="w-40 px-3 py-2.5">Hour</th>
                <th className="min-w-[235px] px-3 py-2.5">Planned</th>
                <th className="min-w-[180px] px-3 py-2.5">Task / Activity</th>
              <th className="w-52 px-3 py-2.5">Category</th>
              <th className="w-48 px-3 py-2.5">Focus / Energy</th>
              <th className="w-44 px-3 py-2.5">Habit Alignment</th>
              <th className="min-w-[260px] px-3 py-2.5">
                Retrospection / Flaw Notes
              </th>
              <th className="w-16 px-2 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((entry, idx) => {
              const isCurrent = entry.hourSlot === currentHourSlot;
              const isFlaw = entry.alignment === 'Flaw / Leak';
              const isSelected = selectedSlots.includes(entry.hourSlot);
              const hasData = isEntryLogged(entry) || entry.notes.trim() !== '';
              const prevHasData = idx > 0 && isEntryLogged(entries[idx - 1]);
              return (
                <tr
                  key={entry.hourSlot}
                  className={`group transition-colors ${
                    isSelected
                      ? 'bg-blue-50/80 dark:bg-blue-950/50'
                      : isCurrent
                        ? 'bg-blue-50/50 dark:bg-blue-950/35'
                        : isFlaw
                          ? 'bg-rose-50/30 hover:bg-rose-50/50 dark:bg-rose-950/25 dark:hover:bg-rose-950/40'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                  }`}
                >
                  {/* Multi-select Checkbox */}
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) =>
                        toggleSlotSelection(
                          idx,
                          (e.nativeEvent as MouseEvent).shiftKey
                        )
                      }
                      aria-label={`Select ${entry.hourSlot}`}
                      className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-blue-600 dark:border-slate-600"
                    />
                  </td>

                  {/* Hour */}
                  <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-700 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs tabular-nums">
                        {entry.hourSlot}
                      </span>
                      {isCurrent && (
                        <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Now
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Planned (Google Calendar / Manual) */}
                  <td className="px-2 py-1.5 align-top">
                    <PlannedCell
                      value={entry.planned ?? ''}
                      availableCategories={availableCategories}
                      selectedCategories={entry.categories}
                      rowIndex={idx}
                      onChange={(planned) =>
                        onUpdateEntry(entry.hourSlot, { planned })
                      }
                      onToggleItem={(item) => togglePlannedItem(entry, item)}
                      onKeyDown={(e) => handleRowKeyDown(e, idx, 'planned')}
                      placeholder="Planned…"
                    />
                  </td>

                  {/* Task / Activity */}
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      data-row={idx}
                      data-col="task"
                      value={entry.task}
                      onChange={(e) =>
                        onUpdateEntry(entry.hourSlot, { task: e.target.value })
                      }
                      onKeyDown={(e) => handleRowKeyDown(e, idx, 'task')}
                      placeholder="What did you work on?"
                      className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs text-slate-800 placeholder:text-slate-300 hover:border-slate-200 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 dark:text-slate-100 dark:placeholder:text-slate-600 dark:hover:border-slate-700 dark:focus:bg-slate-800 dark:focus:ring-blue-900"
                    />
                  </td>

                  {/* Category */}
                  <td className="px-2 py-1.5">
                    <CategoryPicker
                      selected={entry.categories}
                      availableCategories={availableCategories}
                      categoryColors={categoryColors}
                      onChange={(categories) =>
                        onUpdateEntry(entry.hourSlot, { categories })
                      }
                      onAddCategory={onAddCategory}
                      onManageCategories={onManageCategories}
                    />
                  </td>

                  {/* Focus / Energy */}
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1">
                      {FOCUS_LEVELS.map((level) => {
                        const active = entry.focus === level;
                        const style = FOCUS_STYLES[level];
                        return (
                          <button
                            key={level}
                            type="button"
                            title={level}
                            onClick={() =>
                              onUpdateEntry(entry.hourSlot, {
                                focus: active ? '' : level,
                              })
                            }
                            className={`rounded-md border px-1.5 py-1 text-[11px] font-medium transition ${
                              active
                                ? `${style.bg} ${style.text} ${style.border} shadow-2xs`
                                : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-500 dark:hover:border-slate-600 dark:hover:text-slate-300'
                            }`}
                          >
                            {FOCUS_SHORT[level]}
                          </button>
                        );
                      })}
                    </div>
                  </td>

                  {/* Habit Alignment */}
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1">
                      {ALIGNMENT_OPTIONS.map((opt) => {
                        const active = entry.alignment === opt;
                        const style = ALIGNMENT_STYLES[opt];
                        return (
                          <button
                            key={opt}
                            type="button"
                            title={opt}
                            onClick={() =>
                              onUpdateEntry(entry.hourSlot, {
                                alignment: active ? '' : opt,
                              })
                            }
                            className={`rounded-md border px-1.5 py-1 text-[11px] font-medium transition ${
                              active
                                ? `${style.bg} ${style.text} ${style.border} shadow-2xs`
                                : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-500 dark:hover:border-slate-600 dark:hover:text-slate-300'
                            }`}
                          >
                            {ALIGNMENT_SHORT[opt]}
                          </button>
                        );
                      })}
                    </div>
                  </td>

                  {/* Retrospection / Flaw Notes */}
                  <td className="px-2 py-1.5">
                    <textarea
                      rows={2}
                      data-row={idx}
                      data-col="notes"
                      value={entry.notes}
                      onChange={(e) =>
                        onUpdateEntry(entry.hourSlot, { notes: e.target.value })
                      }
                      onKeyDown={(e) => handleRowKeyDown(e, idx, 'notes')}
                      placeholder="Root cause / leak note…"
                      className="min-h-[52px] w-full resize-y rounded-lg border border-transparent bg-transparent px-2.5 py-1.5 text-xs leading-relaxed text-slate-700 placeholder:text-slate-300 hover:border-slate-200 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 dark:text-slate-200 dark:placeholder:text-slate-600 dark:hover:border-slate-700 dark:focus:bg-slate-800 dark:focus:ring-blue-900"
                    />
                  </td>

                  {/* Quick Row Actions */}
                  <td className="px-2 py-1.5 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                      {prevHasData && (
                        <button
                          type="button"
                          onClick={() => copyFromPrevious(idx)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                          title="Copy from previous hour"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {hasData && (
                        <button
                          type="button"
                          onClick={() => clearRow(entry.hourSlot)}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-400"
                          title="Clear hour"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Card View */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
        {entries.map((entry, idx) => {
          const isCurrent = entry.hourSlot === currentHourSlot;
          const isFlaw = entry.alignment === 'Flaw / Leak';
          const isSelected = selectedSlots.includes(entry.hourSlot);
          return (
            <div
              key={entry.hourSlot}
              className={`space-y-2.5 p-3.5 ${
                isSelected
                  ? 'bg-blue-50/80 dark:bg-blue-950/50'
                  : isCurrent
                    ? 'bg-blue-50/50 dark:bg-blue-950/35'
                    : isFlaw
                      ? 'bg-rose-50/30 dark:bg-rose-950/25'
                      : 'bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) =>
                      toggleSlotSelection(
                        idx,
                        (e.nativeEvent as MouseEvent).shiftKey
                      )
                    }
                    aria-label={`Select ${entry.hourSlot}`}
                    className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-blue-600 dark:border-slate-600"
                  />
                  <span className="text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {entry.hourSlot}
                  </span>
                  {isCurrent && (
                    <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Now
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {ALIGNMENT_OPTIONS.map((opt) => {
                    const active = entry.alignment === opt;
                    const style = ALIGNMENT_STYLES[opt];
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          onUpdateEntry(entry.hourSlot, {
                            alignment: active ? '' : opt,
                          })
                        }
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                          active
                            ? `${style.bg} ${style.text} ${style.border}`
                            : 'border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                      >
                        {ALIGNMENT_SHORT[opt]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <PlannedCell
                value={entry.planned ?? ''}
                availableCategories={availableCategories}
                selectedCategories={entry.categories}
                onChange={(planned) =>
                  onUpdateEntry(entry.hourSlot, { planned })
                }
                onToggleItem={(item) => togglePlannedItem(entry, item)}
                placeholder="Planned (from Google Calendar)…"
              />

              <input
                type="text"
                value={entry.task}
                onChange={(e) =>
                  onUpdateEntry(entry.hourSlot, { task: e.target.value })
                }
                placeholder="Task / Activity…"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />

              <div className="grid grid-cols-1 gap-2">
                <CategoryPicker
                  selected={entry.categories}
                  availableCategories={availableCategories}
                  categoryColors={categoryColors}
                  onChange={(categories) =>
                    onUpdateEntry(entry.hourSlot, { categories })
                  }
                  onAddCategory={onAddCategory}
                  onManageCategories={onManageCategories}
                />
                <div className="flex flex-wrap items-center gap-1">
                  {FOCUS_LEVELS.map((level) => {
                    const active = entry.focus === level;
                    const style = FOCUS_STYLES[level];
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() =>
                          onUpdateEntry(entry.hourSlot, {
                            focus: active ? '' : level,
                          })
                        }
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium ${
                          active
                            ? `${style.bg} ${style.text} ${style.border}`
                            : 'border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              <textarea
                rows={2}
                value={entry.notes}
                onChange={(e) =>
                  onUpdateEntry(entry.hourSlot, { notes: e.target.value })
                }
                placeholder="Retrospection / Flaw notes…"
                className="min-h-[52px] w-full resize-y rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs leading-relaxed text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
              />
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
};
