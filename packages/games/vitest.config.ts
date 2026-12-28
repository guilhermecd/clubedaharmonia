import { defineConfig } from 'vitest/config';

// tests read @clube/theory from its source, so they never use a stale build
export default defineConfig({
  // many tests draw thousands of rounds of every level (variety, sheets): seconds each, more on a
  // busy machine; the default of 5 s failed them at random (Fase 11.1)
  test: { testTimeout: 30_000 },
  resolve: { conditions: ['source', 'module', 'browser', 'development|production'] },
  ssr: { resolve: { conditions: ['source'] } },
});
