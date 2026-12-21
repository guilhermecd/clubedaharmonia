import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts', 'src/stored.ts'],
  format: 'esm',
  dts: true,
  clean: true,
});
