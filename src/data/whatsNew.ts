export interface ReleaseFeature {
  title: string;
  description: string;
}

export const WHATS_NEW_VERSION = '2026-12-12';
export const WHATS_NEW_DATE = 'Dec 12, 2026';

export const WHATS_NEW_FEATURES: ReleaseFeature[] = [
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
