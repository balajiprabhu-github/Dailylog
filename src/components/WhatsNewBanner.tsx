import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  WHATS_NEW_DATE,
  WHATS_NEW_FEATURES,
  WHATS_NEW_VERSION,
} from '../data/whatsNew';

const SEEN_STORAGE_KEY = 'dailylog_whats_new_seen';

function hasSeenLatest(): boolean {
  try {
    return localStorage.getItem(SEEN_STORAGE_KEY) === WHATS_NEW_VERSION;
  } catch {
    return false;
  }
}

export const WhatsNewBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState<boolean>(() => hasSeenLatest());

  if (dismissed || WHATS_NEW_FEATURES.length === 0) {
    return null;
  }

  const handleDismiss = () => {
    try {
      localStorage.setItem(SEEN_STORAGE_KEY, WHATS_NEW_VERSION);
    } catch {
      // Ignore storage errors
    }
    setDismissed(true);
  };

  return (
    <section
      aria-label="What's new"
      className="mb-5 rounded-xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-blue-50/70 to-white p-4 shadow-xs dark:border-indigo-800/70 dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold tracking-tight text-slate-900 dark:text-slate-100">
                What&apos;s New in Daily Pal
              </h2>
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-900/70 dark:text-indigo-300">
                {WHATS_NEW_DATE}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-white/80 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-white hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          aria-label="Dismiss what's new"
        >
          <X className="h-3 w-3" />
          <span>Got it</span>
        </button>
      </div>

      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {WHATS_NEW_FEATURES.map((feat) => (
          <li
            key={feat.title}
            className="rounded-lg border border-indigo-100/80 bg-white/80 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/70"
          >
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {feat.title}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
              {feat.description}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
};
