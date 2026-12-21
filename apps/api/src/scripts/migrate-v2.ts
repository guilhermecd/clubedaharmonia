import 'reflect-metadata';
import { REVISED_STAGES } from '@clube/games';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { applyMigration, isSafe, revertMigration, simulateMigration } from '../trail/version-migration.js';

/**
 * Moves the progress of T1 to T4 to content 2.0 (docs/implementacao-v2/fase-6-ativacao.md).
 *
 * - `pnpm migration:v2` (or with stages: `pnpm migration:v2 T1 T4`): SIMULATION. Everything
 *   happens in one transaction that is always undone; prints what would change and whether
 *   anything would be lost.
 * - `pnpm migration:v2 --apply`: THE REAL RUN, only with the owner's authorization and a backup
 *   (pg_dump) taken before; needs `MIGRATION_AUTHORIZED=yes`. All stages in one transaction, all
 *   or none; prints the run id.
 * - `pnpm migration:v2 --revert <run id>`: undoes a run, from the copies it kept; also needs
 *   `MIGRATION_AUTHORIZED=yes`.
 *
 * It never runs by itself: `prisma migrate deploy` (on each deploy) only changes the schema.
 */
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const revertAt = args.indexOf('--revert');
const runId = revertAt >= 0 ? args[revertAt + 1] : undefined;
const named = args.filter((a) => /^T\d+$/.test(a));
const stages = named.length > 0 ? named : [...REVISED_STAGES];
const unknown = stages.filter((s) => !(REVISED_STAGES as readonly string[]).includes(s));
if (unknown.length > 0) throw new Error(`only ${REVISED_STAGES.join(', ')} have content 2.0: ${unknown.join(', ')}`);
if (revertAt >= 0 && !runId) throw new Error('say which run: pnpm migration:v2 --revert <run id>');
if ((apply || runId) && process.env.MIGRATION_AUTHORIZED !== 'yes') {
  throw new Error('the real run needs the owner authorization: MIGRATION_AUTHORIZED=yes (and a backup taken before)');
}

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
try {
  const prisma = app.get(PrismaService);
  if (runId) {
    console.log(JSON.stringify(await revertMigration(prisma, runId), null, 2));
  } else if (apply) {
    const reports = await applyMigration(prisma, stages, '2.0');
    console.log(JSON.stringify(reports, null, 2));
    const moved = reports.reduce((sum, r) => sum + r.changes.moved, 0);
    // a run that moved nothing has nothing to undo: no run id to write down by mistake
    console.log(
      moved === 0
        ? 'APPLIED: nothing to move (already done). No run id to keep.'
        : `APPLIED: ${moved} part(s) moved. run id: ${reports[0]!.runId}; to undo it: --revert ${reports[0]!.runId}`,
    );
  } else {
    const reports = [];
    for (const stage of stages) reports.push(await simulateMigration(prisma, stage, '2.0'));
    console.log(JSON.stringify(reports, null, 2));
    const moved = reports.reduce((sum, r) => sum + r.changes.moved, 0);
    console.log(`SIMULATION: ${moved} part(s) would move to 2.0.`);
    console.log(reports.every(isSafe) ? 'SIMULATION: nothing would be lost.' : 'SIMULATION: SOMETHING WOULD BE LOST.');
  }
} finally {
  await app.close();
}
