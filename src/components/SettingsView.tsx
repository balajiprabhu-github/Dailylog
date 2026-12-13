import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  ListChecks,
  LogOut,
  Users,
} from 'lucide-react';
import type { useHousehold } from '../hooks/useHousehold';
import { getOrderedMembers } from '../utils/routinesMetrics';
import { HouseholdSetupCard } from './routines/HouseholdSetupCard';
import { RoutineManagerView } from './routines/RoutineManagerView';

interface SettingsViewProps {
  user: User | null;
  householdCtl: ReturnType<typeof useHousehold>;
  /** The preferences panel (appearance, hours, categories, data). */
  preferences: React.ReactNode;
  /** Light-mode setup (anchors, leaks, reasons). */
  lightSettings?: React.ReactNode;
}

const cardClass =
  'rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900';
const headingClass =
  'flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100';

/** Everything that is set up rather than logged: household, routines, preferences. */
export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  householdCtl,
  preferences,
  lightSettings,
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
      {lightSettings}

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
