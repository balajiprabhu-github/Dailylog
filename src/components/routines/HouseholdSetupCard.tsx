import React, { useState } from 'react';
import { Users, KeyRound, Plus, Sparkles } from 'lucide-react';

interface HouseholdSetupCardProps {
  loading: boolean;
  error: string | null;
  onCreate: (name: string) => Promise<void>;
  onJoin: (code: string) => Promise<void>;
}

export const HouseholdSetupCard: React.FC<HouseholdSetupCardProps> = ({
  loading,
  error,
  onCreate,
  onJoin,
}) => {
  const [householdName, setHouseholdName] = useState('Balaji & Keerthi');
  const [inviteCode, setInviteCode] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreate(householdName);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    await onJoin(inviteCode);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
          <Users className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
          Share routines with your partner
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Track shared household &amp; personal habits together in real time.
          Create a household to get an invite code, or join your partner&apos;s
          household.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 text-left sm:grid-cols-2">
          {/* Create Household */}
          <form
            onSubmit={handleCreate}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Start New Household
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Pre-loaded with 11 starter routines (Wake up @ 4:30 am, Cooking,
                Parenting, Bed @ 9 pm, etc.).
              </p>
              <input
                type="text"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                placeholder="Household name"
                className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Household
            </button>
          </form>

          {/* Join Household */}
          <form
            onSubmit={handleJoin}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <KeyRound className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Join Partner&apos;s Household
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Ask your partner for their 6-character invite code shown at the
                top of their Routines tab.
              </p>
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="e.g. BK4829"
                maxLength={8}
                className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-slate-800 focus:border-emerald-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !inviteCode.trim()}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-600 bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              Join with Code
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
