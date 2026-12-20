import { randomUUID } from 'node:crypto';
import { type ContentVersion, type MigrationChange, type VersionedProgress, planMigration } from '@clube/games';
import type { PrismaClient } from '../generated/prisma/client.js';
import { type PartRow, openParts } from '../common/open-parts.js';

/** What a simulated move of a stage to another content version would do, and what it kept. */
export interface MigrationReport {
  readonly runId: string;
  readonly stage: string;
  readonly to: ContentVersion;
  /** Rows of progress of the stage (one per student, classroom and part). */
  readonly parts: number;
  readonly changes: Readonly<Record<MigrationChange, number>>;
  /** Parts finished in 1.0 whose content 2.0 replaces (T4.8): the new part is offered, not required. */
  readonly newContentOffered: number;
  /** History rows written (one per part moved), with the run id to undo the run as a whole. */
  readonly historyRows: number;
  /** Parts open to a student before and not after: must be empty. */
  readonly lostOpenParts: readonly string[];
  /** Parts finished before and not after: must be empty. */
  readonly lostCompletions: readonly string[];
  /** Answers and rounds changed by the move: must be 0 (the history of each version stays as it was). */
  readonly answersChanged: number;
  readonly roundsChanged: number;
  /** Parts a second run would move: must be 0 (idempotent). */
  readonly movedOnSecondRun: number;
}

/** Thrown inside the transaction to undo everything: a simulation never stays in the database. */
class SimulationRollback extends Error {
  constructor(readonly report: MigrationReport) {
    super('simulation rolled back');
  }
}

type Tx = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

const versioned = (r: {
  substage: string;
  contentVersion: string;
  level: number;
  goodRounds: number;
  completedAt: Date | null;
}): VersionedProgress => ({
  substage: r.substage,
  contentVersion: r.contentVersion as ContentVersion,
  level: r.level,
  goodRounds: r.goodRounds,
  completed: r.completedAt !== null,
});

