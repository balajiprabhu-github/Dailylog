import React from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Target,
  AlertCircle,
  ArrowUpRight,
  Flame,
  Lightbulb,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  DailyLog,
  DailyRetrospection,
  HourlyEntry,
} from '../types/log';
import { getCategoryStyle } from '../utils/colors';
import { formatDisplayDate, shiftDate } from '../utils/date';
import { computeDailyMetrics } from '../utils/metrics';
import { DailyGrid } from './DailyGrid';
import { HorizontalBarChart } from './HorizontalBarChart';
import { Scorecard } from './Scorecard';
import { DailyRoutineStrip } from './routines/DailyRoutineStrip';
import type { HouseholdData, RoutineCheckStatus } from '../types/routines';

interface DailyLogViewProps {
  activeDate: string;
  todayDate: string;
  log: DailyLog;
  settings: AppSettings;
  focusStreak: number;
  yesterdaysAdjustment?: string;
  onChangeDate: (date: string) => void;
  onUpdateTargetFocus: (hours: number) => void;
  onUpdateEntry: (hourSlot: string, patch: Partial<HourlyEntry>) => void;
  onBulkUpdateEntries: (hourSlots: string[], patch: Partial<HourlyEntry>) => void;
  onUpdateRetrospection: (patch: Partial<DailyRetrospection>) => void;
  onAddCategory: (name: string) => void;
  onManageCategories: () => void;
  isCalendarSyncEnabled?: boolean;
  calendarSyncing?: boolean;
  calendarSyncNotice?: { type: 'success' | 'error'; message: string } | null;
  onSyncCalendar?: () => void;
  onDismissCalendarNotice?: () => void;
  household?: HouseholdData | null;
  currentUid?: string;
  onSetRoutineStatus?: (
    date: string,
    routineId: string,
    status: RoutineCheckStatus
  ) => void;
}

