import React, { useEffect, useRef, useState } from 'react';
import { Plus, X, ChevronDown, Check, Settings2 } from 'lucide-react';
import { getCategoryStyle } from '../utils/colors';

interface CategoryPickerProps {
  selected: string[];
  availableCategories: string[];
  categoryColors?: Record<string, string>;
  placeholder?: string;
  onChange: (next: string[]) => void;
  onAddCategory: (name: string) => void;
  onManageCategories?: () => void;
}

export const CategoryPicker: React.FC<CategoryPickerProps> = ({
  selected,
  availableCategories,
  categoryColors,
  placeholder = 'Select category…',
  onChange,
  onAddCategory,
  onManageCategories,
}) => {
  const [open, setOpen] = useState(false);
  const [newTag, setNewTag] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const toggleCategory = (cat: string) => {
    if (selected.includes(cat)) {
      onChange(selected.filter((c) => c !== cat));
    } else {
      onChange([...selected, cat]);
    }
  };

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTag.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    if (!selected.includes(trimmed)) {
      onChange([...selected, trimmed]);
    }
    setNewTag('');
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[32px] w-full flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-left text-xs transition hover:border-slate-300 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-slate-600 dark:focus:ring-blue-900"
      >
        {selected.length === 0 ? (
          <span className="flex w-full items-center justify-between text-slate-400 dark:text-slate-500">
            <span>{placeholder}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
          </span>
        ) : (
          <div className="flex w-full items-center justify-between gap-1">
            <div className="flex flex-wrap items-center gap-1">
              {selected.map((cat) => {
                const style = getCategoryStyle(cat, categoryColors);
                return (
                  <span
                    key={cat}
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${style.bg} ${style.text} ${style.border}`}
                  >
                    {cat}
                    <span
                      role="button"
                      tabIndex={-1}
                      aria-label={`Remove ${cat}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCategory(cat);
                      }}
                      className="rounded hover:bg-black/10 dark:hover:bg-white/10"
                    >
                      <X className="h-2.5 w-2.5" />
                    </span>
                  </span>
                );
              })}
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
          </div>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-1 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="max-h-52 space-y-1 overflow-y-auto pr-0.5">
            {availableCategories.map((cat) => {
              const isSelected = selected.includes(cat);
              const style = getCategoryStyle(cat, categoryColors);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition ${
                    isSelected
                      ? `${style.bg} ${style.text} font-medium`
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${style.bar}`}
                    />
                    <span className="truncate">{cat}</span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleAddNew}
            className="mt-2 flex items-center gap-1 border-t border-slate-100 pt-2 dark:border-slate-800"
          >
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Custom tag (e.g. Parenting)"
              className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center rounded-md bg-slate-800 p-1.5 text-white hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500"
              title="Add custom category"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>

          {onManageCategories && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onManageCategories();
              }}
              className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-md py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Settings2 className="h-3 w-3" />
              Manage / Rename Categories
            </button>
          )}
        </div>
      )}
    </div>
  );
};
