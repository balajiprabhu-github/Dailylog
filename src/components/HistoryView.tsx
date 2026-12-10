import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Upload,
  Search,
  FilterX,
  FileJson,
  FileSpreadsheet,
  ExternalLink,
} from 'lucide-react';
import {
  ALIGNMENT_OPTIONS,
  type RhythmLogData,
} from '../types/log';
import {
  ALIGNMENT_STYLES,
  FOCUS_STYLES,
  getCategoryStyle,
} from '../utils/colors';
import {
  flattenHourlyHistory,
  flattenRetrospectionHistory,
} from '../utils/metrics';
import {
  exportAsJson,
  exportHourlyCsv,
  exportRetroCsv,
  mergeImportedHourlyCsv,
  parseImportedJson,
  triggerFileDownload,
} from '../utils/storage';
import { getLocalDateString } from '../utils/date';

interface HistoryViewProps {
  data: RhythmLogData;
  onJumpToDate: (date: string) => void;
  onImportData: (nextData: RhythmLogData) => void;
  onLoadSample: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  data,
  onJumpToDate,
  onImportData,
  onLoadSample,
}) => {
  const [activeTab, setActiveTab] = useState<'hourly' | 'retro'>('hourly');
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [alignmentFilter, setAlignmentFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const hourlyRows = useMemo(
    () => flattenHourlyHistory(data.dailyLogs),
    [data.dailyLogs]
  );

  const retroRows = useMemo(
    () => flattenRetrospectionHistory(data.dailyLogs),
    [data.dailyLogs]
  );

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const date of Object.keys(data.dailyLogs)) {
      months.add(date.slice(0, 7));
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [data.dailyLogs]);

  const filteredHourly = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hourlyRows.filter((row) => {
      if (monthFilter && row.month !== monthFilter) return false;
      if (startDate && row.date < startDate) return false;
      if (endDate && row.date > endDate) return false;
      if (categoryFilter && !row.categories.includes(categoryFilter)) {
        return false;
      }
      if (alignmentFilter && row.alignment !== alignmentFilter) return false;
      if (q) {
        const hay = `${row.task} ${row.notes} ${row.categories.join(' ')} ${row.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    hourlyRows,
    monthFilter,
    startDate,
    endDate,
    categoryFilter,
    alignmentFilter,
    searchQuery,
  ]);

  const filteredRetro = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return retroRows.filter((row) => {
      if (monthFilter && row.month !== monthFilter) return false;
      if (startDate && row.date < startDate) return false;
      if (endDate && row.date > endDate) return false;
      if (q) {
        const hay = `${row.topWin} ${row.flawBottleneck} ${row.tomorrowsAdjustment} ${row.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [retroRows, monthFilter, startDate, endDate, searchQuery]);

  const hasFilters =
    monthFilter ||
    startDate ||
    endDate ||
    categoryFilter ||
    alignmentFilter ||
    searchQuery;

  const clearFilters = () => {
    setMonthFilter('');
    setStartDate('');
    setEndDate('');
    setCategoryFilter('');
    setAlignmentFilter('');
    setSearchQuery('');
  };

  const handleExportJson = () => {
    const stamp = getLocalDateString();
    triggerFileDownload(
      exportAsJson(data),
      `rhythmlog-backup-${stamp}.json`,
      'application/json'
    );
  };

  const handleExportHourlyCsv = () => {
    const stamp = getLocalDateString();
    triggerFileDownload(
      exportHourlyCsv(data.dailyLogs),
      `rhythmlog-hourly-${stamp}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleExportRetroCsv = () => {
    const stamp = getLocalDateString();
    triggerFileDownload(
      exportRetroCsv(data.dailyLogs),
      `rhythmlog-retrospection-${stamp}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.csv')) {
        const merged = mergeImportedHourlyCsv(text, data);
        onImportData(merged);
        setImportStatus({
          type: 'success',
          message: `Imported hourly entries from ${file.name}.`,
        });
      } else {
        const parsed = parseImportedJson(text);
        onImportData(parsed);
        setImportStatus({
          type: 'success',
          message: `Restored backup from ${file.name}.`,
        });
      }
    } catch (err) {
      setImportStatus({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Failed to import file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Tabs + Export/Import */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('hourly')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'hourly'
                ? 'bg-slate-900 text-white dark:bg-blue-600'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Hourly Archive ({filteredHourly.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('retro')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'retro'
                ? 'bg-slate-900 text-white dark:bg-blue-600'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Retrospection Archive ({filteredRetro.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <FileJson className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleExportHourlyCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Hourly CSV
          </button>
          <button
            type="button"
            onClick={handleExportRetroCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            Retro CSV
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON / CSV
          </button>
        </div>
      </div>

      {importStatus && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-2.5 text-xs font-medium ${
            importStatus.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
          }`}
        >
          <span>{importStatus.message}</span>
          <button
            type="button"
            onClick={() => setImportStatus(null)}
            className="underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks, notes, wins…"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
          />
        </div>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="">All Months</option>
          {availableMonths.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        {activeTab === 'hourly' ? (
          <>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="">All Categories</option>
              {data.settings.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={alignmentFilter}
              onChange={(e) => setAlignmentFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="">All Alignments</option>
              {ALIGNMENT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              title="From date"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:scheme-dark"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              title="To date"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:scheme-dark"
            />
          </>
        )}

        <div className="flex items-center gap-2">
          {activeTab === 'hourly' && (
            <div className="flex flex-1 items-center gap-1">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                title="Start date"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1.5 text-[11px] text-slate-700 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:scheme-dark"
              />
              <span className="text-slate-400 dark:text-slate-500">-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                title="End date"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1.5 text-[11px] text-slate-700 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:scheme-dark"
              />
            </div>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Clear filters"
            >
              <FilterX className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {hourlyRows.length === 0 && retroRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No archived history yet
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Start logging your hours in Daily Log, import an existing JSON/CSV
            backup, or load sample data to explore the archive.
          </p>
          <button
            type="button"
            onClick={onLoadSample}
            className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Load 3-Day Sample Data
          </button>
        </div>
      ) : activeTab === 'hourly' ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                  <th className="px-3 py-2.5">Month</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Hour</th>
                  <th className="px-3 py-2.5">Task / Activity</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Focus / Energy</th>
                  <th className="px-3 py-2.5">Habit Alignment</th>
                  <th className="px-3 py-2.5">Retrospection / Flaw Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredHourly.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center text-slate-400 dark:text-slate-500"
                    >
                      No hourly entries match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredHourly.map((row, i) => (
                    <tr
                      key={`${row.date}-${row.hourSlot}-${i}`}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums text-slate-500 dark:text-slate-400">
                        {row.month}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                        <button
                          type="button"
                          onClick={() => onJumpToDate(row.date)}
                          className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
                          title="Open in Daily Log"
                        >
                          {row.date}
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums text-slate-700 dark:text-slate-300">
                        {row.hourSlot}
                      </td>
                      <td className="max-w-[220px] px-3 py-2 text-slate-800 dark:text-slate-200">
                        {row.task || (
                          <span className="text-slate-300 dark:text-slate-600">
                            —
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          {row.categories.length > 0 ? (
                            row.categories.map((cat) => {
                              const st = getCategoryStyle(
                                cat,
                                data.settings.categoryColors
                              );
                              return (
                                <span
                                  key={cat}
                                  className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${st.bg} ${st.text} ${st.border}`}
                                >
                                  {cat}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-slate-300 dark:text-slate-600">
                              —
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        {row.focus ? (
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${FOCUS_STYLES[row.focus].bg} ${FOCUS_STYLES[row.focus].text} ${FOCUS_STYLES[row.focus].border}`}
                          >
                            {row.focus}
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">
                            —
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        {row.alignment ? (
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${ALIGNMENT_STYLES[row.alignment].bg} ${ALIGNMENT_STYLES[row.alignment].text} ${ALIGNMENT_STYLES[row.alignment].border}`}
                          >
                            {row.alignment}
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">
                            —
                          </span>
                        )}
                      </td>
                      <td className="max-w-[240px] px-3 py-2 text-slate-600 dark:text-slate-400">
                        {row.notes || (
                          <span className="text-slate-300 dark:text-slate-600">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                  <th className="px-3 py-2.5">Month</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Top Win</th>
                  <th className="px-3 py-2.5">Flaw / Bottleneck</th>
                  <th className="px-3 py-2.5">Tomorrow&apos;s Adjustment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRetro.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-slate-400 dark:text-slate-500"
                    >
                      No retrospection entries match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredRetro.map((row) => (
                    <tr
                      key={row.date}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-slate-500 dark:text-slate-400">
                        {row.month}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                        <button
                          type="button"
                          onClick={() => onJumpToDate(row.date)}
                          className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                          {row.date}
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </td>
                      <td className="max-w-[260px] px-3 py-2.5 text-slate-800 dark:text-slate-200">
                        {row.topWin || (
                          <span className="text-slate-300 dark:text-slate-600">
                            —
                          </span>
                        )}
                      </td>
                      <td className="max-w-[260px] px-3 py-2.5 text-rose-700 dark:text-rose-400">
                        {row.flawBottleneck || (
                          <span className="text-slate-300 dark:text-slate-600">
                            —
                          </span>
                        )}
                      </td>
                      <td className="max-w-[260px] px-3 py-2.5 text-blue-700 dark:text-blue-400">
                        {row.tomorrowsAdjustment || (
                          <span className="text-slate-300 dark:text-slate-600">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
