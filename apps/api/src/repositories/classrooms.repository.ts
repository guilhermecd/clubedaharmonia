import { Injectable } from '@nestjs/common';
import type { Classroom, Prisma, ProgressionModel } from '../generated/prisma/client.js';
import { TransactionHost } from '../prisma/transaction-host.js';

/** A classroom with how many students are in it now. */
export type ClassroomWithCount = Classroom & { _count: { enrollments: number } };

/**
 * Who manages a classroom: its teacher, or the owner or a coordinator of its school.
 * Classrooms the user cannot see answer 404, so their existence does not leak.
 */
function managedBy(userId: string): Prisma.ClassroomWhereInput {
  return {
    deletedAt: null,
    OR: [
      { teacherId: userId },
      { school: { members: { some: { usersId: userId, role: { in: ['owner', 'coordinator'] }, deletedAt: null } } } },
    ],
  };
}

const withStudentCount = {
  _count: { select: { enrollments: { where: { leftAt: null, deletedAt: null } } } },
} satisfies Prisma.ClassroomInclude;

/** Classrooms, and who may manage each one. */
@Injectable()
export class ClassroomsRepository {
  constructor(private readonly db: TransactionHost) {}

  create(data: {
    schoolsId: string;
    teacherId: string;
    name: string;
    inviteCode: string;
    maxAccidentals: number;
  }): Promise<Classroom> {
    return this.db.client.classroom.create({ data });
  }

  /** The classroom, if this user manages it (as its teacher, or owner/coordinator of the school). */
  findManaged(classroomId: string, userId: string): Promise<Classroom | null> {
    return this.db.client.classroom.findFirst({ where: { id: classroomId, ...managedBy(userId) } });
  }

  /** The classrooms a teacher manages, by name. */
  listManaged(userId: string): Promise<ClassroomWithCount[]> {
    return this.db.client.classroom.findMany({
      where: managedBy(userId),
      orderBy: { name: 'asc' },
      include: withStudentCount,
    });
  }

  /** The classrooms a student is in now, by name. */
  listEnrolled(studentId: string): Promise<ClassroomWithCount[]> {
    return this.db.client.classroom.findMany({
      where: { deletedAt: null, enrollments: { some: { studentId, leftAt: null, deletedAt: null } } },
      orderBy: { name: 'asc' },
      include: withStudentCount,
    });
  }

  /** A classroom that was not deleted, by its invite code (already normalized). */
  findByInviteCode(inviteCode: string): Promise<Classroom | null> {
    return this.db.client.classroom.findFirst({ where: { inviteCode, deletedAt: null } });
  }

  /** The passing rule the class uses now. */
  async progressionModelOf(classroomId: string): Promise<ProgressionModel> {
    const classroom = await this.db.client.classroom.findUniqueOrThrow({
      where: { id: classroomId },
      select: { progressionModel: true },
    });
    return classroom.progressionModel;
  }
}
