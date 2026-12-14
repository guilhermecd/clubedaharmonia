/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // monorepo packages (@clube/*) are read straight from their source
  resolve: { conditions: ['source', ...defaultClientConditions] },
  // open to the local network: phones on the same Wi-Fi test the app (see the README)
  server: { host: true, port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test-setup.ts'],
  },
});
