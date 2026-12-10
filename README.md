# Dailylog (RhythmLog)

A low-cognitive-load, 17-hour daily habit & time retrospection web app built with React, TypeScript, Vite, and Tailwind CSS.

## Features

- **Daily Log (`4:00 AM – 9:00 PM`):** 17-hour active grid with color-coded Category multi-select, Focus/Energy chips, Habit Alignment chips, and Flaw Notes.
- **Live Scorecard & Breakdown:** Tracks Hours Logged, Focus Hours vs. Target, Flaw/Leak Hours, Habit Alignment %, and Hours by Category.
- **Daily Retrospection:** 3-prompt reflection (`Top Win`, `Flaw / Bottleneck`, `Tomorrow's Adjustment`).
- **Automatic Date Rollover:** Archives completed days in `localStorage` keyed by `YYYY-MM-DD` and presents a fresh log each day.
- **History Archive:** Filterable Hourly and Retrospection archive tables with JSON & CSV export/import.
- **Monthly Analysis:** Monthly scorecard, category distribution, and focus/alignment breakdown.
- **Dark Mode & Settings:** System/Light/Dark theme toggle, customizable waking hours, target focus benchmark, and custom category tags.

## Development

```bash
npm install
npm run dev      # Start local dev server
npm run test     # Run unit tests (Vitest)
npm run lint     # Run linter (oxlint)
npm run build    # Type-check and build for production
```
