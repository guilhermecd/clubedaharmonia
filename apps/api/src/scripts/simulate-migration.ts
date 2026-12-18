import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { simulateMigration } from '../trail/version-migration.js';

/**
 * SIMULATION ONLY: `pnpm migration:simulate T4` shows what moving a stage to content 2.0 would
 * do to the progress in this database, and checks that nothing open, finished or answered is
 * lost. Everything happens in one transaction that is always undone. The real run needs the
 * owner's authorization, a backup and the undo procedure (docs/implementacao-v2/README.md, 11).
 */
if (process.env.NODE_ENV === 'production') throw new Error('simulate-migration does not run in production');
const stage = process.argv[2] ?? '';
if (!/^T\d+$/.test(stage)) throw new Error('say which stage, e.g. pnpm migration:simulate T4');

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
try {
  const report = await simulateMigration(app.get(PrismaService), stage, '2.0');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await app.close();
}
