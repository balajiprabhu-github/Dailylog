import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Calendar,
  Check,
  Copy,
  ListChecks,
  LogOut,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import type { useHousehold } from '../hooks/useHousehold';
import { formatDisplayDate } from '../utils/date';
import { getOrderedMembers } from '../utils/routinesMetrics';
import { HouseholdSetupCard } from './routines/HouseholdSetupCard';
import { RoutineManagerView } from './routines/RoutineManagerView';

interface SettingsViewProps {
  user: User | null;
  householdCtl: ReturnType<typeof useHousehold>;
  activeDate: string;
  isCalendarSyncEnabled: boolean;
  calendarSyncing: boolean;
  calendarSyncNotice: { type: 'success' | 'error'; message: string } | null;
  onSyncCalendar: () => void;
  onDismissCalendarNotice: () => void;
  /** The preferences panel (appearance, hours, categories, data). */
  preferences: React.ReactNode;
}

const cardClass =
  'rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900';
const headingClass =
  'flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100';

/** Everything that is set up rather than logged: sync, routines, household. */
export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  householdCtl,
  activeDate,
  isCalendarSyncEnabled,
  calendarSyncing,
  calendarSyncNotice,
  onSyncCalendar,
  onDismissCalendarNotice,
  preferences,
}) => {
  const {
    household,
    loading,
    error,
    createHousehold,
    joinHousehold,
    leaveHousehold,
    addRoutine,
    updateRoutine,
    reorderRoutine,
    moveRoutine,
    deleteRoutine,
  } = householdCtl;
  const [copiedCode, setCopiedCode] = useState(false);

  const copyInviteCode = async () => {
    if (!household) return;
    await navigator.clipboard.writeText(household.inviteCode);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Calendar sync */}
      <section className={cardClass} aria-label="Google Calendar">
        <h2 className={headingClass}>
          <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Google Calendar
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Pulls your calendar events into the Planned column of the Log.
          Read-only.
        </p>
        {isCalendarSyncEnabled ? (
          <button
            type="button"
            onClick={onSyncCalendar}
            disabled={calendarSyncing}
            className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${calendarSyncing ? 'animate-spin' : ''}`}
            />
            {calendarSyncing
              ? 'Syncing…'
              : `Sync ${formatDisplayDate(activeDate)}`}
          </button>
        ) : (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Sign in with Google to sync your calendar.
          </p>
        )}
        {calendarSyncNotice && (
          <div
            className={`mt-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
              calendarSyncNotice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
            }`}
          >
            <span>{calendarSyncNotice.message}</span>
            <button
              type="button"
              onClick={onDismissCalendarNotice}
              aria-label="Dismiss calendar notice"
              className="rounded p-0.5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Household */}
      <section className={cardClass} aria-label="Household">
        <h2 className={headingClass}>
          <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Household
        </h2>
        {!user ? (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Sign in with Google to share routines with your partner.
          </p>
        ) : !household ? (
          <div className="mt-3">
            <HouseholdSetupCard
              loading={loading}
              error={error}
              onCreate={createHousehold}
              onJoin={joinHousehold}
            />
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {household.name}
            </span>
            {getOrderedMembers(household, user.uid).map((m) => (
              <span
                key={m.uid}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: m.color }}
                />
                {m.name}
              </span>
            ))}
            <button
              type="button"
              onClick={() => void copyInviteCode()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-blue-300 bg-blue-50/70 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
              title="Share this code with your partner to join"
            >
              Invite: <span className="font-mono tracking-wider">{household.inviteCode}</span>
              {copiedCode ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void leaveHousehold()}
              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            >
              <LogOut className="h-3 w-3" />
              Leave
            </button>
          </div>
        )}
        {error && household && (
          <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>
        )}
      </section>

      {/* Routines */}
      {user && household && (
        <section className="space-y-3" aria-label="Routines">
          <h2 className={`${headingClass} px-1`}>
            <ListChecks className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Routines
            <span className="font-normal text-xs text-slate-500 dark:text-slate-400">
              Shared ones show for both of you; private ones only for you.
            </span>
          </h2>
          <RoutineManagerView
            routines={household.routines}
            currentUid={user.uid}
            onAdd={addRoutine}
            onUpdate={updateRoutine}
            onReorder={reorderRoutine}
            onMove={moveRoutine}
            onDelete={deleteRoutine}
          />
        </section>
      )}

      {preferences}
    </div>
  );
};
