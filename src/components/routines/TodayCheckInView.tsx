import React, { useState } from 'react';
import {
  Check,
  X,
  Minus,
  ChevronLeft,
  ChevronRight,
  Sun,
  Sunset,
  Moon,
  Lock,
} from 'lucide-react';
import {
  getRoutineSharing,
  ROUTINE_SHARING_LABELS,
  ROUTINE_TIME_OF_DAY,
  type HouseholdData,
  type HouseholdMember,
  type RoutineCheckStatus,
  type RoutineTimeOfDay,
} from '../../types/routines';
import { formatDisplayDate, getLocalDateString, shiftDate } from '../../utils/date';
import {
  canSetRoutineStatus,
  computeDayNaCount,
  computeDayPoints,
  getActiveRoutines,
  isRoutineVisibleTo,
  resolveRoutineStatus,
} from '../../utils/routinesMetrics';

interface TodayCheckInViewProps {
  household: HouseholdData;
  members: HouseholdMember[];
  currentUid: string;
  onSetStatus: (
    date: string,
    routineId: string,
    status: RoutineCheckStatus,
    targetUid?: string
  ) => void;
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
  onSetStatus,
}) => {
  const today = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const activeRoutines = getActiveRoutines(household.routines);
  const activeIdSet = new Set(activeRoutines.map((r) => r.id));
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
            const naCount = computeDayNaCount(
              household,
              selectedDate,
              m.uid,
              activeIdSet
            );
            const applicable = Math.max(0, activeRoutines.length - naCount);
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
                  {pts}/{applicable}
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
                  <div className="flex items-center gap-3">
                    {members.map((m) => (
                      <span
                        key={m.uid}
                        className="w-24 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400"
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
                            {routine.category} ·{' '}
                            <span title={ROUTINE_SHARING_LABELS[getRoutineSharing(routine)].hint}>
                              {ROUTINE_SHARING_LABELS[getRoutineSharing(routine)].label}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        {members.map((m) => {
                          if (!isRoutineVisibleTo(routine, currentUid, m.uid)) {
                            return (
                              <div
                                key={m.uid}
                                className="inline-flex w-24 items-center justify-center gap-1 rounded-xl border border-dashed border-slate-200 p-1.5 text-[11px] text-slate-400 dark:border-slate-700 dark:text-slate-500"
                                title="Personal routine. Only visible to its owner."
                              >
                                <Lock className="h-3 w-3" />
                                Private
                              </div>
                            );
                          }
                          const { status, coveredBy } = resolveRoutineStatus(
                            household,
                            selectedDate,
                            routine,
                            m.uid
                          );
                          const coveredName = coveredBy
                            ? household.members[coveredBy]?.name
                            : undefined;
                          if (coveredName && status === null) {
                            return (
                              <div
                                key={m.uid}
                                className="inline-flex w-24 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-1.5 text-[11px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400"
                                title={`${coveredName} did it`}
                              >
                                {coveredName} did it
                              </div>
                            );
                          }
                          const editable = canSetRoutineStatus(
                            routine,
                            currentUid,
                            m.uid
                          );
                          return (
                            <div
                              key={m.uid}
                              className="inline-flex w-24 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80"
                            >
                              <button
                                type="button"
                                disabled={!editable}
                                onClick={() =>
                                  onSetStatus(
                                    selectedDate,
                                    routine.id,
                                    'done',
                                    m.uid
                                  )
                                }
                                title="Yes (1 pt)"
                                aria-label={`Mark ${routine.title} done for ${m.name}`}
                                className={`flex h-7 w-7 items-center justify-center rounded-lg transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                                  status === 'done'
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-slate-400 hover:bg-white hover:text-emerald-600 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-emerald-400'
                                }`}
                              >
                                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                              </button>
                              <button
                                type="button"
                                disabled={!editable}
                                onClick={() =>
                                  onSetStatus(
                                    selectedDate,
                                    routine.id,
                                    'missed',
                                    m.uid
                                  )
                                }
                                title="No (0 pts)"
                                aria-label={`Mark ${routine.title} missed for ${m.name}`}
                                className={`flex h-7 w-7 items-center justify-center rounded-lg transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                                  status === 'missed'
                                    ? 'bg-rose-500 text-white shadow-xs'
                                    : 'text-slate-400 hover:bg-white hover:text-rose-600 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-rose-400'
                                }`}
                              >
                                <X className="h-3.5 w-3.5 stroke-[2.5]" />
                              </button>
                              <button
                                type="button"
                                disabled={!editable}
                                onClick={() =>
                                  onSetStatus(
                                    selectedDate,
                                    routine.id,
                                    'na',
                                    m.uid
                                  )
                                }
                                title="Not Applicable (excluded)"
                                aria-label={`Mark ${routine.title} N/A for ${m.name}`}
                                className={`flex h-7 w-7 items-center justify-center rounded-lg transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                                  status === 'na'
                                    ? 'bg-slate-600 text-white shadow-xs dark:bg-slate-500'
                                    : 'text-slate-400 hover:bg-white hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200'
                                }`}
                              >
                                <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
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
