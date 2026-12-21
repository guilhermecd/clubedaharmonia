import { estimateParts, minimumRounds, saoPauloDate } from '@clube/games';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import {
  SHOWN_DAYS_AFTER_DUE,
  dueAtOf,
  dueDateOf,
  inTrailOrder,
  isFor,
  isOverdue,
  runningFrom,
} from '../common/assignments.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { TransactionHost } from '../prisma/transaction-host.js';
import { type AssignmentWithStudents, AssignmentsRepository } from '../repositories/assignments.repository.js';
import type { EnrolledStudent } from '../repositories/enrollments.repository.js';
import { GameSessionsRepository } from '../repositories/game-sessions.repository.js';
import { StageCatalog } from '../trail/stage-catalog.js';
import { TrailReleaseService } from '../trail/trail-release.service.js';
import { ClassProgressService, type ProgressRow } from './class-progress.service.js';
import type {
  AssignmentDraftDto,
  AssignmentDto,
  AssignmentListItemDto,
  AssignmentStatus,
  CreateAssignmentDto,
  CreatedAssignmentDto,
  CurrentAssignmentDto,
} from './dto/teaching.dto.js';

/**
 * "Passar tarefa": the teacher gives parts of a stage until a day, to the class or some students,
 * and follows who did them. Only for a class the teacher manages (404 otherwise).
 */
@Injectable()
export class AssignmentsService {
  constructor(
    private readonly classrooms: ClassroomsService,
    private readonly classProgress: ClassProgressService,
    private readonly release: TrailReleaseService,
    private readonly assignments: AssignmentsRepository,
    private readonly sessions: GameSessionsRepository,
    private readonly transaction: TransactionHost,
    private readonly catalog: StageCatalog,
  ) {}

  /** The parts of a stage for the task form: which the whole class has done, and the students. */
  async draft(user: AuthUser, classroomId: string, stageId: string): Promise<AssignmentDraftDto> {
    await this.classrooms.findManaged(user, classroomId);
    const stage = this.catalog.findStage(stageId);
    if (!stage) throw new NotFoundException('no such stage');
    const students = await this.classProgress.enrolled(classroomId);
    const rows = await this.classProgress.rowsOf(
      classroomId,
      students.map((s) => s.studentId),
    );
    const inStage = (r: ProgressRow) => stage.substages.some((s) => s.id === r.substage);
    return {
      stage: stage.id,
      parts: stage.substages.map((s) => ({
        substage: s.id,
        ready: s.assetsReady,
        doneByAll:
          students.length > 0 &&
          students.every((st) =>
            rows.some((r) => r.studentId === st.studentId && r.substage === s.id && r.completedAt),
          ),
        rounds: minimumRounds(s),
      })),
      students: students.map((s) => ({
        ...s,
        reachedStage: rows.some((r) => r.studentId === s.studentId && inStage(r)),
      })),
    };
  }

  /**
   * Gives a task: parts of one stage, until a day, for the class or some students. With
   * "Abrir a etapa para quem ainda não chegou nela", the first part opens for them in the same
   * transaction: never a task without the parts it promised to open.
   */
  async createAssignment(
    user: AuthUser,
    classroomId: string,
    dto: CreateAssignmentDto,
    now = new Date(),
  ): Promise<CreatedAssignmentDto> {
    await this.classrooms.findManaged(user, classroomId);
    const stage = this.catalog.findStage(dto.stage);
    if (!stage) throw new NotFoundException('no such stage');
    const parts = inTrailOrder([...new Set(dto.substages)]);
    for (const id of parts) {
      const found = this.catalog.findSubstage(id);
      if (!found || found.stage.id !== stage.id) throw new BadRequestException(`${id} is not a part of ${stage.id}`);
      if (!found.substage.assetsReady) throw new BadRequestException(`${id} is not ready yet`);
    }
    if (dto.dueDate < saoPauloDate(now)) throw new BadRequestException('the due day has passed');

    const students = await this.classProgress.enrolled(classroomId);
    const chosen = dto.studentIds ? [...new Set(dto.studentIds)] : null;
    if (chosen && chosen.some((id) => !students.some((s) => s.studentId === id))) {
      throw new NotFoundException('student not found in this classroom');
    }

    const { created, opened } = await this.transaction.run(async () => {
      const created = await this.assignments.create({
        classroomsId: classroomId,
        createdBy: user.id,
        stage: stage.id,
        substages: parts,
        opensStage: dto.openStage,
        dueAt: dueAtOf(dto.dueDate),
        studentIds: chosen,
      });
      if (!dto.openStage) return { created, opened: 0 };
      // "Abrir a etapa para quem ainda não chegou nela": the first part of the task
      const targets = chosen ?? students.map((s) => s.studentId);
      const rows = await this.classProgress.rowsOf(classroomId, targets);
      const notThere = targets.filter(
        (id) => !rows.some((r) => r.studentId === id && stage.substages.some((s) => s.id === r.substage)),
      );
      if (notThere.length === 0) return { created, opened: 0 };
      const { opened } = await this.release.unlock(user, classroomId, { substage: parts[0]!, studentIds: notThere });
      return { created, opened };
    });
    return { ...(await this.withProgress(created, students, now)), opened };
  }

