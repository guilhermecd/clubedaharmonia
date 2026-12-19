// Starts the API for the frontend end-to-end tests (Playwright), on an empty
// database of its own (clube_web_test). Requires `pnpm build` first.
import { execSync, spawn } from 'node:child_process';
import pg from 'pg';

/** The Postgres server: the one of docker-compose.yml, or the service of a CI job in a container. */
const server = process.env.E2E_DATABASE_SERVER ?? 'postgresql://clube:clube@localhost:5433';

const env: NodeJS.ProcessEnv = {
  ...process.env,
  DATABASE_URL: `${server}/clube_web_test`,
  PORT: '3100',
  WEB_ORIGIN: 'http://localhost:4173',
  JWT_SECRET: 'web-e2e-secret-only-for-automated-tests-000',
  JWT_EXPIRES_IN: '1h',
};

const admin = new pg.Client({ connectionString: `${server}/postgres` });
await admin.connect();
const exists = await admin.query("select 1 from pg_database where datname = 'clube_web_test'");
if (exists.rowCount === 0) await admin.query('create database clube_web_test');
await admin.end();

execSync('pnpm exec prisma migrate deploy', { stdio: 'inherit', env });

const db = new pg.Client({ connectionString: env.DATABASE_URL });
await db.connect();
await db.query(
  'truncate table answers, game_sessions, stage_progress, assignments, enrollments, classrooms, schools_has_users, schools, users cascade',
);
await db.end();

const api = spawn('node', ['dist/main.js'], { stdio: 'inherit', env });
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, () => {
    api.kill(signal);
  });
api.on('exit', (code) => process.exit(code ?? 0));
