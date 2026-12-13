import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Copy,
  MessageSquare,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  ALIGNMENT_OPTIONS,
  FOCUS_LEVELS,
  type FocusLevel,
  type HabitAlignment,
  type HourlyEntry,
} from '../types/log';
import {
  ALIGNMENT_STYLES,
  FOCUS_STYLES,
  getCategoryStyle,
} from '../utils/colors';
import { formatHourSlot } from '../utils/date';
import { isEntryLogged } from '../utils/metrics';
import type { QuickActivity } from '../utils/quickPicks';
import { CategoryPicker } from './CategoryPicker';

interface DailyGridProps {
  entries: HourlyEntry[];
  availableCategories: string[];
  categoryColors?: Record<string, string>;
  isToday: boolean;
  /** Activities you log most often, offered as one-tap picks. */
  quickActivities?: QuickActivity[];
  onUpdateEntry: (hourSlot: string, patch: Partial<HourlyEntry>) => void;
  onBulkUpdateEntries: (hourSlots: string[], patch: Partial<HourlyEntry>) => void;
  onAddCategory: (name: string) => void;
  onManageCategories: () => void;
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

/** "6:00 AM - 7:00 AM" -> "6–7 AM"; keeps both periods when they differ. */
function compactSlot(slot: string): string {
  const m = slot.match(/^(\d{1,2}):00\s*(AM|PM)\s*-\s*(\d{1,2}):00\s*(AM|PM)$/i);
  if (!m) return slot;
  return m[2] === m[4] ? `${m[1]}–${m[3]} ${m[4]}` : `${m[1]} ${m[2]}–${m[3]} ${m[4]}`;
}

function isComplete(entry: HourlyEntry): boolean {
  return (
    (entry.task.trim() !== '' || entry.categories.length > 0) &&
    entry.focus !== '' &&
    entry.alignment !== ''
  );
}

const sectionLabel =
  'text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400';
const tapBase =
  'inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95';
const tapIdle =
  'border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-500';
const tapOn =
  'border-blue-500 bg-blue-600 text-white dark:border-blue-400 dark:bg-blue-500';

export const DailyGrid: React.FC<DailyGridProps> = ({
  entries,
  availableCategories,
  categoryColors,
  isToday,
  quickActivities = [],
  onUpdateEntry,
  onBulkUpdateEntries,
  onAddCategory,
  onManageCategories,
}) => {
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [nowHourSlot, setNowHourSlot] = useState<string>(() =>
    formatHourSlot(new Date().getHours())
  );
  const currentHourSlot = isToday ? nowHourSlot : null;
  const [openSlot, setOpenSlot] = useState<string | null>(() => {
    if (isToday && entries.some((e) => e.hourSlot === nowHourSlot)) {
      return nowHourSlot;
    }
    return entries.find((e) => !isEntryLogged(e))?.hourSlot ?? null;
  });
  const [customDraft, setCustomDraft] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const rowRefs = useRef<Record<string, HTMLLIElement | null>>({});

  useEffect(() => {
    if (!isToday) return;
    const id = window.setInterval(() => {
      setNowHourSlot(formatHourSlot(new Date().getHours()));
    }, 60_000);
    return () => window.clearInterval(id);
  }, [isToday]);

  const openRow = (slot: string | null) => {
    setOpenSlot(slot);
    setShowCustom(false);
    setCustomDraft('');
    setNoteOpen(false);
    if (slot) {
      window.requestAnimationFrame(() =>
        rowRefs.current[slot]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      );
    }
  };

  const goToNext = (idx: number) => {
    const next = entries[idx + 1];
    openRow(next ? next.hourSlot : null);
  };

  /** Apply a patch; when the hour becomes fully logged, move to the next one. */
  const update = (idx: number, patch: Partial<HourlyEntry>) => {
    const entry = entries[idx];
    onUpdateEntry(entry.hourSlot, patch);
    if (!isComplete(entry) && isComplete({ ...entry, ...patch })) {
      goToNext(idx);
    }
  };

  const toggleSlotSelection = (slot: string) => {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const pickActivity = (idx: number, activity: QuickActivity) => {
    const entry = entries[idx];
    const same = entry.task.trim().toLowerCase() === activity.task.toLowerCase();
    update(
      idx,
      same
        ? { task: '', categories: [] }
        : { task: activity.task, categories: [...activity.categories] }
    );
  };

  const toggleCategory = (idx: number, category: string) => {
    const entry = entries[idx];
    const has = entry.categories.includes(category);
    const categories = has
      ? entry.categories.filter((c) => c !== category)
      : [...entry.categories, category];
    update(idx, { categories });
  };

  const saveCustom = (idx: number) => {
    const text = customDraft.trim();
    if (!text) return;
    update(idx, { task: text });
    setCustomDraft('');
    setShowCustom(false);
  };

  const copyFromPrevious = (idx: number) => {
    if (idx <= 0) return;
    const prev = entries[idx - 1];
    update(idx, {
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

  const loggedCount = entries.filter(isEntryLogged).length;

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

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Hour by hour
          </h2>
          <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {loggedCount}/{entries.length} logged · tap an hour
          </span>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {entries.map((entry, idx) => {
            const isOpen = openSlot === entry.hourSlot;
            const isNow = currentHourSlot === entry.hourSlot;
            const logged = isEntryLogged(entry);
            const selected = selectedSlots.includes(entry.hourSlot);
            const label = entry.task.trim() || entry.categories.join(', ');

            return (
              <li
                key={entry.hourSlot}
                ref={(el) => {
                  rowRefs.current[entry.hourSlot] = el;
                }}
                className={`${isOpen ? 'bg-slate-50/80 dark:bg-slate-800/40' : ''} ${
                  isNow ? 'border-l-4 border-l-blue-500' : 'border-l-4 border-l-transparent'
                }`}
              >
                <div className="flex items-center gap-2 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleSlotSelection(entry.hourSlot)}
                    aria-label={`Select ${entry.hourSlot}`}
                    className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-blue-600 dark:border-slate-600"
                  />
                  <button
                    type="button"
                    onClick={() => openRow(isOpen ? null : entry.hourSlot)}
                    aria-expanded={isOpen}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-lg px-1 text-left"
                  >
                    <span
                      className={`w-24 shrink-0 text-xs font-semibold tabular-nums ${
                        isNow
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {compactSlot(entry.hourSlot)}
                      {isNow && (
                        <span className="ml-1 text-[10px] font-bold uppercase">now</span>
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                      {logged ? (
                        <>
                          {label && (
                            <span className="truncate text-sm text-slate-900 dark:text-slate-100">
                              {label}
                            </span>
                          )}
                          {entry.categories.map((c) => {
                            const st = getCategoryStyle(c, categoryColors);
                            return (
                              <span
                                key={c}
                                className={`hidden rounded-full border px-1.5 py-0.5 text-[10px] font-medium sm:inline ${st.bg} ${st.text} ${st.border}`}
                              >
                                {c}
                              </span>
                            );
                          })}
                          {entry.focus && (
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${FOCUS_STYLES[entry.focus].bg} ${FOCUS_STYLES[entry.focus].text} ${FOCUS_STYLES[entry.focus].border}`}
                            >
                              {FOCUS_SHORT[entry.focus]}
                            </span>
                          )}
                          {entry.alignment && (
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${ALIGNMENT_STYLES[entry.alignment].bg} ${ALIGNMENT_STYLES[entry.alignment].text} ${ALIGNMENT_STYLES[entry.alignment].border}`}
                            >
                              {ALIGNMENT_SHORT[entry.alignment]}
                            </span>
                          )}
                          {entry.notes.trim() && (
                            <MessageSquare
                              className="h-3.5 w-3.5 text-slate-400"
                              aria-label="Has note"
                            />
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          Tap to log
                        </span>
                      )}
                    </span>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>
                </div>

                {isOpen && (
                  <div className="space-y-4 px-4 pb-4 pt-1 sm:pl-[8.5rem]">
                    {/* What did you do */}
                    <div className="space-y-2">
                      <p className={sectionLabel}>What did you do?</p>
                      {quickActivities.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {quickActivities.map((a) => {
                            const on =
                              entry.task.trim().toLowerCase() === a.task.toLowerCase();
                            return (
                              <button
                                key={a.task}
                                type="button"
                                aria-pressed={on}
                                onClick={() => pickActivity(idx, a)}
                                className={`${tapBase} ${on ? tapOn : tapIdle}`}
                              >
                                {a.task}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {availableCategories.map((c) => {
                          const on = entry.categories.includes(c);
                          const st = getCategoryStyle(c, categoryColors);
                          return (
                            <button
                              key={c}
                              type="button"
                              aria-pressed={on}
                              onClick={() => toggleCategory(idx, c)}
                              className={`inline-flex min-h-8 items-center rounded-full border px-2.5 py-1 text-[11px] font-medium transition active:scale-95 ${
                                on
                                  ? `${st.bg} ${st.text} ${st.border} ring-2 ring-blue-400/60`
                                  : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {c}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={onManageCategories}
                          className="inline-flex min-h-8 items-center rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-[11px] text-slate-500 dark:border-slate-600 dark:text-slate-400"
                        >
                          Edit categories
                        </button>
                      </div>
                      {showCustom ? (
                        <form
                          className="flex gap-2"
                          onSubmit={(e) => {
                            e.preventDefault();
                            saveCustom(idx);
                          }}
                        >
                          <label className="sr-only" htmlFor={`custom-${idx}`}>
                            Custom activity
                          </label>
                          <input
                            id={`custom-${idx}`}
                            autoFocus
                            value={customDraft}
                            onChange={(e) => setCustomDraft(e.target.value)}
                            placeholder={entry.task || 'Type what you did'}
                            className="min-h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                          />
                          <button type="submit" className={`${tapBase} ${tapOn}`}>
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowCustom(false)}
                            aria-label="Cancel custom activity"
                            className={`${tapBase} ${tapIdle}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomDraft(entry.task);
                            setShowCustom(true);
                          }}
                          className={`${tapBase} ${tapIdle}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {entry.task ? 'Edit text' : 'Something else'}
                        </button>
                      )}
                    </div>

                    {/* Focus + alignment */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <p className={sectionLabel}>Focus / energy</p>
                        <div className="grid grid-cols-4 gap-1.5">
                          {FOCUS_LEVELS.map((level) => {
                            const st = FOCUS_STYLES[level];
                            const on = entry.focus === level;
                            return (
                              <button
                                key={level}
                                type="button"
                                aria-pressed={on}
                                title={level}
                                onClick={() => update(idx, { focus: on ? '' : level })}
                                className={`min-h-10 rounded-lg border text-xs font-semibold transition active:scale-95 ${
                                  on ? `${st.bg} ${st.text} ${st.border} ring-2 ring-blue-400/60` : tapIdle
                                }`}
                              >
                                {FOCUS_SHORT[level]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <p className={sectionLabel}>Was it the plan?</p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {ALIGNMENT_OPTIONS.map((opt) => {
                            const st = ALIGNMENT_STYLES[opt];
                            const on = entry.alignment === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                aria-pressed={on}
                                title={opt}
                                onClick={() => update(idx, { alignment: on ? '' : opt })}
                                className={`min-h-10 rounded-lg border text-xs font-semibold transition active:scale-95 ${
                                  on ? `${st.bg} ${st.text} ${st.border} ring-2 ring-blue-400/60` : tapIdle
                                }`}
                              >
                                {ALIGNMENT_SHORT[opt]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Optional note */}
                    {noteOpen || entry.notes.trim() ? (
                      <div className="space-y-2">
                        <label className={sectionLabel} htmlFor={`note-${idx}`}>
                          Note (optional)
                        </label>
                        <textarea
                          id={`note-${idx}`}
                          value={entry.notes}
                          onChange={(e) =>
                            onUpdateEntry(entry.hourSlot, { notes: e.target.value })
                          }
                          rows={2}
                          placeholder="What got in the way?"
                          className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2">
                      {!noteOpen && !entry.notes.trim() && (
                        <button
                          type="button"
                          onClick={() => setNoteOpen(true)}
                          className={`${tapBase} ${tapIdle}`}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Add note
                        </button>
                      )}
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => copyFromPrevious(idx)}
                          className={`${tapBase} ${tapIdle}`}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Same as previous hour
                        </button>
                      )}
                      {logged && (
                        <button
                          type="button"
                          onClick={() => clearRow(entry.hourSlot)}
                          className={`${tapBase} ${tapIdle}`}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Clear
                        </button>
                      )}
                      {idx < entries.length - 1 && (
                        <button
                          type="button"
                          onClick={() => goToNext(idx)}
                          className={`${tapBase} ml-auto border-slate-900 bg-slate-900 text-white dark:border-blue-500 dark:bg-blue-600`}
                        >
                          Next hour
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
