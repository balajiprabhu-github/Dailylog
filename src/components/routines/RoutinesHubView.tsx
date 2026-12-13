import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckSquare,
  CalendarRange,
  BarChart2,
  ListChecks,
  Copy,
  Check,
  Users,
  LogOut,
  Loader2,
} from 'lucide-react';
import type { useHousehold } from '../../hooks/useHousehold';
import { getOrderedMembers } from '../../utils/routinesMetrics';
import { HouseholdSetupCard } from './HouseholdSetupCard';
import { TodayCheckInView } from './TodayCheckInView';
import { WeeklyGridView } from './WeeklyGridView';
import { RoutineManagerView } from './RoutineManagerView';
import { HouseholdDashboardView } from './HouseholdDashboardView';

interface RoutinesHubViewProps {
  user: User | null;
  householdCtl: ReturnType<typeof useHousehold>;
}

type RoutinesSubTab = 'today' | 'weekly' | 'dashboard' | 'manage';

export const RoutinesHubView: React.FC<RoutinesHubViewProps> = ({
  user,
  householdCtl,
}) => {
  const {
    household,
    loading,
    error,
    createHousehold,
    joinHousehold,
    leaveHousehold,
    setCheckInStatus,
    addRoutine,
    updateRoutine,
    reorderRoutine,
    moveRoutine,
    deleteRoutine,
  } = householdCtl;

  const [subTab, setSubTab] = useState<RoutinesSubTab>('today');
  const [copiedCode, setCopiedCode] = useState(false);

  if (!user) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Sign in with Google to use Partner Routines &amp; real-time household
        sync.
      </div>
    );
  }

  if (loading && !household) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-14 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
        <span>Loading household…</span>
      </div>
    );
  }

  if (!household) {
    return (
      <HouseholdSetupCard
        loading={loading}
        error={error}
        onCreate={createHousehold}
        onJoin={joinHousehold}
      />
    );
  }

  const members = getOrderedMembers(household, user.uid);

  const copyInviteCode = async () => {
    await navigator.clipboard.writeText(household.inviteCode);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const tabs: { id: RoutinesSubTab; label: string; icon: typeof CheckSquare }[] =
    [
      { id: 'today', label: 'Today Check-in', icon: CheckSquare },
      { id: 'weekly', label: 'Weekly Grid', icon: CalendarRange },
      { id: 'dashboard', label: 'Dashboard', icon: BarChart2 },
      { id: 'manage', label: 'Routines', icon: ListChecks },
    ];

  return (
    <div className="space-y-5">
      {/* Household Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {household.name}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {members.map((m) => (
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
          </div>

          <button
            type="button"
            onClick={() => void copyInviteCode()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-blue-300 bg-blue-50/70 px-2.5 py-1 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
            title="Share this code with your partner to join"
          >
            <span>Invite:</span>
            <span className="font-mono tracking-wider">
              {household.inviteCode}
            </span>
            {copiedCode ? (
              <Check className="h-3 w-3 text-emerald-600" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-800/80">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void leaveHousehold()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            title="Leave household"
          >
            <LogOut className="h-3 w-3" />
            Leave
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </div>
      )}

      {subTab === 'today' && (
        <TodayCheckInView
          household={household}
          members={members}
          currentUid={user.uid}
          onSetStatus={(date, routineId, status, uid) =>
            void setCheckInStatus(date, routineId, status, uid)
          }
        />
      )}

      {subTab === 'weekly' && (
        <WeeklyGridView
          household={household}
          members={members}
          currentUid={user.uid}
          onSetStatus={(date, routineId, status, uid) =>
            void setCheckInStatus(date, routineId, status, uid)
          }
        />
      )}

      {subTab === 'dashboard' && (
        <HouseholdDashboardView household={household} members={members} />
      )}

      {subTab === 'manage' && (
        <RoutineManagerView
          routines={household.routines}
          onAdd={addRoutine}
          onUpdate={updateRoutine}
          onReorder={reorderRoutine}
          onMove={moveRoutine}
          onDelete={deleteRoutine}
        />
      )}
    </div>
  );
};
