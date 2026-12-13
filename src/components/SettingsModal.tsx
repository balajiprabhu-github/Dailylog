import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Database,
  RotateCcw,
  Sun,
  Moon,
  Monitor,
  Pencil,
  Check,
} from 'lucide-react';
import type { AppSettings, ThemeMode } from '../types/log';
import { COLOR_PRESETS, getCategoryStyle } from '../utils/colors';
import { formatHour12 } from '../utils/date';

interface SettingsModalProps {
  open: boolean;
  /** Render as a page section instead of a modal dialog. */
  inline?: boolean;
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddCategory: (name: string, colorKey?: string) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onUpdateCategoryColor: (name: string, colorKey: string) => void;
  onRemoveCategory: (name: string) => void;
  onLoadSample: () => void;
  onClearAll: () => void;
}

const COLOR_KEYS = Object.keys(COLOR_PRESETS);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  inline = false,
  settings,
  onClose,
  onUpdateSettings,
  onAddCategory,
  onRenameCategory,
  onUpdateCategoryColor,
  onRemoveCategory,
  onLoadSample,
  onClearAll,
}) => {
  const [newCategory, setNewCategory] = useState('');
  const [newColor, setNewColor] = useState<string>('cyan');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [colorPickerFor, setColorPickerFor] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (
      settings.categories.some(
        (c) => c.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setCategoryError(`Category "${trimmed}" already exists.`);
      return;
    }
    setCategoryError(null);
    onAddCategory(trimmed, newColor);
    setNewCategory('');
  };

  const startEditing = (cat: string) => {
    setEditingCategory(cat);
    setEditingValue(cat);
    setCategoryError(null);
    setColorPickerFor(null);
  };

  const commitRename = (oldName: string) => {
    const trimmed = editingValue.trim();
    if (!trimmed) {
      setCategoryError('Category name cannot be empty.');
      return;
    }
    if (
      trimmed !== oldName &&
      settings.categories.some(
        (c) => c !== oldName && c.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setCategoryError(`Category "${trimmed}" already exists.`);
      return;
    }
    setCategoryError(null);
    onRenameCategory(oldName, trimmed);
    setEditingCategory(null);
  };

  const currentTheme: ThemeMode = settings.theme ?? 'system';
  const themeOptions: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: 'system', label: 'System', icon: Monitor },
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
  ];

  const panel = (
      <div
        className={
          inline
            ? 'w-full rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900'
            : 'max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900'
        }
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Preferences
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customize appearance, waking window, focus benchmark, and tags.
            </p>
          </div>
          {!inline && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
          )}
        </div>

        <div className="mt-5 space-y-5">
          {/* Appearance */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Appearance
            </h3>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = currentTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: opt.id })}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Waking Window */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Waking Hours ({settings.activeEndHour - settings.activeStartHour} hrs/day)
            </h3>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Start Hour
                </label>
                <select
                  value={settings.activeStartHour}
                  onChange={(e) => {
                    const start = Number(e.target.value);
                    onUpdateSettings({
                      activeStartHour: start,
                      activeEndHour: Math.max(start + 1, settings.activeEndHour),
                    });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
                >
                  {Array.from({ length: 23 }, (_, h) => (
                    <option key={h} value={h}>
                      {formatHour12(h)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  End Hour
                </label>
                <select
                  value={settings.activeEndHour}
                  onChange={(e) => {
                    const end = Number(e.target.value);
                    onUpdateSettings({
                      activeEndHour: end,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
                >
                  {Array.from(
                    { length: 24 - settings.activeStartHour },
                    (_, i) => settings.activeStartHour + 1 + i
                  ).map((h) => (
                    <option key={h} value={h}>
                      {h === 24 ? '12:00 AM (Midnight)' : formatHour12(h)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Target Focus Hours */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Target Focus Hours / Day
            </label>
            <input
              type="number"
              min={1}
              max={24}
              value={settings.targetFocusHours}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v) && v >= 1 && v <= 24) {
                  onUpdateSettings({ targetFocusHours: v });
                }
              }}
              className="mt-2 w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
            />
          </div>

          {/* Category CRUD Manager */}
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Categories ({settings.categories.length})
              </h3>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                Click dot for color, pencil to rename
              </span>
            </div>

            {categoryError && (
              <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {categoryError}
              </p>
            )}

            <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {settings.categories.map((cat) => {
                const st = getCategoryStyle(cat, settings.categoryColors);
                const isEditing = editingCategory === cat;
                const isPickingColor = colorPickerFor === cat;

                return (
                  <div
                    key={cat}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setColorPickerFor(isPickingColor ? null : cat)
                          }
                          className={`h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white transition hover:scale-110 dark:ring-slate-900 ${st.bar}`}
                          title="Change category color"
                        />
                        {isEditing ? (
                          <input
                            type="text"
                            autoFocus
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitRename(cat);
                              } else if (e.key === 'Escape') {
                                setEditingCategory(null);
                                setCategoryError(null);
                              }
                            }}
                            className="w-full rounded-md border border-blue-400 bg-white px-2 py-0.5 text-xs font-medium text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-slate-100"
                          />
                        ) : (
                          <span
                            className={`truncate rounded-md border px-2 py-0.5 text-xs font-medium ${st.bg} ${st.text} ${st.border}`}
                          >
                            {cat}
                          </span>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => commitRename(cat)}
                              className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                              title="Save name"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategory(null);
                                setCategoryError(null);
                              }}
                              className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                              title="Cancel"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditing(cat)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                              title={`Rename ${cat}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={settings.categories.length <= 1}
                              onClick={() => onRemoveCategory(cat)}
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-rose-950 dark:hover:text-rose-400"
                              title={
                                settings.categories.length <= 1
                                  ? 'At least one category is required'
                                  : `Delete ${cat}`
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isPickingColor && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2 dark:border-slate-700">
                        {COLOR_KEYS.map((key) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              onUpdateCategoryColor(cat, key);
                              setColorPickerFor(null);
                            }}
                            className={`h-4 w-4 rounded-full ${COLOR_PRESETS[key].bar} transition hover:scale-110`}
                            title={key}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAdd} className="mt-3 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => {
                    setNewCategory(e.target.value);
                    setCategoryError(null);
                  }}
                  placeholder="New category (e.g. Parenting, Meal Prep)"
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Color:
                </span>
                {COLOR_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setNewColor(key)}
                    className={`h-3.5 w-3.5 rounded-full ${COLOR_PRESETS[key].bar} ${
                      newColor === key
                        ? 'ring-2 ring-slate-900 ring-offset-1 dark:ring-white dark:ring-offset-slate-900'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                    title={key}
                  />
                ))}
              </div>
            </form>
          </div>

          {/* Data Management */}
          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Local Data
            </h3>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onLoadSample();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Database className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Load Sample Data
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All Logs
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Confirm Wipe
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
  );

  if (inline) return panel;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      {panel}
    </div>
  );
};
