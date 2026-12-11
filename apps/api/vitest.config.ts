import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC compiles the tests keeping decorator metadata (needed by NestJS).
const swcPlugin = swc.vite({ module: { type: 'es6' } });

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [swcPlugin],
        test: { name: 'unit', include: ['src/**/*.spec.ts'], environment: 'node' },
      },
      {
        plugins: [swcPlugin],
        test: {
          name: 'e2e',
          include: ['test/**/*.e2e.test.ts'],
          environment: 'node',
          env: parse(readFileSync('.env.test')),
          globalSetup: ['test/support/global-setup.ts'],
          // files share one database: run them one at a time
          fileParallelism: false,
        },
      },
    ],
  },
});
