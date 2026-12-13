import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { BarChart3, BarChart2, CalendarRange, Feather, History } from 'lucide-react';
import type { useHousehold } from '../hooks/useHousehold';
import type { LightSettings, RhythmLogData } from '../types/log';
import {
  getOrderedMembers,
  householdViewFor,
} from '../utils/routinesMetrics';
import { HistoryView } from './HistoryView';
import { MonthlyView } from './MonthlyView';
import { HouseholdDashboardView } from './routines/HouseholdDashboardView';
import { WeeklyGridView } from './routines/WeeklyGridView';
import { LightWeekView } from './light/LightWeekView';

type AnalyticsTab = 'light' | 'monthly' | 'history' | 'week' | 'routines';

interface AnalyticsViewProps {
  data: RhythmLogData;
  user: User | null;
  householdCtl: ReturnType<typeof useHousehold>;
  onJumpToDate: (date: string) => void;
  onImportData: (data: RhythmLogData) => void;
  onLoadSample: () => void;
  todayDate: string;
  onUpdateLight: (patch: Partial<LightSettings>) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  data,
  user,
  householdCtl,
  onJumpToDate,
  onImportData,
  onLoadSample,
  todayDate,
  onUpdateLight,
}) => {
  const [tab, setTab] = useState<AnalyticsTab>('light');
  const { household, setCheckInStatus } = householdCtl;
  const visible = household && user ? householdViewFor(household, user.uid) : null;
  const members = visible && user ? getOrderedMembers(visible, user.uid) : [];

  const tabs: { id: AnalyticsTab; label: string; icon: typeof History }[] = [
    { id: 'light', label: 'This week', icon: Feather },
    { id: 'monthly', label: 'Hourly monthly', icon: BarChart3 },
    { id: 'history', label: 'History', icon: History },
    ...(visible
      ? [
          { id: 'week' as const, label: 'Routines week', icon: CalendarRange },
          { id: 'routines' as const, label: 'Routine stats', icon: BarChart2 },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Analytics views"
        className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-800/80"
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'light' && (
        <LightWeekView
          dailyLogs={data.dailyLogs}
          light={data.settings.light}
          todayDate={todayDate}
          onUpdateLight={onUpdateLight}
        />
      )}

      {tab === 'monthly' && <MonthlyView data={data} onLoadSample={onLoadSample} />}

      {tab === 'history' && (
        <HistoryView
          data={data}
          onJumpToDate={onJumpToDate}
          onImportData={onImportData}
          onLoadSample={onLoadSample}
        />
      )}

      {tab === 'week' && visible && user && (
        <WeeklyGridView
          household={visible}
          members={members}
          currentUid={user.uid}
          onSetStatus={(date, routineId, status, uid) =>
            void setCheckInStatus(date, routineId, status, uid)
          }
        />
      )}

      {tab === 'routines' && visible && (
        <HouseholdDashboardView household={visible} members={members} />
      )}
    </div>
  );
};
