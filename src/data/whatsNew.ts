export interface ReleaseFeature {
  title: string;
  description: string;
}

export const WHATS_NEW_VERSION = '2026-12-13';
export const WHATS_NEW_DATE = 'Dec 13, 2026';

export const WHATS_NEW_FEATURES: ReleaseFeature[] = [
  {
    title: 'Routines in your Daily Log',
    description:
      'Tick routines right in Daily Log. It is the same check-in your partner sees, so nothing is tracked twice.',
  },
  {
    title: 'Both, Either, Mine, Personal',
    description:
      'Cooking and Parenting are done together (one tick credits both). Dish washing and Declutter go to whoever does them. Personal routines stay private.',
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
