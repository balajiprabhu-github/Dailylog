export interface ReleaseFeature {
  title: string;
  description: string;
}

export const WHATS_NEW_VERSION = '2026-12-13';
export const WHATS_NEW_DATE = 'Dec 13, 2026';

export const WHATS_NEW_FEATURES: ReleaseFeature[] = [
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
