import React from 'react';
import { Award, CheckCircle2, Download, TrendingUp } from 'lucide-react';
import type { HouseholdData, HouseholdMember } from '../../types/routines';
import { getLocalDateString } from '../../utils/date';
import {
  computeHouseholdDashboard,
  exportHouseholdCsv,
} from '../../utils/routinesMetrics';
import { triggerFileDownload } from '../../utils/storage';
import { HorizontalBarChart } from '../HorizontalBarChart';

interface HouseholdDashboardViewProps {
  household: HouseholdData;
  members: HouseholdMember[];
}

export const HouseholdDashboardView: React.FC<HouseholdDashboardViewProps> = ({
  household,
  members,
}) => {
  const stats = computeHouseholdDashboard(household);

  const handleExportCsv = () => {
    const csv = exportHouseholdCsv(household);
    triggerFileDownload(
      csv,
      `dailypal-routines-${getLocalDateString()}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const weeklyChartItems = stats.weeklyTrends.slice(0, 8).map((w) => ({
    label: `Week of ${w.weekStart}`,
    value: w.totalPoints,
    suffix: ' pts',
    secondaryLabel: `${w.completionPct}%`,
    barClass: 'bg-blue-600 dark:bg-blue-500',
  }));

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {members.map((m) => (
          <div
            key={m.uid}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {m.name} Total Points
              </span>
              <Award className="h-4 w-4" style={{ color: m.color }} />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {stats.totalPointsByMember[m.uid] ?? 0}
              <span className="ml-1 text-xs font-normal text-slate-400">
                pts
              </span>
            </p>
          </div>
        ))}

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Overall Completion
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {stats.overallCompletionPct}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-50 dark:bg-emerald-950">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${stats.overallCompletionPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Routine Breakdown Table */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Routine Breakdown
            </h3>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2">Routine</th>
                  {members.map((m) => (
                    <th key={m.uid} className="px-3 py-2 text-right">
                      {m.name}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-right">Combined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.routineBreakdown.map((row) => (
                  <tr
                    key={row.routine.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <span className="inline-flex items-center gap-2">
                        <span>{row.routine.icon}</span>
                        <span>{row.routine.title}</span>
                      </span>
                    </td>
                    {members.map((m) => (
                      <td
                        key={m.uid}
                        className="px-3 py-2 text-right tabular-nums text-slate-600 dark:text-slate-300"
                      >
                        {row.pointsByMember[m.uid] ?? 0}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right tabular-nums font-bold text-slate-900 dark:text-slate-100">
                      {row.combinedTotal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Weekly Trend Table & Chart */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Weekly Trend
            </h3>
          </div>

          <HorizontalBarChart
            items={weeklyChartItems}
            emptyMessage="Check off routines in Today or Weekly Grid to see weekly trends."
          />

          <div className="overflow-hidden rounded-lg border border-slate-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2">Week Starting</th>
                  {members.map((m) => (
                    <th key={m.uid} className="px-3 py-2 text-right">
                      {m.name}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-right">Total</th>
                  <th className="px-3 py-2 text-right">Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.weeklyTrends.map((row) => (
                  <tr
                    key={row.weekStart}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-3 py-2 tabular-nums font-medium text-slate-700 dark:text-slate-300">
                      {row.weekStart}
                    </td>
                    {members.map((m) => (
                      <td
                        key={m.uid}
                        className="px-3 py-2 text-right tabular-nums text-slate-600 dark:text-slate-300"
                      >
                        {row.pointsByMember[m.uid] ?? 0}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {row.totalPoints}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      {row.completionPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
