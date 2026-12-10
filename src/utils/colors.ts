import type { FocusLevel, HabitAlignment } from '../types/log';

export interface ChipStyle {
  bg: string;
  text: string;
  border: string;
  bar: string;
}

const CATEGORY_STYLES: Record<string, ChipStyle> = {
  'Deep Work': {
    bg: 'bg-blue-50 dark:bg-blue-950/60',
    text: 'text-blue-700 dark:text-blue-300',
    border: 'border-blue-200 dark:border-blue-800',
    bar: 'bg-blue-600 dark:bg-blue-500',
  },
  'Meetings / Admin': {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-300 dark:border-slate-700',
    bar: 'bg-slate-500 dark:bg-slate-400',
  },
  'Learning / Reading': {
    bg: 'bg-indigo-50 dark:bg-indigo-950/60',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-200 dark:border-indigo-800',
    bar: 'bg-indigo-500 dark:bg-indigo-400',
  },
  'Health / Exercise': {
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500 dark:bg-emerald-400',
  },
  'Meals / Breaks': {
    bg: 'bg-amber-50 dark:bg-amber-950/60',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-800',
    bar: 'bg-amber-500 dark:bg-amber-400',
  },
  'Errands / Chores': {
    bg: 'bg-orange-50 dark:bg-orange-950/60',
    text: 'text-orange-700 dark:text-orange-300',
    border: 'border-orange-200 dark:border-orange-800',
    bar: 'bg-orange-500 dark:bg-orange-400',
  },
  'Leisure / Distraction': {
    bg: 'bg-rose-50 dark:bg-rose-950/60',
    text: 'text-rose-700 dark:text-rose-300',
    border: 'border-rose-200 dark:border-rose-800',
    bar: 'bg-rose-500 dark:bg-rose-400',
  },
  'Sleep / Rest': {
    bg: 'bg-violet-50 dark:bg-violet-950/60',
    text: 'text-violet-700 dark:text-violet-300',
    border: 'border-violet-200 dark:border-violet-800',
    bar: 'bg-violet-500 dark:bg-violet-400',
  },
};

const CUSTOM_PALETTE: ChipStyle[] = [
  {
    bg: 'bg-cyan-50 dark:bg-cyan-950/60',
    text: 'text-cyan-700 dark:text-cyan-300',
    border: 'border-cyan-200 dark:border-cyan-800',
    bar: 'bg-cyan-500 dark:bg-cyan-400',
  },
  {
    bg: 'bg-teal-50 dark:bg-teal-950/60',
    text: 'text-teal-700 dark:text-teal-300',
    border: 'border-teal-200 dark:border-teal-800',
    bar: 'bg-teal-500 dark:bg-teal-400',
  },
  {
    bg: 'bg-sky-50 dark:bg-sky-950/60',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-200 dark:border-sky-800',
    bar: 'bg-sky-500 dark:bg-sky-400',
  },
  {
    bg: 'bg-purple-50 dark:bg-purple-950/60',
    text: 'text-purple-700 dark:text-purple-300',
    border: 'border-purple-200 dark:border-purple-800',
    bar: 'bg-purple-500 dark:bg-purple-400',
  },
  {
    bg: 'bg-pink-50 dark:bg-pink-950/60',
    text: 'text-pink-700 dark:text-pink-300',
    border: 'border-pink-200 dark:border-pink-800',
    bar: 'bg-pink-500 dark:bg-pink-400',
  },
];

export function getCategoryStyle(category: string): ChipStyle {
  if (CATEGORY_STYLES[category]) {
    return CATEGORY_STYLES[category];
  }
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = (hash * 31 + category.charCodeAt(i)) | 0;
  }
  return CUSTOM_PALETTE[Math.abs(hash) % CUSTOM_PALETTE.length];
}

export const FOCUS_STYLES: Record<FocusLevel, ChipStyle> = {
  'High Focus': {
    bg: 'bg-blue-100 dark:bg-blue-950/80',
    text: 'text-blue-800 dark:text-blue-200',
    border: 'border-blue-300 dark:border-blue-700',
    bar: 'bg-blue-600 dark:bg-blue-500',
  },
  Moderate: {
    bg: 'bg-sky-50 dark:bg-sky-950/60',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-200 dark:border-sky-800',
    bar: 'bg-sky-500 dark:bg-sky-400',
  },
  'Low / Distracted': {
    bg: 'bg-amber-50 dark:bg-amber-950/60',
    text: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-300 dark:border-amber-800',
    bar: 'bg-amber-500 dark:bg-amber-400',
  },
  'Rest / Off': {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-600 dark:text-slate-300',
    border: 'border-slate-300 dark:border-slate-700',
    bar: 'bg-slate-400 dark:bg-slate-500',
  },
};

export const ALIGNMENT_STYLES: Record<HabitAlignment, ChipStyle> = {
  Aligned: {
    bg: 'bg-emerald-100 dark:bg-emerald-950/70',
    text: 'text-emerald-800 dark:text-emerald-300',
    border: 'border-emerald-300 dark:border-emerald-800',
    bar: 'bg-emerald-500 dark:bg-emerald-400',
  },
  Neutral: {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-300 dark:border-slate-700',
    bar: 'bg-slate-400 dark:bg-slate-500',
  },
  'Flaw / Leak': {
    bg: 'bg-rose-100 dark:bg-rose-950/70',
    text: 'text-rose-800 dark:text-rose-300',
    border: 'border-rose-300 dark:border-rose-800',
    bar: 'bg-rose-500 dark:bg-rose-400',
  },
};
