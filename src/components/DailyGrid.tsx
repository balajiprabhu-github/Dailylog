import React, { useEffect, useState } from 'react';
import {
  ALIGNMENT_OPTIONS,
  FOCUS_LEVELS,
  type FocusLevel,
  type HabitAlignment,
  type HourlyEntry,
} from '../types/log';
import { ALIGNMENT_STYLES, FOCUS_STYLES } from '../utils/colors';
import { formatHourSlot } from '../utils/date';
import { CategoryPicker } from './CategoryPicker';

interface DailyGridProps {
  entries: HourlyEntry[];
  availableCategories: string[];
  isToday: boolean;
  onUpdateEntry: (hourSlot: string, patch: Partial<HourlyEntry>) => void;
  onAddCategory: (name: string) => void;
}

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
  isToday,
  onUpdateEntry,
  onAddCategory,
}) => {
  const [nowHourSlot, setNowHourSlot] = useState<string>(() =>
    formatHourSlot(new Date().getHours())
  );

  useEffect(() => {
    if (!isToday) return;
    const id = window.setInterval(() => {
      setNowHourSlot(formatHourSlot(new Date().getHours()));
    }, 60_000);
    return () => window.clearInterval(id);
  }, [isToday]);

  const currentHourSlot = isToday ? nowHourSlot : null;

  const handleRowKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number,
    col: 'task' | 'notes'
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = document.querySelector<HTMLInputElement>(
        `input[data-row="${rowIndex + 1}"][data-col="${col}"]`
      );
      next?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = document.querySelector<HTMLInputElement>(
        `input[data-row="${rowIndex - 1}"][data-col="${col}"]`
      );
      prev?.focus();
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {/* Desktop Table View */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <th className="w-40 px-3 py-2.5">Hour</th>
              <th className="min-w-[180px] px-3 py-2.5">Task / Activity</th>
              <th className="w-52 px-3 py-2.5">Category</th>
              <th className="w-48 px-3 py-2.5">Focus / Energy</th>
              <th className="w-44 px-3 py-2.5">Habit Alignment</th>
              <th className="min-w-[170px] px-3 py-2.5">
                Retrospection / Flaw Notes
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((entry, idx) => {
              const isCurrent = entry.hourSlot === currentHourSlot;
              const isFlaw = entry.alignment === 'Flaw / Leak';
              return (
                <tr
                  key={entry.hourSlot}
                  className={`transition-colors ${
                    isCurrent
                      ? 'bg-blue-50/50 dark:bg-blue-950/35'
                      : isFlaw
                        ? 'bg-rose-50/30 hover:bg-rose-50/50 dark:bg-rose-950/25 dark:hover:bg-rose-950/40'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                  }`}
                >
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
                      onChange={(categories) =>
                        onUpdateEntry(entry.hourSlot, { categories })
                      }
                      onAddCategory={onAddCategory}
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
                    <input
                      type="text"
                      data-row={idx}
                      data-col="notes"
                      value={entry.notes}
                      onChange={(e) =>
                        onUpdateEntry(entry.hourSlot, { notes: e.target.value })
                      }
                      onKeyDown={(e) => handleRowKeyDown(e, idx, 'notes')}
                      placeholder="Root cause / leak note…"
                      className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs text-slate-700 placeholder:text-slate-300 hover:border-slate-200 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 dark:text-slate-200 dark:placeholder:text-slate-600 dark:hover:border-slate-700 dark:focus:bg-slate-800 dark:focus:ring-blue-900"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Card View */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
        {entries.map((entry) => {
          const isCurrent = entry.hourSlot === currentHourSlot;
          const isFlaw = entry.alignment === 'Flaw / Leak';
          return (
            <div
              key={entry.hourSlot}
              className={`space-y-2.5 p-3.5 ${
                isCurrent
                  ? 'bg-blue-50/50 dark:bg-blue-950/35'
                  : isFlaw
                    ? 'bg-rose-50/30 dark:bg-rose-950/25'
                    : 'bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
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
                  onChange={(categories) =>
                    onUpdateEntry(entry.hourSlot, { categories })
                  }
                  onAddCategory={onAddCategory}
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

              <input
                type="text"
                value={entry.notes}
                onChange={(e) =>
                  onUpdateEntry(entry.hourSlot, { notes: e.target.value })
                }
                placeholder="Retrospection / Flaw notes…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
