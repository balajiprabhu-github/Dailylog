import React, { useState } from 'react';
import { Check, X, Minus, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  type HouseholdData,
  type HouseholdMember,
  type RoutineCheckStatus,
} from '../../types/routines';
import { getLocalDateString, shiftDate } from '../../utils/date';
import {
  computeWeeklySummary,
  getMondayOfWeek,
  canSetRoutineStatus,
  isRoutineVisibleTo,
  resolveRoutineStatus,
} from '../../utils/routinesMetrics';

interface WeeklyGridViewProps {
  household: HouseholdData;
  members: HouseholdMember[];
  onSetStatus: (
    date: string,
    routineId: string,
    status: RoutineCheckStatus | null,
    targetUid?: string
  ) => void;
  currentUid: string;
}

const NEXT_CYCLE: Record<string, RoutineCheckStatus | null> = {
  unset: 'done',
  done: 'missed',
  missed: 'na',
  na: null,
};

export const WeeklyGridView: React.FC<WeeklyGridViewProps> = ({
  household,
  members,
  currentUid,
  onSetStatus,
}) => {
  const currentMonday = getMondayOfWeek(getLocalDateString());
  const [selectedMonday, setSelectedMonday] = useState(currentMonday);

  const summary = computeWeeklySummary(household, selectedMonday);
  const isCurrentWeek = selectedMonday === currentMonday;

  return (
    <div className="space-y-4">
      {/* Week Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSelectedMonday(shiftDate(selectedMonday, -7))}
              className="rounded-md p-1.5 text-slate-600 hover:bg-white dark:text-slate-400 dark:hover:bg-slate-700"
              title="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100">
              Week of {selectedMonday}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonday(shiftDate(selectedMonday, 7))}
              className="rounded-md p-1.5 text-slate-600 hover:bg-white dark:text-slate-400 dark:hover:bg-slate-700"
              title="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {!isCurrentWeek && (
            <button
              type="button"
              onClick={() => setSelectedMonday(currentMonday)}
              className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
            >
              This Week
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {members.map((m) => (
            <span
              key={m.uid}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: m.color }}
              />
              <span className="text-slate-600 dark:text-slate-300">
                {m.name}:
              </span>
              <strong className="tabular-nums text-slate-900 dark:text-slate-100">
                {summary.pointsByMember[m.uid] ?? 0} pts
              </strong>
            </span>
          ))}
          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold tabular-nums text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {summary.completionPct}% week
          </span>
        </div>
      </div>

      {/* 7-Day Matrix */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th
                  rowSpan={2}
                  className="sticky left-0 z-10 min-w-[170px] border-r border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800"
                >
                  Routine
                </th>
                {summary.weekDays.map((day) => (
                  <th
                    key={day.date}
                    colSpan={members.length}
                    className="border-r border-slate-200 px-2 py-1.5 text-center dark:border-slate-800"
                  >
                    {day.label}
                  </th>
                ))}
                <th
                  colSpan={members.length + 1}
                  className="px-2 py-1.5 text-center"
                >
                  Weekly Pts
                </th>
              </tr>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-[10px] font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                {summary.weekDays.map((day) =>
                  members.map((m, idx) => (
                    <th
                      key={`${day.date}-${m.uid}`}
                      className={`px-1 py-1 text-center ${
                        idx === members.length - 1
                          ? 'border-r border-slate-200 dark:border-slate-800'
                          : ''
                      }`}
                      title={m.name}
                    >
                      {m.name.slice(0, 3)}
                    </th>
                  ))
                )}
                {members.map((m) => (
                  <th key={`tot-${m.uid}`} className="px-2 py-1 text-center">
                    {m.name.slice(0, 3)}
                  </th>
                ))}
                <th className="px-2 py-1 text-center font-bold">All</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={1 + summary.weekDays.length * members.length + members.length + 1}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    No active routines.
                  </td>
                </tr>
              ) : (
                summary.rows.map((row) => (
                  <tr
                    key={row.routine.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-3 py-2 font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                      <span className="inline-flex items-center gap-2">
                        <span>{row.routine.icon}</span>
                        <span className="truncate">{row.routine.title}</span>
                      </span>
                    </td>

                    {summary.weekDays.map((day) =>
                      members.map((m, idx) => {
                        if (
                          !isRoutineVisibleTo(row.routine, currentUid, m.uid)
                        ) {
                          return (
                            <td
                              key={`${day.date}-${m.uid}-${row.routine.id}`}
                              className={`px-1 py-1.5 text-center text-[10px] text-slate-300 dark:text-slate-600 ${
                                idx === members.length - 1
                                  ? 'border-r border-slate-200 dark:border-slate-800'
                                  : ''
                              }`}
                              title="Personal routine, private"
                            >
                              ·
                            </td>
                          );
                        }
                        const { status } = resolveRoutineStatus(
                          household,
                          day.date,
                          row.routine,
                          m.uid
                        );
                        const editable = canSetRoutineStatus(
                          row.routine,
                          currentUid,
                          m.uid
                        );
                        const nextStatus = NEXT_CYCLE[status ?? 'unset'];
                        return (
                          <td
                            key={`${day.date}-${m.uid}-${row.routine.id}`}
                            className={`px-1 py-1.5 text-center ${
                              idx === members.length - 1
                                ? 'border-r border-slate-200 dark:border-slate-800'
                                : ''
                            }`}
                          >
                            <button
                              type="button"
                              disabled={!editable}
                              onClick={() =>
                                onSetStatus(
                                  day.date,
                                  row.routine.id,
                                  nextStatus,
                                  m.uid
                                )
                              }
                              className={`mx-auto flex h-6 w-6 items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                status === 'done'
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : status === 'missed'
                                    ? 'border-rose-500 bg-rose-500 text-white'
                                    : status === 'na'
                                      ? 'border-slate-500 bg-slate-500 text-white dark:border-slate-600 dark:bg-slate-600'
                                      : 'border-slate-200 bg-slate-50 text-transparent hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600'
                              }`}
                              title={`${row.routine.title} — ${m.name} (${day.date}): ${
                                status === 'done'
                                  ? 'Yes (click for No)'
                                  : status === 'missed'
                                    ? 'No (click for N/A)'
                                    : status === 'na'
                                      ? 'N/A (click to clear)'
                                      : 'Unset (click for Yes)'
                              }`}
                            >
                              {status === 'missed' ? (
                                <X className="h-3.5 w-3.5 stroke-[2.5]" />
                              ) : status === 'na' ? (
                                <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
                              ) : (
                                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                              )}
                            </button>
                          </td>
                        );
                      })
                    )}

                    {members.map((m) => (
                      <td
                        key={`pts-${row.routine.id}-${m.uid}`}
                        className="px-2 py-2 text-center tabular-nums font-medium text-slate-700 dark:text-slate-300"
                      >
                        {row.pointsByMember[m.uid] ?? 0}
                      </td>
                    ))}
                    <td className="px-2 py-2 text-center tabular-nums font-bold text-slate-900 dark:text-slate-100">
                      {row.combinedPoints}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
