import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Clock,
  Flame,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import type {
  FocusLevel,
  HabitAlignment,
  RhythmLogData,
} from '../types/log';
import {
  ALIGNMENT_STYLES,
  FOCUS_STYLES,
  getCategoryStyle,
} from '../utils/colors';
import { formatDisplayMonth, getLocalDateString, getMonthFromDate } from '../utils/date';
import {
  computeMonthlyLeakInsights,
  computeMonthlyMetrics,
} from '../utils/metrics';
import { HorizontalBarChart } from './HorizontalBarChart';

interface MonthlyViewProps {
  data: RhythmLogData;
  onLoadSample: () => void;
}

export const MonthlyView: React.FC<MonthlyViewProps> = ({
  data,
  onLoadSample,
}) => {
  const currentMonth = getMonthFromDate(getLocalDateString());

  const availableMonths = useMemo(() => {
    const months = new Set<string>([currentMonth]);
    for (const date of Object.keys(data.dailyLogs)) {
      months.add(getMonthFromDate(date));
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [data.dailyLogs, currentMonth]);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);

  const metrics = useMemo(
    () => computeMonthlyMetrics(data.dailyLogs, selectedMonth),
    [data.dailyLogs, selectedMonth]
  );

  const leakInsights = useMemo(
    () => computeMonthlyLeakInsights(data.dailyLogs, selectedMonth),
    [data.dailyLogs, selectedMonth]
  );

  const categoryChartItems = metrics.categoryBreakdown.map((c) => ({
    label: c.category,
    value: c.totalHours,
    suffix: 'h',
    secondaryLabel: `${c.pctOfLogged}%`,
    barClass: getCategoryStyle(c.category, data.settings.categoryColors).bar,
  }));

  const focusAndAlignmentItems = [
    ...metrics.focusBreakdown.map((f) => ({
      label: f.label,
      value: f.hours,
      suffix: 'h',
      secondaryLabel: `${f.pctOfLogged}%`,
      barClass: FOCUS_STYLES[f.label as FocusLevel].bar,
    })),
    ...metrics.alignmentBreakdown.map((a) => ({
      label: a.label,
      value: a.hours,
      suffix: 'h',
      secondaryLabel: `${a.pctOfLogged}%`,
      barClass: ALIGNMENT_STYLES[a.label as HabitAlignment].bar,
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Month Selector Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Monthly Analysis — {formatDisplayMonth(selectedMonth)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Aggregate focus, category time distribution, and habit alignment.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="month-select"
            className="text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Month:
          </label>
          <select
            id="month-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m} ({formatDisplayMonth(m)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Monthly Summary Scorecard */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Days Logged
            </span>
            <CalendarDays className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.daysLogged}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Hours
            </span>
            <Clock className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.totalHoursLogged}
            <span className="ml-1 text-xs font-normal text-slate-400 dark:text-slate-500">
              hrs
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Focus Hours
            </span>
            <Flame className="h-4 w-4 text-blue-500 dark:text-blue-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
            {metrics.focusHours}
            <span className="ml-1 text-xs font-normal text-slate-400 dark:text-slate-500">
              hrs
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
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
          <p
            className={`mt-2 text-2xl font-bold tabular-nums ${
              metrics.flawHours > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {metrics.flawHours}
            <span className="ml-1 text-xs font-normal text-slate-400 dark:text-slate-500">
              hrs
            </span>
          </p>
        </div>

        <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Habit Alignment
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {metrics.alignmentPct}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-50 dark:bg-emerald-950">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300 dark:bg-emerald-400"
              style={{ width: `${metrics.alignmentPct}%` }}
            />
          </div>
        </div>
      </div>

      {metrics.totalHoursLogged === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No hours logged in {formatDisplayMonth(selectedMonth)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Log entries in Daily Log or load sample data to preview monthly
            analytics.
          </p>
          <button
            type="button"
            onClick={onLoadSample}
            className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Load 3-Day Sample Data
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Monthly Category Breakdown */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Monthly Hours by Category
            </h3>

            <HorizontalBarChart items={categoryChartItems} />

            <div className="overflow-hidden rounded-lg border border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2 text-right">Total Hrs</th>
                    <th className="px-3 py-2 text-right">% Logged</th>
                    <th className="px-3 py-2 text-right">Avg / Day</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {metrics.categoryBreakdown.map((row) => {
                    const style = getCategoryStyle(
                      row.category,
                      data.settings.categoryColors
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
                          {row.totalHours}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">
                          {row.pctOfLogged}%
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">
                          {row.avgHrsPerDay}h
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Focus & Alignment Breakdown */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Focus &amp; Habit Alignment Breakdown
            </h3>

            <HorizontalBarChart items={focusAndAlignmentItems} />

            <div className="overflow-hidden rounded-lg border border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Dimension / Tag</th>
                    <th className="px-3 py-2 text-right">Hours</th>
                    <th className="px-3 py-2 text-right">% of Logged</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {focusAndAlignmentItems.map((item) => (
                    <tr
                      key={item.label}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3 py-2 font-medium text-slate-700 dark:text-slate-300">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${item.barClass}`}
                          />
                          {item.label}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                        {item.value}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">
                        {item.secondaryLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Energy Leaks & Routine Adjustments Insights */}
      {metrics.totalHoursLogged > 0 &&
        (leakInsights.topLeakHours.length > 0 ||
          leakInsights.recentReflections.length > 0) && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Peak Leak Hours & Categories */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Where Energy Leaks Most
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Peak hours &amp; categories tagged Flaw / Leak in{' '}
                  {formatDisplayMonth(selectedMonth)}.
                </p>
              </div>

              {leakInsights.topLeakHours.length === 0 ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Zero Flaw / Leak hours logged this month.
                </p>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Peak Leak Time Slots
                    </h4>
                    <div className="space-y-1.5">
                      {leakInsights.topLeakHours.map((slot) => (
                        <div
                          key={slot.hourSlot}
                          className="flex items-center justify-between rounded-lg border border-rose-100 bg-rose-50/50 px-3 py-1.5 text-xs dark:border-rose-900/50 dark:bg-rose-950/30"
                        >
                          <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
                            {slot.hourSlot}
                          </span>
                          <span className="font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                            {slot.count} {slot.count === 1 ? 'day' : 'days'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {leakInsights.topLeakCategories.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Top Leak Categories
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {leakInsights.topLeakCategories.map((cat) => {
                          const st = getCategoryStyle(
                            cat.label,
                            data.settings.categoryColors
                          );
                          return (
                            <span
                              key={cat.label}
                              className={`rounded-lg border px-2 py-1 text-xs font-medium ${st.bg} ${st.text} ${st.border}`}
                            >
                              {cat.label} ({cat.hours}h)
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Recent Bottlenecks & Adjustments */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Recent Bottlenecks &amp; Routine Adjustments
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Latest daily retrospection takeaways from{' '}
                  {formatDisplayMonth(selectedMonth)}.
                </p>
              </div>

              {leakInsights.recentReflections.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  No retrospection notes recorded yet this month.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {leakInsights.recentReflections.map((ref) => (
                    <div
                      key={ref.date}
                      className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                        {ref.date}
                      </div>
                      {ref.flawBottleneck && (
                        <p className="mt-1 text-rose-700 dark:text-rose-400">
                          <span className="font-semibold">Bottleneck:</span>{' '}
                          {ref.flawBottleneck}
                        </p>
                      )}
                      {ref.tomorrowsAdjustment && (
                        <p className="mt-1 text-blue-700 dark:text-blue-400">
                          <span className="font-semibold">Adjustment:</span>{' '}
                          {ref.tomorrowsAdjustment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
    </div>
  );
};
