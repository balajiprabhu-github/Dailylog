import { useCallback, useEffect, useState } from 'react';
import {
  type AppSettings,
  type DailyLog,
  type DailyRetrospection,
  DEFAULT_SETTINGS,
  type HourlyEntry,
  type RhythmLogData,
} from '../types/log';
import { getLocalDateString } from '../utils/date';
import { generateSampleData } from '../utils/sampleData';
import {
  loadData,
  saveData,
  syncLogSlots,
} from '../utils/storage';

export function useRhythmLog() {
  const [data, setData] = useState<RhythmLogData>(() => loadData());
  const [todayDate, setTodayDate] = useState<string>(() => getLocalDateString());
  const [activeDate, setActiveDate] = useState<string>(() => getLocalDateString());
  const [rolloverNotice, setRolloverNotice] = useState<string | null>(null);

  // Persist to localStorage whenever data changes
  useEffect(() => {
    saveData(data);
  }, [data]);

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

  const addCustomCategory = useCallback((rawName: string) => {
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
      return {
        ...prev,
        settings: {
          ...prev.settings,
          categories: [...prev.settings.categories, trimmed],
        },
      };
    });
  }, []);

  const removeCustomCategory = useCallback((name: string) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        categories: prev.settings.categories.filter((c) => c !== name),
      },
    }));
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
    todayDate,
    activeDate,
    setActiveDate,
    rolloverNotice,
    dismissRolloverNotice: () => setRolloverNotice(null),
    getLogForDate,
    updateEntry,
    updateRetrospection,
    updateSettings,
    addCustomCategory,
    removeCustomCategory,
    importData,
    loadSample,
    clearAllData,
  };
}
