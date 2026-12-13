import React from 'react';
import { Check, Lock, Users } from 'lucide-react';
import {
  getRoutineVisibility,
  normalizeCheckStatus,
  type HouseholdData,
  type RoutineCheckStatus,
  type RoutineItem,
} from '../../types/routines';
import {
  getActiveRoutines,
  getSharedCoverage,
  isRoutineListedFor,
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

const chipBase =
  'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-95';
const chipDone =
  'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200';
const chipCovered =
  'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
const chipOpen =
  'border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200';

/**
 * Routine check-ins on the Log tab. Shared routines show who covered them;
 * private routines are only ever shown to their owner.
 */
export const DailyRoutineStrip: React.FC<DailyRoutineStripProps> = ({
  household,
  currentUid,
  date,
  onSetStatus,
}) => {
  const routines = getActiveRoutines(household.routines).filter((r) =>
    isRoutineListedFor(r, currentUid)
  );
  const shared = routines.filter((r) => getRoutineVisibility(r) === 'shared');
  const mine = routines.filter((r) => getRoutineVisibility(r) === 'private');
  if (routines.length === 0) return null;

  const isMineDone = (r: RoutineItem) =>
    normalizeCheckStatus(household.logs[date]?.[currentUid]?.[r.id]) === 'done';

  const sharedCovered = shared.filter(
    (r) => getSharedCoverage(household, date, r).label
  ).length;
  const privateDone = mine.filter(isMineDone).length;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {shared.length > 0 && (
        <section
          aria-label="Shared routines"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Shared routines
            </h2>
            <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {sharedCovered}/{shared.length} covered
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {shared.map((routine) => {
              const { label } = getSharedCoverage(household, date, routine);
              const iDidIt = isMineDone(routine);
              return (
                <button
                  key={routine.id}
                  type="button"
                  onClick={() => onSetStatus(date, routine.id, 'done')}
                  aria-pressed={iDidIt}
                  title={
                    iDidIt
                      ? 'You did this. Tap to undo.'
                      : 'Tap when you have done it'
                  }
                  className={`${chipBase} ${
                    iDidIt ? chipDone : label ? chipCovered : chipOpen
                  }`}
                >
                  {iDidIt ? (
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  ) : (
                    <span aria-hidden="true">{routine.icon}</span>
                  )}
                  <span>{routine.title}</span>
                  {label && (
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {mine.length > 0 && (
        <section
          aria-label="My routines"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Lock className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              My routines
            </h2>
            <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {privateDone}/{mine.length} done · private
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {mine.map((routine) => {
              const done = isMineDone(routine);
              return (
                <button
                  key={routine.id}
                  type="button"
                  onClick={() => onSetStatus(date, routine.id, 'done')}
                  aria-pressed={done}
                  className={`${chipBase} ${done ? chipDone : chipOpen}`}
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  ) : (
                    <span aria-hidden="true">{routine.icon}</span>
                  )}
                  <span>{routine.title}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
