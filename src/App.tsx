import { useMemo, useState } from 'react';
import {
  Clock,
  BarChart3,
  Settings,
  Sparkles,
  X,
  Sun,
  Moon,
  Loader2,
} from 'lucide-react';
import type { AppView } from './types/log';
import { useRhythmLog } from './hooks/useRhythmLog';
import { shiftDate } from './utils/date';
import { computeFocusStreak } from './utils/metrics';
import { getActivityPicks } from './utils/quickPicks';
import { DailyLogView } from './components/DailyLogView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { SettingsModal } from './components/SettingsModal';
import { AccountMenu } from './components/AccountMenu';
import { SignInScreen } from './components/SignInScreen';
import { BrandLogo } from './components/BrandLogo';
import { WhatsNewBanner } from './components/WhatsNewBanner';
import { useHousehold } from './hooks/useHousehold';
import { LightLogView } from './components/light/LightLogView';
import { LightSettingsSection } from './components/light/LightSettingsSection';
import { DailyRoutineStrip } from './components/routines/DailyRoutineStrip';

export function App() {
  const {
    data,
    user,
    authLoading,
    authError,
    syncStatus,
    isFirebaseConfigured,
    signInWithGoogle,
    signOutUser,
    dismissAuthError,
    todayDate,
    activeDate,
    setActiveDate,
    rolloverNotice,
    dismissRolloverNotice,
    getLogForDate,
    updateEntry,
    bulkUpdateEntries,
    updateRetrospection,
    updateSettings,
    addCustomCategory,
    renameCategory,
    updateCategoryColor,
    removeCustomCategory,
    importData,
    loadSample,
    clearAllData,
    setAnchorLog,
    setLeakAnswer,
    updateLightSettings,
  } = useRhythmLog();

  const householdCtl = useHousehold(user);
  const [view, setView] = useState<AppView>('log');

  const activeLog = getLogForDate(activeDate);
  const yesterdayDate = shiftDate(todayDate, -1);
  const yesterdaysAdjustment =
    data.dailyLogs[yesterdayDate]?.retrospection?.tomorrowsAdjustment?.trim() ??
    '';

  const focusStreak = useMemo(
    () =>
      computeFocusStreak(
        data.dailyLogs,
        data.settings.targetFocusHours,
        todayDate
      ),
    [data.dailyLogs, data.settings.targetFocusHours, todayDate]
  );

  const pickActivities = useMemo(
    () => (hourSlot: string) =>
      getActivityPicks(
        data.dailyLogs,
        activeDate,
        hourSlot,
        data.settings.categories
      ),
    [data.dailyLogs, activeDate, data.settings.categories]
  );

  const isDarkActive =
    data.settings.theme === 'dark' ||
    (data.settings.theme !== 'light' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => {
    updateSettings({ theme: isDarkActive ? 'light' : 'dark' });
  };

  if (isFirebaseConfigured && authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600 dark:bg-slate-950 dark:text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" />
        <p className="text-xs font-medium">Loading your Daily Pal…</p>
      </div>
    );
  }

  if (isFirebaseConfigured && !user) {
    return (
      <SignInScreen
        isDarkActive={isDarkActive}
        onToggleTheme={toggleTheme}
        onSignIn={signInWithGoogle}
        authError={authError}
        onDismissError={dismissAuthError}
      />
    );
  }

  const navItems: {
    id: AppView;
    label: string;
    shortLabel: string;
    icon: typeof Clock;
  }[] = [
    { id: 'log', label: 'Log', shortLabel: 'Log', icon: Clock },
    {
      id: 'analytics',
      label: 'Analytics',
      shortLabel: 'Analytics',
      icon: BarChart3,
    },
    {
      id: 'settings',
      label: 'Settings',
      shortLabel: 'Settings',
      icon: Settings,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="h-8 w-8 shrink-0 rounded-lg shadow-xs" />
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Daily Pal
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Daily Habit &amp; Time Retrospection
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-800/80 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      active
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <AccountMenu
              user={user}
              authLoading={authLoading}
              syncStatus={syncStatus}
              isConfigured={isFirebaseConfigured}
              onSignIn={signInWithGoogle}
              onSignOut={signOutUser}
            />
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              title={isDarkActive ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle color theme"
            >
              {isDarkActive ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 md:pb-6">
        {authError && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            <span>{authError}</span>
            <button
              type="button"
              onClick={dismissAuthError}
              className="rounded p-0.5 hover:bg-rose-100 dark:hover:bg-rose-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {rolloverNotice && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-medium text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              {rolloverNotice}
            </span>
            <button
              type="button"
              onClick={dismissRolloverNotice}
              className="rounded p-0.5 hover:bg-blue-100 dark:hover:bg-blue-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {view === 'log' && data.settings.light.logMode === 'light' && (
          <>
            <WhatsNewBanner />
            <LightLogView
              key={activeDate}
              date={activeDate}
              todayDate={todayDate}
              light={data.settings.light}
              day={data.dailyLogs[activeDate]?.light}
              onChangeDate={setActiveDate}
              onSetAnchor={(id, log) => setAnchorLog(activeDate, id, log)}
              onSetLeak={(id, slot, answer) =>
                setLeakAnswer(activeDate, id, slot, answer)
              }
              onSwitchMode={(mode) => updateLightSettings({ logMode: mode })}
              onOpenSettings={() => setView('settings')}
              routines={
                householdCtl.household && user ? (
                  <DailyRoutineStrip
                    household={householdCtl.household}
                    currentUid={user.uid}
                    date={activeDate}
                    onSetStatus={(date, routineId, status) =>
                      void householdCtl.setCheckInStatus(date, routineId, status)
                    }
                  />
                ) : null
              }
            />
          </>
        )}

        {view === 'log' && data.settings.light.logMode === 'audit' && (
          <>
            <WhatsNewBanner />
            <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
              <span className="text-slate-600 dark:text-slate-300">
                Audit day: logging hour by hour.
              </span>
              <button
                type="button"
                onClick={() => updateLightSettings({ logMode: 'light' })}
                className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Back to light mode
              </button>
            </div>
            <DailyLogView
            activeDate={activeDate}
            todayDate={todayDate}
            log={activeLog}
            settings={data.settings}
            focusStreak={focusStreak}
            yesterdaysAdjustment={yesterdaysAdjustment}
            onChangeDate={setActiveDate}
            onUpdateTargetFocus={(hours) =>
              updateSettings({ targetFocusHours: hours })
            }
            onUpdateEntry={(hourSlot, patch) =>
              updateEntry(activeDate, hourSlot, patch)
            }
            onBulkUpdateEntries={(hourSlots, patch) =>
              bulkUpdateEntries(activeDate, hourSlots, patch)
            }
            onUpdateRetrospection={(patch) =>
              updateRetrospection(activeDate, patch)
            }
            onAddCategory={addCustomCategory}
            onManageCategories={() => setView('settings')}
            getActivityPicks={pickActivities}
            household={householdCtl.household}
            currentUid={user?.uid}
            onSetRoutineStatus={(date, routineId, status) =>
              void householdCtl.setCheckInStatus(date, routineId, status)
            }
            />
          </>
        )}

        {view === 'analytics' && (
          <AnalyticsView
            data={data}
            user={user}
            householdCtl={householdCtl}
            onJumpToDate={(date) => {
              setActiveDate(date);
              setView('log');
            }}
            onImportData={importData}
            onLoadSample={loadSample}
            todayDate={todayDate}
            onUpdateLight={updateLightSettings}
          />
        )}

        {view === 'settings' && (
          <SettingsView
            user={user}
            householdCtl={householdCtl}
            lightSettings={
              <LightSettingsSection
                light={data.settings.light}
                onUpdate={updateLightSettings}
              />
            }
            preferences={
              <SettingsModal
                open
                inline
                settings={data.settings}
                onClose={() => setView('log')}
                onUpdateSettings={updateSettings}
                onAddCategory={addCustomCategory}
                onRenameCategory={renameCategory}
                onUpdateCategoryColor={updateCategoryColor}
                onRemoveCategory={removeCustomCategory}
                onLoadSample={loadSample}
                onClearAll={clearAllData}
              />
            }
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
      >
        <div className="grid grid-cols-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
