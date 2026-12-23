import { Injectable } from '@nestjs/common';
import type { StageProgress, TrailUnlock } from '../generated/prisma/client.js';
import type { PartRow } from '../common/open-parts.js';
import { TransactionHost } from '../prisma/transaction-host.js';

/** A student's part in a class: the unique key of a progress row. */
export interface PartKey {
  studentId: string;
  classroomsId: string;
  substage: string;
}

/** A new progress row: the part, its stage and who opened it (the trail by default). */
export interface NewPart extends PartKey {
  stage: string;
  unlockedBy?: TrailUnlock;
  unlockedByUserId?: string;
}

/** Where a part is: the level being played, the good rounds and whether it is finished. */
export interface PartState {
  level: number;
  goodRounds: number;
  completedAt?: Date;
}

const partRow = {
  substage: true,
  level: true,
  goodRounds: true,
  completedAt: true,
  unlockedBy: true,
  cardSeenAt: true,
  createdAt: true,
} as const;

/**
 * The progress of each student on the trail: one row per part reached, opened by the teacher or
 * played after a release. Read what is open through `openParts`, never these rows alone.
 */
@Injectable()
export class StageProgressRepository {
  constructor(private readonly db: TransactionHost) {}

  /** Adds the parts that have no row yet; the ones that have keep it as it is. Returns how many were added. */
  async addIfAbsent(parts: readonly NewPart[]): Promise<number> {
    if (parts.length === 0) return 0;
    const { count } = await this.db.client.stageProgress.createMany({ data: [...parts], skipDuplicates: true });
    return count;
  }

  find(key: PartKey): Promise<StageProgress | null> {
    return this.db.client.stageProgress.findUnique({ where: { studentId_classroomsId_substage: key } });
  }

  markCardSeen(id: string, at: Date): Promise<StageProgress> {
    return this.db.client.stageProgress.update({ where: { id }, data: { cardSeenAt: at } });
  }

  /**
   * Moves a part on, only if nobody moved it since it was read (`expected`): two rounds of the
   * same part finished at once never lose a good round. False when the row had changed.
   */
  async advance(id: string, expected: PartState, next: PartState): Promise<boolean> {
    const { count } = await this.db.client.stageProgress.updateMany({
      where: { id, level: expected.level, goodRounds: expected.goodRounds, completedAt: null },
      data: next,
    });
    return count === 1;
  }

  /** The part becomes the student's own: a row kept only because of a release is now reached by the trail. */
  async claimReleased(key: PartKey): Promise<void> {
    await this.db.client.stageProgress.updateMany({
      where: { ...key, unlockedBy: 'classroom' },
      data: { unlockedBy: 'trail' },
    });
  }

  /** Rows of these students kept only because of a release now count as opened by the teacher. */
  async markOpenedByTeacher(
    classroomsId: string,
    studentIds: readonly string[],
    substage: string,
    teacherId: string,
  ): Promise<number> {
    const { count } = await this.db.client.stageProgress.updateMany({
      where: { classroomsId, studentId: { in: [...studentIds] }, substage, unlockedBy: 'classroom' },
      data: { unlockedBy: 'teacher', unlockedByUserId: teacherId },
    });
    return count;
  }

  /** The parts a student finished in a class, with when: their stamps. */
  finishedParts(
    studentId: string,
    classroomsId: string,
  ): Promise<{ stage: string; substage: string; completedAt: Date }[]> {
    return this.db.client.stageProgress
      .findMany({
        where: { studentId, classroomsId, deletedAt: null, completedAt: { not: null } },
        select: { stage: true, substage: true, completedAt: true },
      })
      .then((rows) => rows.map((r) => ({ stage: r.stage, substage: r.substage, completedAt: r.completedAt! })));
  }

  /** The rows of one student in a class, as the trail reads them. */
  partRows(studentId: string, classroomsId: string): Promise<PartRow[]> {
    return this.db.client.stageProgress.findMany({
      where: { studentId, classroomsId, deletedAt: null },
      select: partRow,
    });
  }

  /** The rows of some students of a class, as the trail reads them. */
  partRowsOf(classroomsId: string, studentIds: readonly string[]): Promise<(PartRow & { studentId: string })[]> {
    return this.db.client.stageProgress.findMany({
      where: { classroomsId, studentId: { in: [...studentIds] }, deletedAt: null },
      select: { ...partRow, studentId: true },
    });
  }
}
