import { type Stage, nextClosedPart, readySubstages } from '@clube/games';
import { Injectable } from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import { isFor, runningFrom } from '../common/assignments.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { AssignmentsRepository } from '../repositories/assignments.repository.js';
import { GameSessionsRepository } from '../repositories/game-sessions.repository.js';
import { TrailReleasesRepository } from '../repositories/trail-releases.repository.js';
import { StageCatalog } from '../trail/stage-catalog.js';
import { currentStageIndex, stageSummary } from '../trail/trail-map.js';
import { ClassProgressService, type ProgressRow, rowsWithStart } from './class-progress.service.js';
import type { ClassTrailCellDto, ClassTrailDto } from './dto/teaching.dto.js';

/**
 * "Trilha da turma": what is released and how far the class is in each part, and every student
 * × T1…T12. Only for a class the teacher manages (404 otherwise).
 */
@Injectable()
export class ClassTrailService {
  constructor(
    private readonly classrooms: ClassroomsService,
    private readonly classProgress: ClassProgressService,
    private readonly assignments: AssignmentsRepository,
    private readonly releases: TrailReleasesRepository,
    private readonly sessions: GameSessionsRepository,
    private readonly catalog: StageCatalog,
  ) {}

  /** What is released and how far the class is in each part; and every student × T1…T12: done, where they are, opened by the teacher, closed. */
  async classTrail(user: AuthUser, classroomId: string, now = new Date()): Promise<ClassTrailDto> {
    await this.classrooms.findManaged(user, classroomId);
    const students = await this.classProgress.enrolled(classroomId);
    const ids = students.map((s) => s.studentId);
    const [rows, running, released, played] = await Promise.all([
      this.classProgress.rowsOf(classroomId, ids),
      this.assignments.running(classroomId, runningFrom(now)),
      this.releases.releasedParts(classroomId),
      this.sessions.partsPlayed(classroomId, ids),
    ]);
    const completed = new Set(rows.filter((r) => r.completedAt).map((r) => `${r.studentId} ${r.substage}`));
    const started = new Set([...completed, ...played.map((p) => `${p.studentId} ${p.substage}`)]);
    /** Done: every one of these parts. In progress: played any of them. */
    const countsOf = (parts: string[]) => {
      const done = ids.filter((id) => parts.length > 0 && parts.every((p) => completed.has(`${id} ${p}`))).length;
      const begun = ids.filter((id) => parts.some((p) => started.has(`${id} ${p}`))).length;
      return { doneCount: done, inProgressCount: begun - done, notStartedCount: ids.length - begun };
    };
    const trail = this.catalog.trail();
    return {
      stages: trail.map((stage) => ({
        stage: stage.id,
        ...countsOf(readySubstages(stage).map((s) => s.id)),
        parts: stage.substages.map((s) => ({
          substage: s.id,
          ready: s.assetsReady,
          released: released.has(s.id),
          ...countsOf([s.id]),
        })),
      })),
      students: students.map((s) => {
        const mine = rowsWithStart(
          trail,
          rows.filter((r) => r.studentId === s.studentId),
        );
        const task = running.find((a) => isFor(a, s.studentId));
        const stages = cellsOf(trail, mine, task?.stage ?? undefined);
        const current = stages.find((c) => c.state === 'current')?.substage;
        return {
          ...s,
          stages,
          nextSubstage: nextClosedPart(trail, new Set(mine.map((r) => r.substage)), current)?.id ?? null,
        };
      }),
    };
  }
}

/** The 12 cells of a student on the class trail. */
function cellsOf(trail: readonly Stage[], rows: ProgressRow[], taskStage: string | undefined): ClassTrailCellDto[] {
  const stages = trail.map((stage) => stageSummary(stage, rows));
  const current = currentStageIndex(stages, rows, taskStage);
  return stages.map((s, i) => {
    const stage = trail[i]!;
    const base = { stage: s.stage, openedByTeacher: s.openedByTeacher, substage: null };
    if (s.state === 'comingSoon') return { ...base, state: 'comingSoon' };
    if (s.state === 'done') return { ...base, state: 'done' };
    if (i === current && s.currentNumber !== null) {
      return { ...base, state: 'current', substage: stage.substages[s.currentNumber - 1]!.id };
    }
    if (s.state === 'open') return { ...base, state: s.openedByTeacher ? 'openedByTeacher' : 'open' };
    return { ...base, state: 'locked' };
  });
}
