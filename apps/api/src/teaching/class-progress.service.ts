import { type Stage, firstOpenPart } from '@clube/games';
import { Injectable } from '@nestjs/common';
import { type PartRow, openParts } from '../common/open-parts.js';
import { type EnrolledStudent, EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { StageProgressRepository } from '../repositories/stage-progress.repository.js';
import { TrailReleasesRepository } from '../repositories/trail-releases.repository.js';

/** A student's open part, with whose it is. */
export type ProgressRow = PartRow & { studentId: string };

/**
 * Where the students of a class are on the trail, as the teacher's screens read it: the parts
 * open to each one (`openParts`: their own rows and the ones released to the class).
 */
@Injectable()
export class ClassProgressService {
  constructor(
    private readonly enrollments: EnrollmentsRepository,
    private readonly progressRows: StageProgressRepository,
    private readonly releases: TrailReleasesRepository,
  ) {}

  /** The students of the class now, by nickname. */
  enrolled(classroomId: string): Promise<EnrolledStudent[]> {
    return this.enrollments.activeStudents(classroomId);
  }

  /** The open parts of each student, the ones released to the class included. */
  async rowsOf(classroomId: string, studentIds: readonly string[]): Promise<ProgressRow[]> {
    const [rows, released] = await Promise.all([
      this.progressRows.partRowsOf(classroomId, studentIds),
      this.releases.releasedParts(classroomId),
    ]);
    return studentIds.flatMap((studentId) =>
      openParts(
        rows.filter((r) => r.studentId === studentId),
        released,
      ).map((r) => ({ ...r, studentId })),
    );
  }
}

/**
 * A student who never opened the trail has no rows yet: the first part of the trail is open for
 * them all the same (the student's own screen creates it on the first visit). None with no stage open.
 */
export function rowsWithStart(trail: readonly Stage[], rows: ProgressRow[]): ProgressRow[] {
  const first = firstOpenPart(trail)?.substage;
  if (!first || rows.some((r) => r.substage === first.id)) return rows;
  return [
    ...rows,
    {
      studentId: rows[0]?.studentId ?? '',
      substage: first.id,
      level: 1,
      goodRounds: 0,
      completedAt: null,
      unlockedBy: 'trail',
      cardSeenAt: null,
      createdAt: new Date(0),
    },
  ];
}
