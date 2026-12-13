import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import {
  createStarterRoutines,
  normalizeCheckStatus,
  type HouseholdData,
  type HouseholdMember,
  type RoutineCategory,
  type RoutineCheckStatus,
  type RoutineItem,
  type RoutineSharing,
  type RoutineTimeOfDay,
} from '../types/routines';
import {
  canSetRoutineStatus,
  getCheckInTargets,
} from '../utils/routinesMetrics';

const HOUSEHOLD_CACHE_PREFIX = 'dailypal_household_v1_';

function loadCachedHousehold(uid: string | undefined): HouseholdData | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`${HOUSEHOLD_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as HouseholdData;
  } catch {
    return null;
  }
}

function saveCachedHousehold(uid: string | undefined, data: HouseholdData | null): void {
  if (!uid) return;
  try {
    if (data) {
      localStorage.setItem(`${HOUSEHOLD_CACHE_PREFIX}${uid}`, JSON.stringify(data));
    } else {
      localStorage.removeItem(`${HOUSEHOLD_CACHE_PREFIX}${uid}`);
    }
  } catch {
    // Ignore storage quota errors
  }
}

const MEMBER_COLORS = ['#2563EB', '#10B981', '#8B5CF6', '#F59E0B'];

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function buildMemberFromUser(user: User, index: number): HouseholdMember {
  return {
    uid: user.uid,
    name:
      user.displayName?.split(' ')[0] ||
      user.email?.split('@')[0] ||
      'Partner',
    email: user.email ?? '',
    photoURL: user.photoURL ?? null,
    color: MEMBER_COLORS[index % MEMBER_COLORS.length],
  };
}

export function useHousehold(user: User | null) {
  const [household, setHousehold] = useState<HouseholdData | null>(() =>
    loadCachedHousehold(user?.uid)
  );
  const [loading, setLoading] = useState<boolean>(() =>
    Boolean(isFirebaseConfigured && db && user && !loadCachedHousehold(user.uid))
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) {
      return;
    }

    const q = query(
      collection(db, 'households'),
      where('memberIds', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setLoading(false);
        if (snapshot.empty) {
          setHousehold(null);
          saveCachedHousehold(user.uid, null);
          return;
        }
        const docSnap = snapshot.docs[0];
        const raw = docSnap.data() as Omit<HouseholdData, 'id'>;
        const nextHousehold: HouseholdData = {
          id: docSnap.id,
          name: raw.name ?? 'Our Household',
          inviteCode: raw.inviteCode ?? '',
          memberIds: Array.isArray(raw.memberIds) ? raw.memberIds : [],
          members: raw.members ?? {},
          routines: Array.isArray(raw.routines) ? raw.routines : [],
          logs: raw.logs ?? {},
        };
        setHousehold(nextHousehold);
        saveCachedHousehold(user.uid, nextHousehold);
      },
      (err) => {
        setLoading(false);
        setError(err.message);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const createHousehold = useCallback(
    async (name: string) => {
      if (!db || !user) return;
      setError(null);
      setLoading(true);
      try {
        const householdRef = doc(collection(db, 'households'));
        const member = buildMemberFromUser(user, 0);
        const newHousehold: Omit<HouseholdData, 'id'> = {
          name: name.trim() || 'Our Routine Hub',
          inviteCode: generateInviteCode(),
          memberIds: [user.uid],
          members: { [user.uid]: member },
          routines: createStarterRoutines(),
          logs: {},
        };
        await setDoc(householdRef, {
          ...newHousehold,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to create household.'
        );
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  const joinHousehold = useCallback(
    async (rawCode: string) => {
      if (!db || !user) return;
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        setError('Please enter an invite code.');
        return;
      }
      setError(null);
      setLoading(true);
      try {
        const q = query(
          collection(db, 'households'),
          where('inviteCode', '==', code)
        );
        const snap = await getDocs(q);
        if (snap.empty) {
          setError(`No household found with code "${code}".`);
          setLoading(false);
          return;
        }
        const target = snap.docs[0];
        const existingData = target.data() as Omit<HouseholdData, 'id'>;
        const memberIndex = existingData.memberIds?.length ?? 1;
        const member = buildMemberFromUser(user, memberIndex);

        await updateDoc(target.ref, {
          memberIds: arrayUnion(user.uid),
          [`members.${user.uid}`]: member,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to join household.'
        );
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  const leaveHousehold = useCallback(async () => {
    if (!db || !user || !household) return;
    setError(null);
    try {
      const ref = doc(db, 'households', household.id);
      await updateDoc(ref, {
        memberIds: arrayRemove(user.uid),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to leave household.'
      );
    }
  }, [user, household]);

  const setCheckInStatus = useCallback(
    async (
      date: string,
      routineId: string,
      desiredStatus: RoutineCheckStatus | null,
      targetUid?: string
    ) => {
      if (!db || !user || !household) return;
      const uid = targetUid ?? user.uid;
      const routine = household.routines.find((r) => r.id === routineId);
      if (!routine || !canSetRoutineStatus(routine, user.uid, uid)) return;

      const currentStatus = normalizeCheckStatus(
        household.logs[date]?.[uid]?.[routineId]
      );
      const nextVal: RoutineCheckStatus | null =
        currentStatus === desiredStatus ? null : desiredStatus;
      // "Both" routines are one tick for everyone; others write one person.
      const targets = getCheckInTargets(household, routine, uid);

      // Optimistic UI update (<10ms)
      setHousehold((prev) => {
        if (!prev) return prev;
        const dayLog = { ...(prev.logs[date] ?? {}) };
        for (const t of targets) {
          dayLog[t] = { ...(dayLog[t] ?? {}), [routineId]: nextVal };
        }
        const next: HouseholdData = {
          ...prev,
          logs: { ...prev.logs, [date]: dayLog },
        };
        saveCachedHousehold(user.uid, next);
        return next;
      });

      try {
        const ref = doc(db, 'households', household.id);
        const dayWrite: Record<string, Record<string, RoutineCheckStatus | null>> =
          {};
        for (const t of targets) {
          dayWrite[t] = { [routineId]: nextVal };
        }
        await setDoc(
          ref,
          { logs: { [date]: dayWrite }, updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to save check-in.'
        );
      }
    },
    [user, household]
  );

  const saveRoutines = useCallback(
    async (nextRoutines: RoutineItem[]) => {
      if (!db || !household) return;
      setHousehold((prev) =>
        prev ? { ...prev, routines: nextRoutines } : prev
      );
      try {
        const ref = doc(db, 'households', household.id);
        await updateDoc(ref, {
          routines: nextRoutines,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to update routines.'
        );
      }
    },
    [household]
  );

  const addRoutine = useCallback(
    async (input: {
      title: string;
      icon: string;
      timeOfDay: RoutineTimeOfDay;
      category: RoutineCategory;
      sharing?: RoutineSharing;
    }) => {
      if (!household) return;
      const trimmed = input.title.trim();
      if (!trimmed) return;
      const nextOrder =
        household.routines.reduce((m, r) => Math.max(m, r.sortOrder), -1) + 1;
      const item: RoutineItem = {
        id: `routine_${Date.now()}`,
        title: trimmed,
        sharing: input.sharing ?? 'mine',
        icon: input.icon.trim() || '✅',
        timeOfDay: input.timeOfDay,
        category: input.category,
        sortOrder: nextOrder,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      await saveRoutines([...household.routines, item]);
    },
    [household, saveRoutines]
  );

  const updateRoutine = useCallback(
    async (id: string, patch: Partial<RoutineItem>) => {
      if (!household) return;
      const next = household.routines.map((r) =>
        r.id === id ? { ...r, ...patch } : r
      );
      await saveRoutines(next);
    },
    [household, saveRoutines]
  );

  const reorderRoutine = useCallback(
    async (id: string, direction: 'up' | 'down') => {
      if (!household) return;
      const sorted = [...household.routines].sort(
        (a, b) => a.sortOrder - b.sortOrder
      );
      const idx = sorted.findIndex((r) => r.id === id);
      if (idx === -1) return;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return;
      const copy = [...sorted];
      [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
      const reindexed = copy.map((r, i) => ({ ...r, sortOrder: i }));
      await saveRoutines(reindexed);
    },
    [household, saveRoutines]
  );

  const moveRoutine = useCallback(
    async (fromId: string, toId: string) => {
      if (!household || fromId === toId) return;
      const sorted = [...household.routines].sort(
        (a, b) => a.sortOrder - b.sortOrder
      );
      const fromIdx = sorted.findIndex((r) => r.id === fromId);
      const toIdx = sorted.findIndex((r) => r.id === toId);
      if (fromIdx === -1 || toIdx === -1) return;
      const copy = [...sorted];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      const reindexed = copy.map((r, i) => ({ ...r, sortOrder: i }));
      await saveRoutines(reindexed);
    },
    [household, saveRoutines]
  );

  const deleteRoutine = useCallback(
    async (id: string) => {
      if (!household) return;
      const next = household.routines
        .filter((r) => r.id !== id)
        .map((r, i) => ({ ...r, sortOrder: i }));
      await saveRoutines(next);
    },
    [household, saveRoutines]
  );

  return {
    household: user ? household : null,
    loading,
    error,
    clearError: () => setError(null),
    createHousehold,
    joinHousehold,
    leaveHousehold,
    setCheckInStatus,
    addRoutine,
    updateRoutine,
    reorderRoutine,
    moveRoutine,
    deleteRoutine,
  };
}
