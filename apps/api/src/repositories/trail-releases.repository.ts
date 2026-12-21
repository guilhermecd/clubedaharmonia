import { Injectable } from '@nestjs/common';
import { TransactionHost } from '../prisma/transaction-host.js';

/** A part released to a whole class. */
export interface ReleasedPart {
  stage: string;
  substage: string;
}

/** The parts a teacher released to a whole class ("Trilha da turma"). */
@Injectable()
export class TrailReleasesRepository {
  constructor(private readonly db: TransactionHost) {}

  /** The parts released to the class now, and since when. */
  async releasedParts(classroomId: string): Promise<Map<string, Date>> {
    const releases = await this.db.client.trailRelease.findMany({
      where: { classroomsId: classroomId, deletedAt: null },
      select: { substage: true, releasedAt: true },
    });
    return new Map(releases.map((r) => [r.substage, r.releasedAt]));
  }

  /**
   * Releases parts to the class. A part closed less than `undoSince` ago opens again with the date
   * it had (the closing is undone); one closed before that is released anew, from `now`.
   * Call it inside a transaction: it writes three times.
   */
  async release(
    classroomId: string,
    parts: readonly ReleasedPart[],
    teacherId: string,
    now: Date,
    undoSince: Date,
  ): Promise<void> {
    const by = { releasedByUserId: teacherId };
    const where = { classroomsId: classroomId, substage: { in: parts.map((p) => p.substage) } };
    await this.db.client.trailRelease.createMany({
      data: parts.map((p) => ({ ...p, ...by, classroomsId: classroomId, releasedAt: now })),
      skipDuplicates: true,
    });
    await this.db.client.trailRelease.updateMany({
      where: { ...where, deletedAt: { gte: undoSince } },
      data: { ...by, deletedAt: null },
    });
    await this.db.client.trailRelease.updateMany({
      where: { ...where, deletedAt: { not: null } },
      data: { ...by, deletedAt: null, releasedAt: now },
    });
  }

  /** Closes parts to the class: only the release goes; what the students did stays. */
  async close(classroomId: string, substages: readonly string[], now: Date): Promise<void> {
    await this.db.client.trailRelease.updateMany({
      where: { classroomsId: classroomId, substage: { in: [...substages] }, deletedAt: null },
      data: { deletedAt: now },
    });
  }
}
