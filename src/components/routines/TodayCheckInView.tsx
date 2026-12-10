import React, { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Sun, Sunset, Moon } from 'lucide-react';
import {
  ROUTINE_TIME_OF_DAY,
  type HouseholdData,
  type HouseholdMember,
  type RoutineTimeOfDay,
} from '../../types/routines';
import { formatDisplayDate, getLocalDateString, shiftDate } from '../../utils/date';
import { computeDayPoints, getActiveRoutines } from '../../utils/routinesMetrics';

interface TodayCheckInViewProps {
  household: HouseholdData;
  members: HouseholdMember[];
  currentUid: string;
  onToggleCheckIn: (date: string, routineId: string, targetUid?: string) => void;
}

const TIME_ICONS: Record<RoutineTimeOfDay, typeof Sun> = {
  Morning: Sun,
  Daytime: Sunset,
  Evening: Moon,
};

export const TodayCheckInView: React.FC<TodayCheckInViewProps> = ({
  household,
  members,
  currentUid,
  onToggleCheckIn,
}) => {
  const today = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const activeRoutines = getActiveRoutines(household.routines);
  const isToday = selectedDate === today;

  return (
    <div className="space-y-4">
      {/* Date Bar + Today's Score Pills */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
              className="rounded-md p-1.5 text-slate-600 hover:bg-white dark:text-slate-400 dark:hover:bg-slate-700"
              title="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="bg-transparent px-2 text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-100 dark:scheme-dark"
            />
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
              className="rounded-md p-1.5 text-slate-600 hover:bg-white dark:text-slate-400 dark:hover:bg-slate-700"
              title="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {formatDisplayDate(selectedDate)}
          </span>
          {!isToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(today)}
              className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
            >
              Today
            </button>
          )}
        </div>

        {/* Partner Daily Point Counters */}
        <div className="flex flex-wrap items-center gap-2">
          {members.map((m) => {
            const pts = computeDayPoints(household, selectedDate, m.uid);
            return (
              <div
                key={m.uid}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: m.color }}
                />
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {m.name}:
                </span>
                <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {pts}/{activeRoutines.length}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grouped Routine Check-ins */}
      {activeRoutines.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          No active routines. Add routines in the <strong>Routines</strong> tab.
        </div>
      ) : (
        <div className="space-y-4">
          {ROUTINE_TIME_OF_DAY.map((group) => {
            const items = activeRoutines.filter((r) => r.timeOfDay === group);
            if (items.length === 0) return null;
            const GroupIcon = TIME_ICONS[group];

            return (
              <div
                key={group}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <GroupIcon className="h-3.5 w-3.5 text-blue-500" />
                    {group}
                  </div>
                  <div className="flex items-center gap-2">
                    {members.map((m) => (
                      <span
                        key={m.uid}
                        className="w-16 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                      >
                        {m.uid === currentUid ? `${m.name} (You)` : m.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((routine) => (
                    <div
                      key={routine.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="text-lg leading-none" aria-hidden="true">
                          {routine.icon}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {routine.title}
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500">
                            {routine.category}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {members.map((m) => {
                          const checked = Boolean(
                            household.logs[selectedDate]?.[m.uid]?.[routine.id]
                          );
                          return (
                            <div key={m.uid} className="flex w-16 justify-center">
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleCheckIn(
                                    selectedDate,
                                    routine.id,
                                    m.uid
                                  )
                                }
                                aria-label={`Toggle ${routine.title} for ${m.name}`}
                                className={`flex h-9 w-11 items-center justify-center rounded-xl border transition active:scale-95 ${
                                  checked
                                    ? 'border-emerald-500 bg-emerald-500 text-white shadow-xs dark:border-emerald-500 dark:bg-emerald-600'
                                    : 'border-slate-200 bg-slate-50 text-slate-300 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-600 dark:hover:border-slate-600'
                                }`}
                              >
                                <Check className="h-4 w-4 stroke-[2.5]" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
