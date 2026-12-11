import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import pg from 'pg';

/** Creates the test database if needed and applies the migrations. Runs once before the e2e tests. */
export default async function setup(): Promise<void> {
  // global setup runs outside the test workers: load the test environment here too
  Object.assign(process.env, parse(readFileSync('.env.test')));
  const url = new URL(process.env.DATABASE_URL ?? '');
  const database = url.pathname.slice(1);
  if (!database.endsWith('_test')) {
    throw new Error(`e2e tests refuse to run on "${database}": the database name must end with _test`);
  }

  const admin = new URL(url);
  admin.pathname = '/postgres';
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  const exists = await client.query('select 1 from pg_database where datname = $1', [database]);
  if (exists.rowCount === 0) {
    await client.query(`create database "${database}"`);
  }
  await client.end();

  execSync('pnpm exec prisma migrate deploy', { stdio: 'inherit', env: process.env });
}