  /** Every task of the class, newest first; the cancelled ones do not show. */
  async listAssignments(user: AuthUser, classroomId: string, now = new Date()): Promise<AssignmentListItemDto[]> {
    await this.classrooms.findManaged(user, classroomId);
    const students = await this.classProgress.enrolled(classroomId);
    const [assignments, rows] = await Promise.all([
      this.assignments.listForClass(classroomId),
      this.classProgress.rowsOf(
        classroomId,
        students.map((s) => s.studentId),
      ),
    ]);
    const completed = new Set(rows.filter((r) => r.completedAt).map((r) => `${r.studentId} ${r.substage}`));
    return assignments.map((a) => {
      const targets = students.filter((s) => isFor(a, s.studentId));
      return {
        id: a.id,
        stage: a.stage!,
        substages: a.substages,
        dueDate: dueDateOf(a.dueAt)!,
        overdue: isOverdue(a.dueAt!, now),
        allStudents: a.allStudents,
        studentCount: targets.length,
        doneCount: targets.filter((s) => a.substages.every((id) => completed.has(`${s.studentId} ${id}`))).length,
        createdAt: a.createdAt,
      };
    });
  }

  /** The task shown on the class panel: the newest one due today or later (or a few days ago). */
  async currentAssignment(user: AuthUser, classroomId: string, now = new Date()): Promise<CurrentAssignmentDto> {
    await this.classrooms.findManaged(user, classroomId);
    const [latest] = await this.assignments.running(classroomId, runningFrom(now, SHOWN_DAYS_AFTER_DUE));
    if (!latest) return { assignment: null };
    return { assignment: await this.withProgress(latest, await this.classProgress.enrolled(classroomId), now) };
  }

  /**
   * Cancels a task. Nothing the students did changes: the parts it opened stay open and the
   * rounds count. An earlier task still on time shows again.
   */
  async cancelAssignment(user: AuthUser, classroomId: string, assignmentId: string, now = new Date()): Promise<void> {
    await this.classrooms.findManaged(user, classroomId);
    if (!(await this.assignments.cancel(assignmentId, classroomId, now))) {
      throw new NotFoundException('task not found in this classroom');
    }
  }

  private async withProgress(
    assignment: AssignmentWithStudents,
    students: EnrolledStudent[],
    now: Date,
  ): Promise<AssignmentDto> {
    const targets = students.filter((s) => isFor(assignment, s.studentId));
    const ids = targets.map((s) => s.studentId);
    const [rows, played] = await Promise.all([
      this.classProgress.rowsOf(assignment.classroomsId, ids),
      // trail rounds of the task's parts since it was given
      this.sessions.studentsWhoPlayed(assignment.classroomsId, ids, assignment.substages, assignment.createdAt),
    ]);
    const studentsDto = targets.map((s) => {
      const doneParts = assignment.substages.filter((id) =>
        rows.some((r) => r.studentId === s.studentId && r.substage === id && r.completedAt),
      ).length;
      const status: AssignmentStatus =
        doneParts === assignment.substages.length
          ? 'done'
          : doneParts > 0 || played.includes(s.studentId)
            ? 'inProgress'
            : 'notStarted';
      return { ...s, status, doneParts };
    });
    const count = (status: AssignmentStatus) => studentsDto.filter((s) => s.status === status).length;
    return {
      id: assignment.id,
      stage: assignment.stage!,
      substages: assignment.substages,
      dueDate: dueDateOf(assignment.dueAt)!,
      overdue: isOverdue(assignment.dueAt!, now),
      allStudents: assignment.allStudents,
      estimate: estimateParts(assignment.substages),
      doneCount: count('done'),
      inProgressCount: count('inProgress'),
      notStartedCount: count('notStarted'),
      students: studentsDto,
    };
  }
}
