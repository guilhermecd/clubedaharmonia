import { Injectable, Logger } from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { AnswersRepository } from '../repositories/answers.repository.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { GameSessionsRepository } from '../repositories/game-sessions.repository.js';
import { weekOf } from './week.js';
import { type StoredNote, type WeeklyReport, buildWeeklyReport, noteOfAnswer } from './weekly-report.js';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    private readonly classrooms: ClassroomsService,
    private readonly enrollments: EnrollmentsRepository,
    private readonly sessions: GameSessionsRepository,
    private readonly answers: AnswersRepository,
  ) {}

  /**
   * This week's report of a class the teacher manages (404 otherwise). Counts only rounds
   * recorded for this class by its enrolled students; teacher trials never count.
   */
  async weekly(user: AuthUser, classroomId: string, now: Date = new Date()): Promise<WeeklyReport> {
    const classroom = await this.classrooms.findManaged(user, classroomId);
    const week = weekOf(now);

    const enrollments = await this.enrollments.activeStudents(classroom.id);
    const studentIds = enrollments.map((e) => e.studentId);
    const [sessions, lastAt] = await Promise.all([
      this.sessions.classRoundsBetween(classroom.id, studentIds, week.start, week.end),
      this.answers.lastAnsweredAt(classroom.id),
    ]);

    return buildWeeklyReport(
      week,
      now,
      enrollments.map((e) => ({ ...e, lastAnsweredAt: lastAt.get(e.studentId) ?? null })),
      sessions.map((s) => ({
        ...s,
        answers: s.answers.map((a) => ({
          createdAt: a.createdAt,
          isCorrect: a.isCorrect,
          // the hardest notes are the ones read on the staff (T3.3 to T3.6)
          note: this.noteOf(a.question, s.studentId),
        })),
      })),
    );
  }

  /** The note of an answer; one stored in an unknown shape is left out and reported. */
  private noteOf(question: unknown, studentId: string): StoredNote | undefined {
    const note = noteOfAnswer(question);
    if (note !== false) return note;
    this.logger.warn(`an answer of student ${studentId}: its note does not fit, left out of the report`);
    return undefined;
  }
}
