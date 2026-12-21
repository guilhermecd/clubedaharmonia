// Lint do projeto inteiro (API, front e pacotes). Rodar: pnpm lint
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** What only `apps/api/src/repositories` (and the database module) may import. */
const DATABASE_ONLY_IN_REPOSITORIES = [
  {
    group: ['**/prisma/prisma.service*', '@prisma/client', '@prisma/client/*', '@prisma/adapter-pg'],
    message: 'Only repositories query the database: use one from apps/api/src/repositories (docs/arquitetura.md).',
  },
  {
    group: ['**/generated/prisma/*'],
    allowTypeImports: true,
    message: 'Outside the repositories, import only the types of the database (import type).',
  },
];

/**
 * Which stages are open depends on the environment (`StageCatalog`, `STAGE_AVAILABILITY`): the API
 * reads the trail only from it, never the trail of `packages/games` (production's, or every built one).
 */
const TRAIL_ONLY_IN_CATALOG = [
  {
    name: '@clube/games',
    importNames: [
      'TRAIL',
      'STAGES',
      'AUTHORIZED_STAGES',
      'availableStages',
      'trailFor',
      'findStage',
      'findSubstage',
      'nextStage',
    ],
    message: 'Read the stages open here from StageCatalog (apps/api/src/trail/stage-catalog.ts; docs/arquitetura.md).',
  },
];

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      'docs/**',
      'apps/api/src/generated/**',
      'apps/web/src/api/generated.ts',
      'apps/web/test-results/**',
      'apps/web/playwright-report/**',
      'identidade-visual/**',
      'referencias-trilhas/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // the project is TypeScript only (see the "No JavaScript" step in CI)
    files: ['**/*.{js,mjs,cjs,jsx}'],
    rules: {
      'no-restricted-syntax': ['error', { selector: 'Program', message: 'Use TypeScript (.ts/.tsx), not JavaScript.' }],
    },
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['eslint.config.ts'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // a promise without await or .catch hides errors
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    // API (NestJS): classes injected by the framework need their imports at runtime
    files: ['apps/api/**/*.ts'],
    languageOptions: { globals: globals.node },
    rules: { '@typescript-eslint/consistent-type-imports': 'off' },
  },
  {
    // the stages open in this environment come from StageCatalog only (the specific blocks below repeat it)
    files: ['apps/api/src/**/*.ts'],
    ignores: ['apps/api/src/trail/stage-catalog.ts', 'apps/api/src/**/*.spec.ts', 'apps/api/src/scripts/**'],
    rules: { 'no-restricted-imports': ['error', { paths: TRAIL_ONLY_IN_CATALOG }] },
  },
  {
    // layers of the API (docs/arquitetura.md): only the repositories query the database; services
    // may use its types, never its client
    files: ['apps/api/src/**/*.service.ts', 'apps/api/src/common/**/*.ts', 'apps/api/src/**/*.mapper.ts'],
    // the database module itself: the client and the transaction the repositories share
    ignores: ['apps/api/src/prisma/**'],
    rules: {
      'no-restricted-imports': ['error', { paths: TRAIL_ONLY_IN_CATALOG, patterns: DATABASE_ONLY_IN_REPOSITORIES }],
    },
  },
  {
    // controllers: HTTP, DTOs and Swagger; the work is the services'
    files: ['apps/api/src/**/*.controller.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: TRAIL_ONLY_IN_CATALOG,
          patterns: [
            ...DATABASE_ONLY_IN_REPOSITORIES,
            {
              group: ['**/repositories/*', '**/prisma/transaction-host*'],
              message: 'Controllers call services, never repositories (see docs/arquitetura.md).',
            },
          ],
        },
      ],
    },
  },
  {
    // scripts of the CI: Node only; its test runner (node:test) awaits the promises of describe/it itself
    files: ['tools/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['tools/**/*.test.ts'],
    rules: { '@typescript-eslint/no-floating-promises': 'off' },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: { ...reactHooks.configs.recommended.rules, ...jsxA11y.flatConfigs.recommended.rules },
  },
  {
    files: [
      '**/*.{test,spec}.{ts,tsx}',
      '**/test/**',
      '**/e2e/**',
      'apps/api/scripts/**',
      'apps/api/src/scripts/**',
      'apps/api/src/main.ts',
    ],
    rules: { 'no-console': 'off' },
  },
  prettier,
);
