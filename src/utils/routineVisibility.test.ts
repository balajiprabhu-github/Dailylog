import { describe, expect, it } from 'vitest';
import {
  createStarterRoutines,
  getRoutineVisibility,
  type HouseholdData,
  type RoutineItem,
} from '../types/routines';
import {
  getSharedCoverage,
  householdViewFor,
  isRoutineListedFor,
  isRoutineVisibleTo,
} from './routinesMetrics';

const DATE = '2026-12-13';
const routines = createStarterRoutines('2026-12-13T00:00:00.000Z');
const byTitle = (t: string): RoutineItem =>
  routines.find((r) => r.title === t) as RoutineItem;

function makeHousehold(
  logs: HouseholdData['logs'] = {},
  extra: RoutineItem[] = []
): HouseholdData {
  return {
    id: 'hh1',
    name: 'Home',
    inviteCode: 'ABC123',
    memberIds: ['u1', 'u2'],
    members: {
      u1: { uid: 'u1', name: 'Balaji', email: '', photoURL: null, color: '#000' },
      u2: { uid: 'u2', name: 'Keerthi', email: '', photoURL: null, color: '#111' },
    },
    routines: [...routines, ...extra],
    logs,
  };
}

describe('routine visibility', () => {
  it('marks household chores shared and habits private', () => {
    for (const t of ['Cooking', 'Parenting', 'Dish washing', 'Declutter', 'Laundry']) {
      expect(getRoutineVisibility(byTitle(t))).toBe('shared');
    }
    for (const t of ['Morning study', 'Bed @ 9 pm', 'Office work']) {
      expect(getRoutineVisibility(byTitle(t))).toBe('private');
    }
  });

  it('infers visibility for routines saved before the field existed', () => {
    expect(getRoutineVisibility({ title: 'Morning Study ' })).toBe('private');
    expect(getRoutineVisibility({ title: 'Evening walk' })).toBe('shared');
    expect(getRoutineVisibility({ title: 'Cooking', visibility: 'private' })).toBe(
      'private'
    );
  });

  it('hides private check-ins from the partner', () => {
    const study = byTitle('Morning study');
    expect(isRoutineVisibleTo(study, 'u2', 'u1')).toBe(false);
    expect(isRoutineVisibleTo(study, 'u1', 'u1')).toBe(true);
    expect(isRoutineVisibleTo(byTitle('Laundry'), 'u2', 'u1')).toBe(true);
  });

  it('lists an owned private routine only for its owner', () => {
    const owned: RoutineItem = { ...byTitle('Morning study'), id: 'p1', ownerUid: 'u1' };
    expect(isRoutineListedFor(owned, 'u1')).toBe(true);
    expect(isRoutineListedFor(owned, 'u2')).toBe(false);
  });
});

describe('shared coverage', () => {
  const laundry = byTitle('Laundry');
  const dishes = byTitle('Dish washing');
  const cooking = byTitle('Cooking');
  const hh = makeHousehold({
    [DATE]: {
      u1: { [laundry.id]: 'done', [cooking.id]: 'done' },
      u2: { [dishes.id]: 'done', [cooking.id]: true },
    },
  });

  it('names who covered it, or Both', () => {
    expect(getSharedCoverage(hh, DATE, laundry).label).toBe('Balaji covered');
    expect(getSharedCoverage(hh, DATE, dishes).label).toBe('Keerthi covered');
    expect(getSharedCoverage(hh, DATE, cooking).label).toBe('Both');
    expect(getSharedCoverage(hh, DATE, byTitle('Declutter')).label).toBeNull();
  });
});

describe('householdViewFor', () => {
  it('drops the partner’s private routines and private check-ins', () => {
    const study = byTitle('Morning study');
    const owned: RoutineItem = { ...study, id: 'p1', title: 'Journal', ownerUid: 'u2' };
    const hh = makeHousehold(
      {
        [DATE]: {
          u1: { [study.id]: 'done' },
          u2: { [study.id]: 'done', [byTitle('Cooking').id]: 'done', p1: 'done' },
        },
      },
      [owned]
    );
    const view = householdViewFor(hh, 'u1');
    expect(view.routines.some((r) => r.id === 'p1')).toBe(false);
    expect(view.logs[DATE].u1[study.id]).toBe('done');
    expect(view.logs[DATE].u2[study.id]).toBeUndefined();
    expect(view.logs[DATE].u2[byTitle('Cooking').id]).toBe('done');
  });
});
