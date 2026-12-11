import { defineConfig } from 'orval';

// Generates a typed API client (fetch + TanStack Query hooks) from the API's openapi.json.
// Run `pnpm generate:api` after the API routes change (and `pnpm openapi` in apps/api).
export default defineConfig({
  api: {
    input: '../api/openapi.json',
    output: {
      target: 'src/api/generated.ts',
      client: 'react-query',
      httpClient: 'fetch',
      clean: false,
      override: {
        mutator: { path: 'src/api/http.ts', name: 'apiFetch' },
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
});