/** "student/classroom/T4.8" for each part open to each student, and the finished ones. */
async function openAndDone(tx: Tx, stage: string) {
  const rows = await tx.stageProgress.findMany({ where: { stage, deletedAt: null } });
  const releases = await tx.trailRelease.findMany({
    where: { deletedAt: null, substage: { startsWith: `${stage}.` } },
  });
  const groups = new Map<string, PartRow[]>();
  for (const r of rows) {
    const key = `${r.studentId}/${r.classroomsId}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const open = new Set<string>();
  const done = new Set<string>();
  for (const [key, own] of groups) {
    const classroom = key.split('/')[1]!;
    const released = new Map(
      releases.filter((r) => r.classroomsId === classroom).map((r) => [r.substage, r.releasedAt] as const),
    );
    for (const part of openParts(own, released)) open.add(`${key}/${part.substage}`);
    for (const r of own) if (r.completedAt) done.add(`${key}/${r.substage}`);
  }
  return { rows, open, done };
}

/** A fingerprint of the answers and rounds: how many, and the last change. */
async function historyMark(tx: Tx) {
  const [answers, rounds] = await Promise.all([
    tx.answer.aggregate({ _count: true, _max: { updatedAt: true } }),
    tx.gameSession.aggregate({ _count: true, _max: { updatedAt: true } }),
  ]);
  return { answers, rounds };
}

/** Moves a stage inside a transaction, writing the history copy, and measures what it kept. */
async function moveStage(tx: Tx, stage: string, to: ContentVersion, runId: string): Promise<MigrationReport> {
  const before = await openAndDone(tx, stage);
  const marked = await historyMark(tx);
  const plan = planMigration(before.rows.map(versioned), to);
  let historyRows = 0;
  for (const [i, step] of plan.entries()) {
    if (step.change !== 'moved') continue;
    const row = before.rows[i]!;
    await tx.stageProgressHistory.create({
      data: {
        stageProgressId: row.id,
        studentId: row.studentId,
        classroomsId: row.classroomsId,
        stage: row.stage,
        substage: row.substage,
        contentVersion: row.contentVersion,
        level: row.level,
        goodRounds: row.goodRounds,
        completedAt: row.completedAt,
        unlockedBy: row.unlockedBy,
        movedTo: to,
        runId,
      },
    });
    await tx.stageProgress.update({
      where: { id: row.id },
      data: { contentVersion: step.after.contentVersion, level: step.after.level, goodRounds: step.after.goodRounds },
    });
    historyRows++;
  }
  const after = await openAndDone(tx, stage);
  const remarked = await historyMark(tx);
  const changes: Record<MigrationChange, number> = { unchanged: 0, keptCompleted: 0, moved: 0 };
  for (const step of plan) changes[step.change]++;
  const changed = (a: { _count: number; _max: { updatedAt: Date | null } }, b: typeof a) =>
    Math.abs(a._count - b._count) + (a._max.updatedAt?.getTime() === b._max.updatedAt?.getTime() ? 0 : 1);
  return {
    runId,
    stage,
    to,
    parts: plan.length,
    changes,
    newContentOffered: plan.filter((s) => s.newContentOffered).length,
    historyRows,
    lostOpenParts: [...before.open].filter((k) => !after.open.has(k)),
    lostCompletions: [...before.done].filter((k) => !after.done.has(k)),
    answersChanged: changed(marked.answers, remarked.answers),
    roundsChanged: changed(marked.rounds, remarked.rounds),
    movedOnSecondRun: planMigration(after.rows.map(versioned), to).filter((s) => s.change === 'moved').length,
  };
}

/** True when the move kept everything it must keep. */
export const isSafe = (r: MigrationReport): boolean =>
  r.lostOpenParts.length === 0 &&
  r.lostCompletions.length === 0 &&
  r.answersChanged === 0 &&
  r.roundsChanged === 0 &&
  r.movedOnSecondRun === 0;

/**
 * Simulates moving a stage to another content version (`planMigration`) on the real rows, inside
 * one transaction that is always undone: nothing stays in the database. Writes what the real run
 * would (progress rows moved, a history row per part moved with one run id) and checks, before
 * undoing, that no open part and no finished part was lost, that no answer or round changed and
 * that a second run would move nothing.
 */
export async function simulateMigration(
  prisma: PrismaClient,
  stage: string,
  to: ContentVersion,
): Promise<MigrationReport> {
  try {
    await prisma.$transaction(
      async (tx) => {
        throw new SimulationRollback(await moveStage(tx, stage, to, randomUUID()));
      },
      { timeout: 120_000 },
    );
  } catch (error) {
    if (error instanceof SimulationRollback) return error.report;
    throw error;
  }
  throw new Error('the simulation did not roll back');
}

/** Thrown inside the transaction when a real run would lose something: nothing is written. */
export class UnsafeMigration extends Error {
  constructor(readonly report: MigrationReport) {
    super(`moving ${report.stage} to ${report.to} would lose something: nothing was written`);
  }
}

/**
 * THE REAL RUN (only with the owner's authorization): moves the stages to `to` in one
 * transaction, all of them or none. Each part moved keeps a copy of how it was in
 * `stage_progress_history`, under one run id for all the stages, which `revertMigration` uses to
 * undo the run. If any stage would lose an open part, a finished part, an answer or a round, the
 * transaction is undone and `UnsafeMigration` is thrown. Running it again moves nothing
 * (idempotent): what is already on `to` stays as it is.
 */
export async function applyMigration(
  prisma: PrismaClient,
  stages: readonly string[],
  to: ContentVersion,
): Promise<MigrationReport[]> {
  const runId = randomUUID();
  return prisma.$transaction(
    async (tx) => {
      const reports: MigrationReport[] = [];
      for (const stage of stages) {
        const report = await moveStage(tx, stage, to, runId);
        if (!isSafe(report)) throw new UnsafeMigration(report);
        reports.push(report);
      }
      return reports;
    },
    { timeout: 300_000 },
  );
}

/** What undoing a run did. */
export interface RevertReport {
  readonly runId: string;
  /** Parts put back as the copy kept them (version, level, good rounds). */
  readonly restored: number;
  /**
   * Parts finished after the run, on the new version: they stay finished (a completion is never
   * taken away) and keep their version.
   */
  readonly keptFinished: number;
  /** Parts whose progress row was deleted since (LGPD): nothing to put back. */
  readonly gone: number;
}

/**
 * Undoes a run of `applyMigration`: each part it moved goes back to the copy kept in
 * `stage_progress_history`, unless it was finished on the new version since (it stays finished).
 * The history rows of the run are marked as undone (`deleted_at`), so running it again does
 * nothing. Rounds and answers played on the new version stay as they were, with their version.
 */
export async function revertMigration(prisma: PrismaClient, runId: string): Promise<RevertReport> {
  return prisma.$transaction(
    async (tx) => {
      const copies = await tx.stageProgressHistory.findMany({ where: { runId, deletedAt: null } });
      let restored = 0;
      let keptFinished = 0;
      let gone = 0;
      for (const copy of copies) {
        const row = await tx.stageProgress.findUnique({ where: { id: copy.stageProgressId } });
        if (!row) gone++;
        else if (row.completedAt && !copy.completedAt) keptFinished++;
        else {
          await tx.stageProgress.update({
            where: { id: row.id },
            data: { contentVersion: copy.contentVersion, level: copy.level, goodRounds: copy.goodRounds },
          });
          restored++;
        }
      }
      await tx.stageProgressHistory.updateMany({ where: { runId, deletedAt: null }, data: { deletedAt: new Date() } });
      return { runId, restored, keptFinished, gone };
    },
    { timeout: 300_000 },
  );
}
