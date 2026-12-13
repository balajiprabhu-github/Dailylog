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
      'Routines now live on the Log. History, monthly and routine stats are in Analytics. Calendar sync, routines and household setup are in Settings.',
  },
  {
    title: 'Shared and private routines',
    description:
      'Shared routines show who covered them today (Balaji covered, Keerthi covered, or Both). Private routines are only visible to you.',
  },
  {
    title: 'Google Calendar Sync & Planned Column',
    description:
      'Click Sync Calendar in Daily Log to pull your schedule into the new Planned column.',
  },
  {
    title: '1-Tap Planned Checkmarks',
    description:
      'Check off any planned event to auto-fill its category, mark the hour Aligned, and update Hours by Category.',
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
