import { Injectable, NotFoundException } from '@nestjs/common';
import { SHOWN_DAYS_AFTER_DUE, dueDateOf, isOverdue, newestRunning } from '../common/assignments.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { lastAnsweredAt } from '../common/last-activity.js';
import { generateInviteCode, generatePin } from '../common/codes.js';
import { isUniqueViolation } from '../common/prisma-errors.js';
import type { Classroom } from '../generated/prisma/client.js';
import type { Prisma } from '../generated/prisma/client.js';
import { hashSecret } from '../common/secrets.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  ClassroomDto,
  ClassroomListItemDto,
  ClassroomStudentDto,
  CreateClassroomDto,
  NewPinDto,
} from './dto/classroom.dto.js';

const INVITE_CODE_ATTEMPTS = 5;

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

function toDto(c: Classroom): ClassroomDto {
  return { id: c.id, schoolId: c.schoolsId, name: c.name, inviteCode: c.inviteCode, maxAccidentals: c.maxAccidentals };
}

@Injectable()
export class ClassroomsService {
  constructor(private readonly prisma: PrismaService) {}

  /** A teacher opens a classroom in a school where they work, and teaches it. */
  async create(user: AuthUser, dto: CreateClassroomDto): Promise<ClassroomDto> {
    const member = await this.prisma.schoolMember.findFirst({
      where: { schoolsId: dto.schoolId, usersId: user.id, deletedAt: null, school: { deletedAt: null } },
    });
    if (!member) throw new NotFoundException('school not found');

    for (let attempt = 1; ; attempt++) {
      try {
        const classroom = await this.prisma.classroom.create({
          data: {
            schoolsId: dto.schoolId,
            teacherId: user.id,
            name: dto.name,
            inviteCode: generateInviteCode(),
            maxAccidentals: dto.maxAccidentals ?? 7,
          },
        });
        return toDto(classroom);
      } catch (error) {
        // invite code collision: try another one
        if (!isUniqueViolation(error) || attempt >= INVITE_CODE_ATTEMPTS) throw error;
      }
    }
  }

  /**
   * Teachers: classrooms they manage, with how many students and the task of each one.
   * Students: classrooms they are enrolled in, without those two.
   */
  async listMine(user: AuthUser, now = new Date()): Promise<ClassroomListItemDto[]> {
    const isTeacher = user.kind === 'teacher';
    const where: Prisma.ClassroomWhereInput = isTeacher
      ? managedBy(user.id)
      : { deletedAt: null, enrollments: { some: { studentId: user.id, leftAt: null, deletedAt: null } } };
    const classrooms = await this.prisma.classroom.findMany({
      where,
      orderBy: { name: 'asc' },
      include: { _count: { select: { enrollments: { where: { leftAt: null, deletedAt: null } } } } },
    });
    const tasks = isTeacher
      ? await newestRunning(
          this.prisma,
          classrooms.map((c) => c.id),
          now,
          SHOWN_DAYS_AFTER_DUE,
        )
      : new Map<string, never>();
    return classrooms.map((c) => {
      const task = tasks.get(c.id);
      return {
        ...toDto(c),
        createdAt: c.createdAt,
        studentCount: isTeacher ? c._count.enrollments : null,
        currentAssignment: task
          ? { stage: task.stage!, dueDate: dueDateOf(task.dueAt)!, overdue: isOverdue(task.dueAt!, now) }
          : null,
      };
    });
  }

  /** One classroom the teacher manages. */
  async getManaged(user: AuthUser, classroomId: string): Promise<ClassroomDto> {
    return toDto(await this.findManaged(user, classroomId));
  }

  async listStudents(user: AuthUser, classroomId: string): Promise<ClassroomStudentDto[]> {
    await this.findManaged(user, classroomId);
    const [enrollments, lastActivity] = await Promise.all([
      this.prisma.enrollment.findMany({
        where: { classroomsId: classroomId, leftAt: null, deletedAt: null },
        orderBy: { nicknameKey: 'asc' },
      }),
      lastAnsweredAt(this.prisma, classroomId),
    ]);
    return enrollments.map((e) => ({
      studentId: e.studentId,
      nickname: e.nickname,
      joinedAt: e.joinedAt,
      lastActivityAt: lastActivity.get(e.studentId) ?? null,
    }));
  }

  /** The teacher gives a student a new PIN (forgotten PIN or locked account). */
  async resetPin(user: AuthUser, classroomId: string, studentId: string): Promise<NewPinDto> {
    await this.findManaged(user, classroomId);
    const enrollment = await this.prisma.enrollment.findFirst({
      where: { classroomsId: classroomId, studentId, leftAt: null, deletedAt: null },
    });
    if (!enrollment) throw new NotFoundException('student not found in this classroom');

    const pin = generatePin();
    await this.prisma.user.update({
      where: { id: studentId },
      data: { pinHash: await hashSecret(pin), failedLogins: 0, lockedUntil: null },
    });
    return { pin };
  }

  /** The classroom, if this teacher manages it (as its teacher, or owner/coordinator of the school); else 404. */
  async findManaged(user: AuthUser, classroomId: string): Promise<Classroom> {
    const classroom = await this.prisma.classroom.findFirst({ where: { id: classroomId, ...managedBy(user.id) } });
    if (!classroom) throw new NotFoundException('classroom not found');
    return classroom;
  }
}
