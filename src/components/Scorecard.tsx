import React from 'react';
import { Clock, Flame, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { DailyMetrics } from '../utils/metrics';

interface ScorecardProps {
  metrics: DailyMetrics;
  targetFocusHours: number;
}

export const Scorecard: React.FC<ScorecardProps> = ({
  metrics,
  targetFocusHours,
}) => {
  const focusGoalPct =
    targetFocusHours > 0
      ? Math.min(100, Math.round((metrics.focusHours / targetFocusHours) * 100))
      : 0;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {/* Hours Logged */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Hours Logged
          </span>
          <Clock className="h-4 w-4 text-slate-400 dark:text-slate-500" />
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.loggedHours}
          </span>
          <span className="text-sm font-medium text-slate-400 dark:text-slate-500">
            / {metrics.totalSlots}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-slate-600 transition-all duration-300 dark:bg-slate-400"
            style={{
              width: `${
                metrics.totalSlots > 0
                  ? Math.round((metrics.loggedHours / metrics.totalSlots) * 100)
                  : 0
              }%`,
            }}
          />
        </div>
      </div>

      {/* Focus Hours */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Focus Hours
          </span>
          <Flame className="h-4 w-4 text-blue-500 dark:text-blue-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
            {metrics.focusHours}
          </span>
          <span className="text-sm font-medium text-slate-400 dark:text-slate-500">
            / {targetFocusHours} target
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-blue-50 dark:bg-blue-950">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-500"
            style={{ width: `${focusGoalPct}%` }}
          />
        </div>
      </div>

      {/* Flaw / Leak Hours */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Flaw / Leak Hours
          </span>
          <AlertTriangle
            className={`h-4 w-4 ${
              metrics.flawHours > 0
                ? 'text-rose-500 dark:text-rose-400'
                : 'text-slate-300 dark:text-slate-600'
            }`}
          />
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span
            className={`text-2xl font-bold tabular-nums ${
              metrics.flawHours > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {metrics.flawHours}
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {metrics.flawHours === 1 ? 'hr leaked' : 'hrs leaked'}
          </span>
        </div>
        <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
          {metrics.flawHours === 0
            ? 'Zero energy leaks logged'
            : 'Tag notes below to spot triggers'}
        </p>
      </div>

      {/* Habit Alignment % */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Habit Alignment
          </span>
          <CheckCircle2 className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {metrics.alignmentPct}%
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            ({metrics.alignedHours}/{metrics.loggedHours || 0} aligned)
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-50 dark:bg-emerald-950">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300 dark:bg-emerald-400"
            style={{ width: `${metrics.alignmentPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
