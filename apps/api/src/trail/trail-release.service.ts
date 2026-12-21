import { type Stage, type Substage, readySubstages } from '@clube/games';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { TransactionHost } from '../prisma/transaction-host.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { StageProgressRepository } from '../repositories/stage-progress.repository.js';
import { TrailReleasesRepository } from '../repositories/trail-releases.repository.js';
import { StageCatalog } from './stage-catalog.js';
import type { ReleaseTrailDto, ReleasedPartsDto, UnlockResultDto, UnlockTrailDto } from './dto/trail.dto.js';

/** Opening again this soon undoes the closing: the part keeps the date it had. */
const UNDO_MS = 60_000;

/**
 * What the teacher opens on the trail: a part for some students ("abrir para o aluno"), or parts
 * released to the whole class (the checkboxes of "Trilha da turma"). Only for a class they manage.
 */
@Injectable()
export class TrailReleaseService {
  constructor(
    private readonly classrooms: ClassroomsService,
    private readonly enrollments: EnrollmentsRepository,
    private readonly progressRows: StageProgressRepository,
    private readonly releases: TrailReleasesRepository,
    private readonly transaction: TransactionHost,
    private readonly catalog: StageCatalog,
  ) {}

  /**
   * A teacher opens a part, or a whole stage (its first part), for some students of a class
   * they manage, or for the whole class. Parts already open stay as they are.
   */
  async unlock(user: AuthUser, classroomId: string, dto: UnlockTrailDto): Promise<UnlockResultDto> {
    await this.classrooms.findManaged(user, classroomId);
    if (Boolean(dto.stage) === Boolean(dto.substage)) {
      throw new BadRequestException('give either stage or substage');
    }
    let target: { stage: Stage; substage: Substage } | undefined;
    if (dto.substage) {
      const found = this.catalog.findSubstage(dto.substage);
      if (found) target = { stage: found.stage, substage: found.substage };
    } else {
      const stage = this.catalog.findStage(dto.stage!);
      const first = stage ? readySubstages(stage)[0] : undefined;
      if (stage && first) target = { stage, substage: first };
    }
    if (!target) throw new NotFoundException('no such part');
    if (!target.substage.assetsReady) throw new BadRequestException('this part is not ready yet');

    const studentIds = await this.enrollments.studentIds(classroomId, dto.studentIds);
    if (dto.studentIds && studentIds.length !== new Set(dto.studentIds).size) {
      throw new NotFoundException('student not found in this classroom');
    }
    // the new rows and the ones kept by a release, together
    return this.transaction.run(async () => {
      const created = await this.progressRows.addIfAbsent(
        studentIds.map((studentId) => ({
          studentId,
          classroomsId: classroomId,
          stage: target.stage.id,
          substage: target.substage.id,
          unlockedBy: 'teacher' as const,
          unlockedByUserId: user.id,
        })),
      );
      const kept = await this.progressRows.markOpenedByTeacher(classroomId, studentIds, target.substage.id, user.id);
      return { opened: created + kept };
    });
  }

  /**
   * The checkboxes of "Trilha da turma": releases parts to the whole class, or closes them. It
   * is kept on the class, so who joins later has them too. Closing only takes the release away:
   * what the students did stays, and so do the parts they reached or were opened for them.
   */
  async setReleased(
    user: AuthUser,
    classroomId: string,
    dto: ReleaseTrailDto,
    now = new Date(),
  ): Promise<ReleasedPartsDto> {
    await this.classrooms.findManaged(user, classroomId);
    const parts = [...new Set(dto.substages)].map((id) => {
      const found = this.catalog.findSubstage(id);
      if (!found) throw new NotFoundException('no such part');
      if (!found.substage.assetsReady) throw new BadRequestException(`${id} is not ready yet`);
      return { substage: id, stage: found.stage.id };
    });
    if (dto.released) {
      const undoSince = new Date(now.getTime() - UNDO_MS);
      await this.transaction.run(() => this.releases.release(classroomId, parts, user.id, now, undoSince));
    } else {
      await this.releases.close(
        classroomId,
        parts.map((p) => p.substage),
        now,
      );
    }
    const released = await this.releases.releasedParts(classroomId);
    return {
      substages: this.catalog
        .trail()
        .flatMap((s) => s.substages.map((p) => p.id))
        .filter((id) => released.has(id)),
    };
  }
}
