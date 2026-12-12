import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  type AppSettings,
  type DailyLog,
  type DailyRetrospection,
  DEFAULT_SETTINGS,
  type HourlyEntry,
  type RhythmLogData,
} from '../types/log';
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
} from '../lib/firebase';
import { getLocalDateString } from '../utils/date';
import {
  clearCachedToken,
  fetchGoogleCalendarEventsForDate,
  mapCalendarEventsToSlotPlans,
} from '../utils/googleCalendar';
import { generateSampleData } from '../utils/sampleData';
import {
  loadData,
  normalizeData,
  renameCategoryInData,
  saveData,
  STORAGE_KEY,
  syncLogSlots,
} from '../utils/storage';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value
      .map((item) => (item === undefined ? 'null' : stableStringify(item)))
      .join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((k) => record[k] !== undefined)
    .sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${stableStringify(record[k])}`)
    .join(',')}}`;
}

export function useRhythmLog() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');

  const [data, setData] = useState<RhythmLogData>(() => loadData(STORAGE_KEY));
  const [todayDate, setTodayDate] = useState<string>(() => getLocalDateString());
  const [activeDate, setActiveDate] = useState<string>(() => getLocalDateString());
  const [rolloverNotice, setRolloverNotice] = useState<string | null>(null);
  const [calendarSyncing, setCalendarSyncing] = useState(false);
  const [calendarSyncNotice, setCalendarSyncNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const hasLoadedRemoteRef = useRef(false);
  const lastSyncedJsonRef = useRef<string>('');
  const syncTimerRef = useRef<number | null>(null);
  const inFlightWritesRef = useRef(0);
  const hasPendingLocalChangeRef = useRef(false);
  const lastLocalEditAtRef = useRef(0);

  const markLocalEdit = useCallback(() => {
    hasPendingLocalChangeRef.current = true;
    lastLocalEditAtRef.current = Date.now();
  }, []);

  // Listen to Firebase Auth state and sync with Firestore
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      return;
    }

    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (nextUser) => {
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      inFlightWritesRef.current = 0;
      hasLoadedRemoteRef.current = false;
      hasPendingLocalChangeRef.current = false;
      lastLocalEditAtRef.current = 0;
      lastSyncedJsonRef.current = '';

      setUser(nextUser);
      setAuthError(null);

      if (!nextUser || !db) {
        setData(loadData(STORAGE_KEY));
        setSyncStatus('local');
        setAuthLoading(false);
        return;
      }

      // Immediately hydrate from user's local cache while Firestore connects
      const userCacheKey = `${STORAGE_KEY}_${nextUser.uid}`;
      const cached = loadData(userCacheKey);
      setData(cached);
      setSyncStatus('syncing');

      const userDocRef = doc(db, 'users', nextUser.uid);
      unsubscribeSnapshot = onSnapshot(
        userDocRef,
        (snapshot) => {
          setAuthLoading(false);

          if (!hasLoadedRemoteRef.current) {
            hasLoadedRemoteRef.current = true;
            if (snapshot.exists()) {
              const remote = normalizeData(
                snapshot.data() as Partial<RhythmLogData>
              );
              const remoteJson = stableStringify(remote);
              lastSyncedJsonRef.current = remoteJson;
              setData(remote);
              saveData(remote, userCacheKey);
              setSyncStatus('synced');
            } else {
              // First sign-in: migrate local guest logs if present
              const guestData = loadData(STORAGE_KEY);
              const hasGuestLogs = Object.keys(guestData.dailyLogs).length > 0;
              const initialData = hasGuestLogs ? guestData : cached;
              const initialJson = stableStringify(initialData);
              lastSyncedJsonRef.current = initialJson;
              setData(initialData);
              saveData(initialData, userCacheKey);

              inFlightWritesRef.current += 1;
              setDoc(userDocRef, {
                ...initialData,
                email: nextUser.email ?? null,
                updatedAt: serverTimestamp(),
              })
                .then(() => {
                  inFlightWritesRef.current = Math.max(
                    0,
                    inFlightWritesRef.current - 1
                  );
                  if (
                    inFlightWritesRef.current === 0 &&
                    syncTimerRef.current === null
                  ) {
                    setSyncStatus('synced');
                  }
                })
                .catch(() => {
                  inFlightWritesRef.current = Math.max(
                    0,
                    inFlightWritesRef.current - 1
                  );
                  if (lastSyncedJsonRef.current === initialJson) {
                    lastSyncedJsonRef.current = '';
                  }
                  if (
                    inFlightWritesRef.current === 0 &&
                    syncTimerRef.current === null
                  ) {
                    setSyncStatus('error');
                  }
                });
            }
            return;
          }

          // Ignore local latency-compensated snapshots or any snapshot arriving
          // while local edits are queued, in flight, or recently typed so typing is never clobbered.
          if (
            snapshot.metadata.hasPendingWrites ||
            hasPendingLocalChangeRef.current ||
            syncTimerRef.current !== null ||
            inFlightWritesRef.current > 0 ||
            Date.now() - lastLocalEditAtRef.current < 3000
          ) {
            return;
          }

          if (snapshot.exists()) {
            const remote = normalizeData(
              snapshot.data() as Partial<RhythmLogData>
            );
            const remoteJson = stableStringify(remote);
            if (remoteJson !== lastSyncedJsonRef.current) {
              lastSyncedJsonRef.current = remoteJson;
              setData(remote);
              saveData(remote, userCacheKey);
            }
            setSyncStatus('synced');
          }
        },
        () => {
          setAuthLoading(false);
          setSyncStatus('error');
        }
      );
    });

    return () => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();
      unsubscribeAuth();
    };
  }, []);

  // Persist to localStorage and debounce Firestore writes on local edits
  useEffect(() => {
    const storageKey = user ? `${STORAGE_KEY}_${user.uid}` : STORAGE_KEY;
    saveData(data, storageKey);

    if (!user || !db || !hasLoadedRemoteRef.current) {
      return;
    }

    const serialized = stableStringify(data);
    if (serialized === lastSyncedJsonRef.current) {
      if (inFlightWritesRef.current === 0 && syncTimerRef.current === null) {
        hasPendingLocalChangeRef.current = false;
      }
      return;
    }

    hasPendingLocalChangeRef.current = true;
    setSyncStatus('syncing');
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    const activeDb = db;
    const uid = user.uid;
    const email = user.email ?? null;

    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      const userDocRef = doc(activeDb, 'users', uid);
      const prevSyncedJson = lastSyncedJsonRef.current;
      lastSyncedJsonRef.current = serialized;
      inFlightWritesRef.current += 1;

      setDoc(userDocRef, {
        ...data,
        email,
        updatedAt: serverTimestamp(),
      })
        .then(() => {
          inFlightWritesRef.current = Math.max(0, inFlightWritesRef.current - 1);
          if (inFlightWritesRef.current === 0 && syncTimerRef.current === null) {
            hasPendingLocalChangeRef.current = false;
            setSyncStatus('synced');
          }
        })
        .catch(() => {
          inFlightWritesRef.current = Math.max(0, inFlightWritesRef.current - 1);
          if (lastSyncedJsonRef.current === serialized) {
            lastSyncedJsonRef.current = prevSyncedJson;
          }
          if (inFlightWritesRef.current === 0 && syncTimerRef.current === null) {
            hasPendingLocalChangeRef.current = false;
            setSyncStatus('error');
          }
        });
    }, 600);

    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
  }, [data, user]);

  // Apply theme class to <html>
  const themeMode = data.settings.theme ?? 'system';
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isDark =
        themeMode === 'dark' || (themeMode === 'system' && media.matches);
      root.classList.toggle('dark', isDark);
    };

    applyTheme();
    if (themeMode === 'system') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [themeMode]);

  // Automatic midnight / new-day rollover
  useEffect(() => {
    const checkDateRollover = () => {
      const currentLocal = getLocalDateString();
      if (currentLocal !== todayDate) {
        const previousToday = todayDate;
        setTodayDate(currentLocal);
        setActiveDate((prevActive) =>
          prevActive === previousToday ? currentLocal : prevActive
        );
        setRolloverNotice(
          `New day started (${currentLocal}). Yesterday's log is archived in History.`
        );
      }
    };

    const interval = window.setInterval(checkDateRollover, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDateRollover();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [todayDate]);

  const signInWithGoogle = useCallback(async () => {
    if (!auth || !googleProvider) {
      setAuthError('Firebase is not configured yet.');
      return;
    }
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, googleProvider);
      } else if (code !== 'auth/popup-closed-by-user') {
        setAuthError(
          err instanceof Error ? err.message : 'Google sign-in failed.'
        );
      }
    }
  }, []);

  const signOutUser = useCallback(async () => {
    clearCachedToken();
    if (!auth) return;
    await signOut(auth);
  }, []);

  const getLogForDate = useCallback(
    (date: string): DailyLog => {
      return syncLogSlots(
        data.dailyLogs[date],
        data.settings.activeStartHour,
        data.settings.activeEndHour
      );
    },
    [data.dailyLogs, data.settings.activeStartHour, data.settings.activeEndHour]
  );

  const updateEntry = useCallback(
    (date: string, hourSlot: string, patch: Partial<HourlyEntry>) => {
      markLocalEdit();
      setData((prev) => {
        const currentLog = syncLogSlots(
          prev.dailyLogs[date],
          prev.settings.activeStartHour,
          prev.settings.activeEndHour
        );
        const nextEntries = currentLog.entries.map((entry) =>
          entry.hourSlot === hourSlot ? { ...entry, ...patch } : entry
        );
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...currentLog,
              entries: nextEntries,
            },
          },
        };
      });
    },
    [markLocalEdit]
  );

  const bulkUpdateEntries = useCallback(
    (date: string, hourSlots: string[], patch: Partial<HourlyEntry>) => {
      if (hourSlots.length === 0) return;
      markLocalEdit();
      const slotSet = new Set(hourSlots);
      setData((prev) => {
        const currentLog = syncLogSlots(
          prev.dailyLogs[date],
          prev.settings.activeStartHour,
          prev.settings.activeEndHour
        );
        const nextEntries = currentLog.entries.map((entry) =>
          slotSet.has(entry.hourSlot) ? { ...entry, ...patch } : entry
        );
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...currentLog,
              entries: nextEntries,
            },
          },
        };
      });
    },
    [markLocalEdit]
  );

  const updateRetrospection = useCallback(
    (date: string, patch: Partial<DailyRetrospection>) => {
      markLocalEdit();
      setData((prev) => {
        const currentLog = syncLogSlots(
          prev.dailyLogs[date],
          prev.settings.activeStartHour,
          prev.settings.activeEndHour
        );
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...currentLog,
              retrospection: {
                ...currentLog.retrospection,
                ...patch,
              },
            },
          },
        };
      });
    },
    [markLocalEdit]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      markLocalEdit();
      setData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
        },
      }));
    },
    [markLocalEdit]
  );

  const addCustomCategory = useCallback(
    (rawName: string, colorKey?: string) => {
      const trimmed = rawName.trim();
      if (!trimmed) return;
      markLocalEdit();
      setData((prev) => {
        if (
          prev.settings.categories.some(
            (c) => c.toLowerCase() === trimmed.toLowerCase()
          )
        ) {
          return prev;
        }
        const nextColors =
          colorKey && colorKey.trim()
            ? { ...(prev.settings.categoryColors ?? {}), [trimmed]: colorKey }
            : prev.settings.categoryColors;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            categories: [...prev.settings.categories, trimmed],
            ...(nextColors ? { categoryColors: nextColors } : {}),
          },
        };
      });
    },
    [markLocalEdit]
  );

  const renameCategory = useCallback(
    (oldName: string, newName: string) => {
      markLocalEdit();
      setData((prev) => renameCategoryInData(prev, oldName, newName));
    },
    [markLocalEdit]
  );

  const updateCategoryColor = useCallback(
    (name: string, colorKey: string) => {
      markLocalEdit();
      setData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          categoryColors: {
            ...(prev.settings.categoryColors ?? {}),
            [name]: colorKey,
          },
        },
      }));
    },
    [markLocalEdit]
  );

  const removeCustomCategory = useCallback(
    (name: string) => {
      markLocalEdit();
      setData((prev) => {
        if (prev.settings.categories.length <= 1) return prev;
        const nextColors = prev.settings.categoryColors
          ? { ...prev.settings.categoryColors }
          : undefined;
        if (nextColors) {
          delete nextColors[name];
        }
        return {
          ...prev,
          settings: {
            ...prev.settings,
            categories: prev.settings.categories.filter((c) => c !== name),
            ...(nextColors ? { categoryColors: nextColors } : {}),
          },
        };
      });
    },
    [markLocalEdit]
  );

  const syncGoogleCalendar = useCallback(
    async (date: string) => {
      setCalendarSyncing(true);
      setCalendarSyncNotice(null);
      try {
        const events = await fetchGoogleCalendarEventsForDate(date);
        markLocalEdit();
        setData((prev) => {
          const currentLog = syncLogSlots(
            prev.dailyLogs[date],
            prev.settings.activeStartHour,
            prev.settings.activeEndHour
          );
          const slotPlans = mapCalendarEventsToSlotPlans(
            events,
            currentLog.entries.map((e) => e.hourSlot),
            date
          );
          const nextEntries = currentLog.entries.map((entry) => {
            const nextPlanned = slotPlans[entry.hourSlot] ?? '';
            if (nextPlanned) {
              return { ...entry, planned: nextPlanned };
            }
            const rest = { ...entry };
            delete rest.planned;
            return rest;
          });
          return {
            ...prev,
            dailyLogs: {
              ...prev.dailyLogs,
              [date]: {
                ...currentLog,
                entries: nextEntries,
              },
            },
          };
        });
        setCalendarSyncNotice({
          type: 'success',
          message:
            events.length > 0
              ? `Synced ${events.length} Google Calendar event${events.length === 1 ? '' : 's'} for ${date}.`
              : `No timed Google Calendar events found for ${date}.`,
        });
      } catch (err) {
        const code = (err as { code?: string })?.code ?? '';
        if (code !== 'auth/popup-closed-by-user') {
          setCalendarSyncNotice({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'Failed to sync Google Calendar.',
          });
        }
      } finally {
        setCalendarSyncing(false);
      }
    },
    [markLocalEdit]
  );

  const importData = useCallback(
    (nextData: RhythmLogData) => {
      markLocalEdit();
      setData(nextData);
    },
    [markLocalEdit]
  );

  const loadSample = useCallback(() => {
    markLocalEdit();
    setData(generateSampleData(getLocalDateString()));
  }, [markLocalEdit]);

  const clearAllData = useCallback(() => {
    markLocalEdit();
    setData({
      settings: {
        ...DEFAULT_SETTINGS,
        categories: [...DEFAULT_SETTINGS.categories],
      },
      dailyLogs: {},
    });
  }, [markLocalEdit]);

  return {
    data,
    user,
    authLoading,
    authError,
    syncStatus,
    isFirebaseConfigured,
    signInWithGoogle,
    signOutUser,
    dismissAuthError: () => setAuthError(null),
    todayDate,
    activeDate,
    setActiveDate,
    rolloverNotice,
    dismissRolloverNotice: () => setRolloverNotice(null),
    calendarSyncing,
    calendarSyncNotice,
    dismissCalendarNotice: () => setCalendarSyncNotice(null),
    syncGoogleCalendar,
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
  };
}
