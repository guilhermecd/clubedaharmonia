import { Injectable } from '@nestjs/common';
import type { Enrollment, User } from '../generated/prisma/client.js';
import { TransactionHost } from '../prisma/transaction-host.js';

/** A student of a class as the teacher's screens list them. */
export interface EnrolledStudent {
  studentId: string;
  nickname: string;
}

/** Who is in each class now: a student, with the nickname chosen in it. */
@Injectable()
export class EnrollmentsRepository {
  constructor(private readonly db: TransactionHost) {}

  create(data: {
    classroomsId: string;
    studentId: string;
    nickname: string;
    nicknameKey: string;
  }): Promise<Enrollment> {
    return this.db.client.enrollment.create({ data });
  }

  /** The student's place in the class now, if they are in it. */
  findActive(classroomId: string, studentId: string): Promise<Enrollment | null> {
    return this.db.client.enrollment.findFirst({
      where: { classroomsId: classroomId, studentId, leftAt: null, deletedAt: null },
    });
  }

  /** Every enrollment of the class now, by nickname. */
  listActive(classroomId: string): Promise<Enrollment[]> {
    return this.db.client.enrollment.findMany({
      where: { classroomsId: classroomId, leftAt: null, deletedAt: null },
      orderBy: { nicknameKey: 'asc' },
    });
  }

  /** The students of the class now whose account was not deleted, by nickname. */
  activeStudents(classroomId: string): Promise<EnrolledStudent[]> {
    return this.db.client.enrollment.findMany({
      where: { classroomsId: classroomId, leftAt: null, deletedAt: null, student: { deletedAt: null } },
      select: { studentId: true, nickname: true },
      orderBy: { nicknameKey: 'asc' },
    });
  }

  /** The ids of the students in the class now; with `among`, only those of them. */
  async studentIds(classroomId: string, among?: readonly string[]): Promise<string[]> {
    const rows = await this.db.client.enrollment.findMany({
      where: {
        classroomsId: classroomId,
        leftAt: null,
        deletedAt: null,
        ...(among ? { studentId: { in: [...among] } } : {}),
      },
      select: { studentId: true },
    });
    return rows.map((r) => r.studentId);
  }

  /** The classes (not deleted) a student is in now; with `classroomId`, only that one. */
  async activeClassroomIds(studentId: string, classroomId?: string): Promise<string[]> {
    const rows = await this.db.client.enrollment.findMany({
      where: {
        studentId,
        leftAt: null,
        deletedAt: null,
        classroom: { deletedAt: null },
        ...(classroomId ? { classroomsId: classroomId } : {}),
      },
      select: { classroomsId: true },
    });
    return rows.map((r) => r.classroomsId);
  }

  /** The enrollment a student logs in with: class code (normalized) and nickname key. */
  findForLogin(inviteCode: string, nicknameKey: string): Promise<(Enrollment & { student: User }) | null> {
    return this.db.client.enrollment.findFirst({
      where: {
        nicknameKey,
        leftAt: null,
        deletedAt: null,
        classroom: { inviteCode, deletedAt: null },
        student: { deletedAt: null },
      },
      include: { student: true },
    });
  }
}
