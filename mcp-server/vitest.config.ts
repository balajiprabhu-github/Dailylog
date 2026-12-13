import { defineConfig } from 'vitest/config';

// Standalone config so the web app's vite.config.ts isn't picked up.
export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['test/**/*.test.ts'],
  },
});
