import React, { useState } from 'react';
import { isRoutineListedFor } from '../../utils/routinesMetrics';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Pause,
  Play,
  Trash2,
  Pencil,
  Check,
  X,
  GripVertical,
} from 'lucide-react';
import {
  getRoutineVisibility,
  ROUTINE_CATEGORIES,
  ROUTINE_TIME_OF_DAY,
  type RoutineCategory,
  type RoutineItem,
  type RoutineVisibility,
  type RoutineTimeOfDay,
} from '../../types/routines';

const VISIBILITY_LABELS: Record<RoutineVisibility, string> = {
  shared: 'Shared: both of you see it and tick it',
  private: 'Private: only you see it',
};

interface RoutineManagerViewProps {
  routines: RoutineItem[];
  currentUid: string;
  onAdd: (input: {
    title: string;
    icon: string;
    timeOfDay: RoutineTimeOfDay;
    category: RoutineCategory;
    visibility: RoutineVisibility;
  }) => Promise<void>;
  onUpdate: (id: string, patch: Partial<RoutineItem>) => Promise<void>;
  onReorder: (id: string, direction: 'up' | 'down') => Promise<void>;
  onMove: (fromId: string, toId: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const RoutineManagerView: React.FC<RoutineManagerViewProps> = ({
  routines,
  currentUid,
  onAdd,
  onUpdate,
  onReorder,
  onMove,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('✅');
  const [timeOfDay, setTimeOfDay] = useState<RoutineTimeOfDay>('Morning');
  const [category, setCategory] = useState<RoutineCategory>('Household');
  const [visibility, setVisibility] = useState<RoutineVisibility>('shared');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editIcon, setEditIcon] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const sorted = [...routines]
    .filter((r) => isRoutineListedFor(r, currentUid))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAdd({ title, icon, timeOfDay, category, visibility });
    setTitle('');
    setIcon('✅');
  };

  const startEdit = (r: RoutineItem) => {
    setEditingId(r.id);
    setEditTitle(r.title);
    setEditIcon(r.icon);
  };

  const saveEdit = async (id: string) => {
    if (!editTitle.trim()) return;
    await onUpdate(id, {
      title: editTitle.trim(),
      icon: editIcon.trim() || '✅',
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Add Routine Form */}
      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-12"
      >
        <input
          type="text"
          value={icon}
          onChange={(e) => setIcon(e.target.value)}
          maxLength={4}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-center text-sm focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:focus:bg-slate-800 sm:col-span-1"
          title="Emoji icon"
        />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New routine (e.g. Evening walk, Reading 20m)"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800 sm:col-span-5"
        />
        <select
          value={timeOfDay}
          onChange={(e) => setTimeOfDay(e.target.value as RoutineTimeOfDay)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:col-span-2"
        >
          {ROUTINE_TIME_OF_DAY.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as RoutineCategory)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:col-span-2"
        >
          {ROUTINE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value as RoutineVisibility)}
          aria-label="Visibility"
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:col-span-12"
        >
          {(['shared', 'private'] as RoutineVisibility[]).map((v) => (
            <option key={v} value={v}>
              {VISIBILITY_LABELS[v]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 sm:col-span-2"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Routine
        </button>
      </form>

      {/* Master Routine List */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {sorted.map((r, idx) => {
            const isEditing = editingId === r.id;
            const isDragging = draggedId === r.id;
            const isDragOver = dragOverId === r.id && draggedId !== r.id;
            return (
              <div
                key={r.id}
                draggable={!isEditing}
                onDragStart={(e) => {
                  setDraggedId(r.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', r.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverId !== r.id) setDragOverId(r.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === r.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const sourceId =
                    draggedId || e.dataTransfer.getData('text/plain');
                  if (sourceId && sourceId !== r.id) {
                    void onMove(sourceId, r.id);
                  }
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition ${
                  !r.isActive ? 'opacity-55' : ''
                } ${isDragging ? 'opacity-40' : ''} ${
                  isDragOver
                    ? 'bg-blue-50/70 ring-2 ring-inset ring-blue-500 dark:bg-blue-950/40'
                    : ''
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {!isEditing && (
                    <span
                      className="cursor-grab text-slate-300 hover:text-slate-500 active:cursor-grabbing dark:text-slate-600 dark:hover:text-slate-400"
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                  )}
                  {isEditing ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editIcon}
                        onChange={(e) => setEditIcon(e.target.value)}
                        maxLength={4}
                        className="w-11 rounded-md border border-blue-400 bg-white px-2 py-1 text-center text-sm dark:bg-slate-800"
                      />
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void saveEdit(r.id);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        className="flex-1 rounded-md border border-blue-400 bg-white px-2.5 py-1 text-xs text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  ) : (
                    <>
                      <span className="text-lg leading-none">{r.icon}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {r.title}
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                          {r.timeOfDay} · {r.category}
                          {!r.isActive ? ' · Paused' : ''}
                        </p>
                        <select
                          value={getRoutineVisibility(r)}
                          onChange={(e) =>
                            void onUpdate(r.id, {
                              visibility: e.target.value as RoutineVisibility,
                            })
                          }
                          aria-label={`Visibility for ${r.title}`}
                          className="mt-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-600 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          <option value="shared">Shared</option>
                          <option value="private">Private</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void saveEdit(r.id)}
                        className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                        title="Save"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Cancel"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => void onReorder(r.id, 'up')}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sorted.length - 1}
                        onClick={() => void onReorder(r.id, 'down')}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(r)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        title="Edit routine"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdate(r.id, { isActive: !r.isActive })
                        }
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        title={r.isActive ? 'Pause routine' : 'Resume routine'}
                      >
                        {r.isActive ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDelete(r.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-400"
                        title="Delete routine"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