export const DailyLogView: React.FC<DailyLogViewProps> = ({
  activeDate,
  todayDate,
  log,
  settings,
  focusStreak,
  yesterdaysAdjustment,
  onChangeDate,
  onUpdateTargetFocus,
  onUpdateEntry,
  onBulkUpdateEntries,
  onUpdateRetrospection,
  onAddCategory,
  onManageCategories,
  isCalendarSyncEnabled = false,
  calendarSyncing = false,
  calendarSyncNotice = null,
  onSyncCalendar,
  onDismissCalendarNotice,
  household,
  currentUid,
  onSetRoutineStatus,
}) => {
  const isToday = activeDate === todayDate;
  const totalSlots = log.entries.length;
  const metrics = computeDailyMetrics(log, totalSlots);

  const chartItems = metrics.categoryBreakdown.map((stat) => ({
    label: stat.category,
    value: stat.hours,
    suffix: 'h',
    secondaryLabel: `${stat.pctOfDay}%`,
    barClass: getCategoryStyle(stat.category, settings.categoryColors).bar,
  }));

  return (
    <div className="space-y-6">
      {/* Date & Target Focus Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onChangeDate(shiftDate(activeDate, -1))}
              className="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              title="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 px-2">
              <Calendar className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <input
                type="date"
                value={activeDate}
                onChange={(e) => {
                  if (e.target.value) onChangeDate(e.target.value);
                }}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-200 dark:scheme-dark"
              />
            </div>
            <button
              type="button"
              onClick={() => onChangeDate(shiftDate(activeDate, 1))}
              className="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              title="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {formatDisplayDate(activeDate)}
          </span>

          {isToday ? (
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
              Today
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onChangeDate(todayDate)}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-600 dark:hover:text-blue-300"
            >
              Jump to Today
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {focusStreak > 0 && (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              title={`Consecutive days hitting ${settings.targetFocusHours}h focus target`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              {focusStreak}d streak
            </span>
          )}
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <label
              htmlFor="target-focus-input"
              className="text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Target Focus Hours:
            </label>
            <input
              id="target-focus-input"
              type="number"
              min={1}
              max={24}
              value={settings.targetFocusHours}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (!Number.isNaN(val) && val >= 1 && val <= 24) {
                  onUpdateTargetFocus(val);
                }
              }}
              className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-center text-xs font-semibold tabular-nums text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
            />
            <span className="text-xs text-slate-400 dark:text-slate-500">hrs</span>
          </div>
          {isCalendarSyncEnabled && onSyncCalendar && (
            <button
              type="button"
              onClick={onSyncCalendar}
              disabled={calendarSyncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-300"
              title="Sync planned schedule from Google Calendar for this date"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-blue-600 dark:text-blue-400 ${
                  calendarSyncing ? 'animate-spin' : ''
                }`}
              />
              <span>{calendarSyncing ? 'Syncing…' : 'Sync Calendar'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Google Calendar Sync Notice */}
      {calendarSyncNotice && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            calendarSyncNotice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
          }`}
        >
          <span>{calendarSyncNotice.message}</span>
          {onDismissCalendarNotice && (
            <button
              type="button"
              onClick={onDismissCalendarNotice}
              className="rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10"
              aria-label="Dismiss calendar notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Yesterday's Adjustment Reminder */}
      {isToday && yesterdaysAdjustment && (
        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900 dark:border-indigo-800/80 dark:bg-indigo-950/40 dark:text-indigo-200">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <div>
            <span className="font-semibold">
              Today&apos;s Focus Adjustment (from yesterday):
            </span>{' '}
            <span>{yesterdaysAdjustment}</span>
          </div>
        </div>
      )}

      {household && currentUid && onSetRoutineStatus && (
        <DailyRoutineStrip
          household={household}
          currentUid={currentUid}
          date={activeDate}
          onSetStatus={onSetRoutineStatus}
        />
      )}

      {/* Live Summary Scorecard */}
      <Scorecard
        metrics={metrics}
        targetFocusHours={settings.targetFocusHours}
      />

      {/* 17-Hour Active Grid */}
      <DailyGrid
        entries={log.entries}
        availableCategories={settings.categories}
        categoryColors={settings.categoryColors}
        isToday={isToday}
        onUpdateEntry={onUpdateEntry}
        onBulkUpdateEntries={onBulkUpdateEntries}
        onAddCategory={onAddCategory}
        onManageCategories={onManageCategories}
      />

      {/* Bottom Section: Breakdown + Retrospection */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Daily Breakdown & Chart */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Hours by Category
            </h2>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              % of {totalSlots} active hrs
            </span>
          </div>

          <HorizontalBarChart
            items={chartItems}
            maxValue={Math.max(
              ...chartItems.map((i) => i.value),
              settings.targetFocusHours,
              1
            )}
            emptyMessage="Log an hour above to see your category breakdown."
          />

          {metrics.categoryBreakdown.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2 text-right">Hours</th>
                    <th className="px-3 py-2 text-right">% of Day</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {metrics.categoryBreakdown.map((row) => {
                    const style = getCategoryStyle(
                      row.category,
                      settings.categoryColors
                    );
                    return (
                      <tr
                        key={row.category}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-3 py-2 font-medium text-slate-700 dark:text-slate-300">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full ${style.bar}`}
                            />
                            {row.category}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                          {row.hours}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">
                          {row.pctOfDay}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Daily Retrospection Card */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Daily Retrospection
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Capture 3 quick lines at the end of your day to turn leaks into
              tomorrow&apos;s wins.
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" />
                Top Win
              </label>
              <textarea
                rows={2}
                value={log.retrospection.topWin}
                onChange={(e) =>
                  onUpdateRetrospection({ topWin: e.target.value })
                }
                placeholder="What went best today or moved the needle most?"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 dark:focus:ring-emerald-900"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
                <AlertCircle className="h-3.5 w-3.5" />
                Flaw / Bottleneck
              </label>
              <textarea
                rows={2}
                value={log.retrospection.flawBottleneck}
                onChange={(e) =>
                  onUpdateRetrospection({ flawBottleneck: e.target.value })
                }
                placeholder="Where did energy leak or momentum stall?"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 dark:focus:ring-rose-900"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
                <ArrowUpRight className="h-3.5 w-3.5" />
                Tomorrow&apos;s Adjustment
              </label>
              <textarea
                rows={2}
                value={log.retrospection.tomorrowsAdjustment}
                onChange={(e) =>
                  onUpdateRetrospection({
                    tomorrowsAdjustment: e.target.value,
                  })
                }
                placeholder="One concrete routine tweak for tomorrow…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 dark:focus:ring-blue-900"
              />
            </div>
          </div>
          {isCalendarSyncEnabled && onSyncCalendar && (
            <button
              type="button"
              onClick={onSyncCalendar}
              disabled={calendarSyncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-300"
              title="Sync planned schedule from Google Calendar for this date"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-blue-600 dark:text-blue-400 ${
                  calendarSyncing ? 'animate-spin' : ''
                }`}
              />
              <span>{calendarSyncing ? 'Syncing…' : 'Sync Calendar'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Google Calendar Sync Notice */}
      {calendarSyncNotice && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            calendarSyncNotice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
          }`}
        >
          <span>{calendarSyncNotice.message}</span>
          {onDismissCalendarNotice && (
            <button
              type="button"
              onClick={onDismissCalendarNotice}
              className="rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10"
              aria-label="Dismiss calendar notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
