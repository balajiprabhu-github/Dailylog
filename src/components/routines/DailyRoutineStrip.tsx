import React from 'react';
import { Check, Lock, Users } from 'lucide-react';
import {
  getRoutineSharing,
  ROUTINE_SHARING_LABELS,
  type HouseholdData,
  type RoutineCheckStatus,
} from '../../types/routines';
import {
  canSetRoutineStatus,
  getActiveRoutines,
  resolveRoutineStatus,
} from '../../utils/routinesMetrics';

interface DailyRoutineStripProps {
  household: HouseholdData;
  currentUid: string;
  date: string;
  onSetStatus: (
    date: string,
    routineId: string,
    status: RoutineCheckStatus
  ) => void;
}

/**
 * One-tap routine check-ins inside the Daily Log. It reads and writes the
 * same household check-ins as the Partner Routines tab, so a routine is
 * only ever ticked once.
 */
export const DailyRoutineStrip: React.FC<DailyRoutineStripProps> = ({
  household,
  currentUid,
  date,
  onSetStatus,
}) => {
  const routines = getActiveRoutines(household.routines);
  if (routines.length === 0) return null;

  const done = routines.filter(
    (r) =>
      resolveRoutineStatus(household, date, r, currentUid).status === 'done'
  ).length;

  return (
    <section
      aria-label="Routines"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Routines
        </h2>
        <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {done}/{routines.length} done · syncs with your partner
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {routines.map((routine) => {
          const sharing = getRoutineSharing(routine);
          const { status, coveredBy } = resolveRoutineStatus(
            household,
            date,
            routine,
            currentUid
          );
          const isDone = status === 'done';
          const coveredName = coveredBy
            ? household.members[coveredBy]?.name
            : undefined;
          const editable = canSetRoutineStatus(routine, currentUid, currentUid);
          const hint = coveredName
            ? `${coveredName} did it`
            : ROUTINE_SHARING_LABELS[sharing].hint;
          return (
            <button
              key={routine.id}
              type="button"
              disabled={!editable}
              onClick={() => onSetStatus(date, routine.id, 'done')}
              aria-pressed={isDone}
              title={hint}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                isDone
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : coveredName
                    ? 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              {isDone ? (
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              ) : (
                <span aria-hidden="true">{routine.icon}</span>
              )}
              <span>{routine.title}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                {coveredName
                  ? `${coveredName} did it`
                  : ROUTINE_SHARING_LABELS[sharing].label}
              </span>
              {sharing === 'personal' && (
                <Lock className="h-3 w-3 text-slate-400" aria-label="Private" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};
