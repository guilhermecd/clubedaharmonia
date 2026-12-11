import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC compila os testes mantendo os metadados dos decorators (necessários ao NestJS).
export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['test/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
  },
});
