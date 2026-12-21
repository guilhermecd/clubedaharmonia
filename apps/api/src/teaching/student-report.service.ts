import { TRAIL_RULES, nextClosedPart } from '@clube/games';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import { dueDateOf, isFor, runningFrom } from '../common/assignments.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { ReviewService } from '../games/review.service.js';
import { toReviewItemDto } from '../modes/review-item.mapper.js';
import { localDate, weekOf } from '../reports/week.js';
import { AssignmentsRepository } from '../repositories/assignments.repository.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { GameSessionsRepository } from '../repositories/game-sessions.repository.js';
import { currentStageIndex, stageSummary } from '../trail/trail-map.js';
import { StageCatalog } from '../trail/stage-catalog.js';
import { ClassProgressService, rowsWithStart } from './class-progress.service.js';
import type { StudentReportDto, StudentRoundDto } from './dto/teaching.dto.js';

const LAST_ROUNDS = 10;
const MOST_MISSED = 3;

/** One student's report for the teacher: where they are, the task, this week, the Revisão and the last rounds. */
@Injectable()
export class StudentReportService {
  constructor(
    private readonly classrooms: ClassroomsService,
    private readonly classProgress: ClassProgressService,
    private readonly review: ReviewService,
    private readonly enrollments: EnrollmentsRepository,
    private readonly sessions: GameSessionsRepository,
    private readonly assignments: AssignmentsRepository,
    private readonly catalog: StageCatalog,
  ) {}

  /** One student of the class: where they are, the task, this week, the Revisão and the last rounds. */
  async studentReport(
    user: AuthUser,
    classroomId: string,
    studentId: string,
    now = new Date(),
  ): Promise<StudentReportDto> {
    const classroom = await this.classrooms.findManaged(user, classroomId);
    const enrollment = await this.enrollments.findActive(classroomId, studentId);
    if (!enrollment) throw new NotFoundException('student not found in this classroom');

    const week = weekOf(now);
    const [rawRows, weekSessions, last, reviewItems, running] = await Promise.all([
      this.classProgress.rowsOf(classroomId, [studentId]),
      this.sessions.studentRoundsBetween(studentId, classroomId, week.start, week.end),
      this.sessions.lastFinished(studentId, classroomId, LAST_ROUNDS),
      // errors kept from content 1.0 whose question left the app (stems) are history, not shown
      this.review.openItems(studentId, classroomId),
      this.assignments.running(classroomId, runningFrom(now)),
    ]);
    const trail = this.catalog.trail();
    const rows = rowsWithStart(trail, rawRows);
    const task = running.find((a) => isFor(a, studentId));

    const stages = trail.map((stage) => stageSummary(stage, rows));
    const index = currentStageIndex(stages, rows, task?.stage ?? undefined);
    const open = stages[index];
    const placeId = open?.currentNumber ? trail[index]!.substages[open.currentNumber - 1]!.id : null;
    const placeRow = rows.find((r) => r.substage === placeId);

    const seconds = weekSessions.reduce((sum, s) => {
      if (s.finishedAt && s.durationSeconds !== null) return sum + s.durationSeconds;
      const lastAnswer = s.answers[0]?.createdAt;
      return sum + (lastAnswer ? Math.max(0, (lastAnswer.getTime() - s.startedAt.getTime()) / 1000) : 0);
    }, 0);
    const days = new Set(weekSessions.map((s) => localDate(s.startedAt)));

    const rounds: StudentRoundDto[] = last.map((s) => ({
      at: s.finishedAt!,
      mode: s.mode,
      substage: s.substage,
      level: s.level,
      stage: s.stage,
      correct: s.correctCount,
      total: s.correctCount + s.wrongCount,
      result: s.mode !== 'trail' ? 'practice' : s.correctCount >= TRAIL_RULES.passScore ? 'passed' : 'repeat',
    }));

    return {
      studentId,
      nickname: enrollment.nickname,
      classroomName: classroom.name,
      place: placeId ? { substage: placeId, level: placeRow?.level ?? 1 } : null,
      task:
        task && task.stage
          ? {
              stage: task.stage,
              doneParts: task.substages.filter((id) => rows.some((r) => r.substage === id && r.completedAt)).length,
              totalParts: task.substages.length,
              dueDate: dueDateOf(task.dueAt)!,
            }
          : null,
      daysThisWeek: days.size,
      minutesThisWeek: Math.round(seconds / 60),
      reviewCount: reviewItems.length,
      mostMissed: reviewItems.slice(0, MOST_MISSED).map(toReviewItemDto),
      rounds,
      nextSubstage: nextClosedPart(trail, new Set(rows.map((r) => r.substage)), placeId)?.id ?? null,
    };
  }
}
