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

export function useRhythmLog() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');

  const [data, setData] = useState<RhythmLogData>(() => loadData(STORAGE_KEY));
  const [todayDate, setTodayDate] = useState<string>(() => getLocalDateString());
  const [activeDate, setActiveDate] = useState<string>(() => getLocalDateString());
  const [rolloverNotice, setRolloverNotice] = useState<string | null>(null);

  const skipNextCloudWriteRef = useRef(false);
  const lastSyncedJsonRef = useRef<string>('');
  const syncTimerRef = useRef<number | null>(null);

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

      setUser(nextUser);
      setAuthError(null);

      if (!nextUser || !db) {
        skipNextCloudWriteRef.current = true;
        setData(loadData(STORAGE_KEY));
        setSyncStatus('local');
        setAuthLoading(false);
        return;
      }

      // Immediately hydrate from user's local cache while Firestore connects
      const userCacheKey = `${STORAGE_KEY}_${nextUser.uid}`;
      const cached = loadData(userCacheKey);
      skipNextCloudWriteRef.current = true;
      setData(cached);
      setSyncStatus('syncing');

      const userDocRef = doc(db, 'users', nextUser.uid);
      unsubscribeSnapshot = onSnapshot(
        userDocRef,
        (snapshot) => {
          setAuthLoading(false);

          if (snapshot.exists()) {
            const remote = normalizeData(snapshot.data() as Partial<RhythmLogData>);
            const remoteJson = JSON.stringify(remote);
            if (remoteJson !== lastSyncedJsonRef.current) {
              lastSyncedJsonRef.current = remoteJson;
              skipNextCloudWriteRef.current = true;
              setData(remote);
              saveData(remote, userCacheKey);
            }
            setSyncStatus('synced');
          } else {
            // First sign-in: migrate local guest logs if present
            const guestData = loadData(STORAGE_KEY);
            const hasGuestLogs = Object.keys(guestData.dailyLogs).length > 0;
            const initialData = hasGuestLogs ? guestData : cached;
            lastSyncedJsonRef.current = JSON.stringify(initialData);
            skipNextCloudWriteRef.current = true;
            setData(initialData);
            saveData(initialData, userCacheKey);

            setDoc(userDocRef, {
              ...initialData,
              email: nextUser.email ?? null,
              updatedAt: serverTimestamp(),
            })
              .then(() => setSyncStatus('synced'))
              .catch(() => setSyncStatus('error'));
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

    if (!user || !db) {
      return;
    }

    if (skipNextCloudWriteRef.current) {
      skipNextCloudWriteRef.current = false;
      return;
    }

    const serialized = JSON.stringify(data);
    if (serialized === lastSyncedJsonRef.current) {
      return;
    }

    setSyncStatus('syncing');
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }

    const activeDb = db;
    const uid = user.uid;
    const email = user.email ?? null;

    syncTimerRef.current = window.setTimeout(() => {
      const userDocRef = doc(activeDb, 'users', uid);
      lastSyncedJsonRef.current = serialized;
      setDoc(userDocRef, {
        ...data,
        email,
        updatedAt: serverTimestamp(),
      })
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('error'));
    }, 600);

    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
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
    []
  );

  const bulkUpdateEntries = useCallback(
    (date: string, hourSlots: string[], patch: Partial<HourlyEntry>) => {
      if (hourSlots.length === 0) return;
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
    []
  );

  const updateRetrospection = useCallback(
    (date: string, patch: Partial<DailyRetrospection>) => {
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
    []
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const addCustomCategory = useCallback((rawName: string, colorKey?: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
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
  }, []);

  const renameCategory = useCallback((oldName: string, newName: string) => {
    setData((prev) => renameCategoryInData(prev, oldName, newName));
  }, []);

  const updateCategoryColor = useCallback((name: string, colorKey: string) => {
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
  }, []);

  const removeCustomCategory = useCallback((name: string) => {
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
  }, []);

  const importData = useCallback((nextData: RhythmLogData) => {
    setData(nextData);
  }, []);

  const loadSample = useCallback(() => {
    setData(generateSampleData(getLocalDateString()));
  }, []);

  const clearAllData = useCallback(() => {
    setData({
      settings: {
        ...DEFAULT_SETTINGS,
        categories: [...DEFAULT_SETTINGS.categories],
      },
      dailyLogs: {},
    });
  }, []);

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
