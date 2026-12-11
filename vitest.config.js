import { defineConfig } from 'vitest/config';

// Kept apart from vite.config.js: the library build does not need the DOM environment.
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
  },
});
