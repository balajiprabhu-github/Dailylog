import { describe, expect, it } from 'vitest';
import {
  createStarterRoutines,
  getRoutineSharing,
  type HouseholdData,
  type RoutineItem,
} from '../types/routines';
import {
  canSetRoutineStatus,
  getCheckInTargets,
  isRoutineVisibleTo,
  resolveRoutineStatus,
} from './routinesMetrics';

const routines = createStarterRoutines('2026-12-13T00:00:00.000Z');
const byTitle = (t: string): RoutineItem =>
  routines.find((r) => r.title === t) as RoutineItem;

function makeHousehold(logs: HouseholdData['logs'] = {}): HouseholdData {
  return {
    id: 'hh1',
    name: 'Home',
    inviteCode: 'ABC123',
    memberIds: ['u1', 'u2'],
    members: {
      u1: { uid: 'u1', name: 'Balaji', email: '', photoURL: null, color: '#000' },
      u2: { uid: 'u2', name: 'Keerthi', email: '', photoURL: null, color: '#111' },
    },
    routines,
    logs,
  };
}

describe('routine sharing types', () => {
  it('classifies the starter routines', () => {
    expect(getRoutineSharing(byTitle('Cooking'))).toBe('both');
    expect(getRoutineSharing(byTitle('Parenting'))).toBe('both');
    expect(getRoutineSharing(byTitle('Dish washing'))).toBe('either');
    expect(getRoutineSharing(byTitle('Declutter'))).toBe('either');
    expect(getRoutineSharing(byTitle('Laundry'))).toBe('mine');
    expect(getRoutineSharing(byTitle('Morning study'))).toBe('personal');
  });

  it('infers sharing for routines saved before the field existed', () => {
    expect(getRoutineSharing({ title: 'Cooking' })).toBe('both');
    expect(getRoutineSharing({ title: ' Morning Study ' })).toBe('personal');
    expect(getRoutineSharing({ title: 'Evening walk' })).toBe('mine');
    expect(getRoutineSharing({ title: 'Cooking', sharing: 'personal' })).toBe(
      'personal'
    );
  });

  it('hides personal routines from the partner only', () => {
    const study = byTitle('Morning study');
    expect(isRoutineVisibleTo(study, 'u2', 'u1')).toBe(false);
    expect(isRoutineVisibleTo(study, 'u1', 'u1')).toBe(true);
    expect(isRoutineVisibleTo(byTitle('Laundry'), 'u2', 'u1')).toBe(true);
  });

  it('writes a "both" tick to every member and others to one person', () => {
    const hh = makeHousehold();
    expect(getCheckInTargets(hh, byTitle('Cooking'), 'u1')).toEqual(['u1', 'u2']);
    expect(getCheckInTargets(hh, byTitle('Declutter'), 'u1')).toEqual(['u1']);
  });

  it('credits both people when either ticks a "both" routine', () => {
    const cooking = byTitle('Cooking');
    const hh = makeHousehold({ '2026-12-13': { u1: { [cooking.id]: 'done' } } });
    expect(resolveRoutineStatus(hh, '2026-12-13', cooking, 'u2').status).toBe(
      'done'
    );
  });

  it('shows "covered" for the partner on an "either" routine', () => {
    const dishes = byTitle('Dish washing');
    const hh = makeHousehold({ '2026-12-13': { u2: { [dishes.id]: 'done' } } });
    expect(resolveRoutineStatus(hh, '2026-12-13', dishes, 'u1')).toEqual({
      status: null,
      coveredBy: 'u2',
    });
    expect(resolveRoutineStatus(hh, '2026-12-13', dishes, 'u2').status).toBe(
      'done'
    );
  });

  it('limits who can tick personal and owned routines', () => {
    expect(canSetRoutineStatus(byTitle('Morning study'), 'u2', 'u1')).toBe(false);
    expect(canSetRoutineStatus(byTitle('Morning study'), 'u1', 'u1')).toBe(true);
    const owned: RoutineItem = { ...byTitle('Laundry'), ownerUid: 'u1' };
    expect(canSetRoutineStatus(owned, 'u2', 'u1')).toBe(false);
    expect(canSetRoutineStatus(owned, 'u1', 'u1')).toBe(true);
    expect(canSetRoutineStatus(byTitle('Laundry'), 'u2', 'u1')).toBe(true);
  });
});
