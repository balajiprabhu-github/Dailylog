export interface ReleaseFeature {
  title: string;
  description: string;
}

export const WHATS_NEW_VERSION = '2026-12-13-light';
export const WHATS_NEW_DATE = 'Dec 13, 2026';

export const WHATS_NEW_FEATURES: ReleaseFeature[] = [
  {
    title: 'Light mode: three check-ins, no streaks',
    description:
      'Mark your anchors as Done, Shrunk, Moved or Missed, and give a rough guess for each leak at morning, afternoon and night. Hour by hour is still there for an audit day.',
  },
  {
    title: 'Weekly review',
    description:
      'Analytics > This week shows where your leaks happen, why slots slipped, and lets you pick one change for next week. Set up anchors and leaks in Settings.',
  },
  {
    title: 'Three tabs: Log, Analytics, Settings',
    description:
      'Routines now live on the Log. History, monthly and routine stats are in Analytics. Routines and household setup are in Settings.',
  },
  {
    title: 'Shared and private routines',
    description:
      'Shared routines show who covered them today (Balaji covered, Keerthi covered, or Both). Private routines are only visible to you.',
  },
  {
    title: 'Mobile Bottom Navigation',
    description:
      'Thumb-friendly bottom tab bar on phones for Daily, Routines, History, and Monthly views.',
  },
  {
    title: 'Larger Notes & Reliable Auto-Save',
    description:
      'Expanded Retrospection / Flaw Notes box and flicker-free cloud sync while typing.',
  },
];
