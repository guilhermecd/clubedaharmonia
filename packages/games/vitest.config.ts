import { defineConfig } from 'vitest/config';

// tests read @clube/theory from its source, so they never use a stale build
export default defineConfig({
  resolve: { conditions: ['source', 'module', 'browser', 'development|production'] },
  ssr: { resolve: { conditions: ['source'] } },
});
