import { Injectable } from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { lastAnsweredAt } from '../common/last-activity.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { weekOf } from './week.js';
import { type StoredNote, type WeeklyReport, buildWeeklyReport } from './weekly-report.js';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly classrooms: ClassroomsService,
  ) {}

  /**
   * This week's report of a class the teacher manages (404 otherwise). Counts only rounds
   * recorded for this class by its enrolled students; teacher trials never count.
   */
  async weekly(user: AuthUser, classroomId: string, now: Date = new Date()): Promise<WeeklyReport> {
    const classroom = await this.classrooms.findManaged(user, classroomId);
    const week = weekOf(now);

    const enrollments = await this.prisma.enrollment.findMany({
      where: { classroomsId: classroom.id, leftAt: null, deletedAt: null, student: { deletedAt: null } },
      select: { studentId: true, nickname: true },
    });
    const studentIds = enrollments.map((e) => e.studentId);
    const inClass = {
      classroomsId: classroom.id,
      isTeacherTrial: false,
      deletedAt: null,
      studentId: { in: studentIds },
    };

    const [sessions, lastAt] = await Promise.all([
      this.prisma.gameSession.findMany({
        where: { ...inClass, startedAt: { gte: week.start, lt: week.end } },
        select: {
          studentId: true,
          startedAt: true,
          finishedAt: true,
          durationSeconds: true,
          answers: { where: { deletedAt: null }, select: { createdAt: true, isCorrect: true, question: true } },
        },
      }),
      lastAnsweredAt(this.prisma, classroom.id),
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
          note: (a.question as unknown as { note?: StoredNote }).note,
        })),
      })),
    );
  }
}
