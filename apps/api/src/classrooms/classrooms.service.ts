import { Injectable, NotFoundException } from '@nestjs/common';
import { SHOWN_DAYS_AFTER_DUE, dueDateOf, isOverdue, runningFrom } from '../common/assignments.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { generateInviteCode, generatePin } from '../common/codes.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { hashSecret } from '../common/secrets.js';
import type { Classroom } from '../generated/prisma/client.js';
import { AnswersRepository } from '../repositories/answers.repository.js';
import { AssignmentsRepository } from '../repositories/assignments.repository.js';
import { ClassroomsRepository } from '../repositories/classrooms.repository.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { SchoolsRepository } from '../repositories/schools.repository.js';
import { UsersRepository } from '../repositories/users.repository.js';
import type {
  ClassroomDto,
  ClassroomListItemDto,
  ClassroomStudentDto,
  CreateClassroomDto,
  NewPinDto,
} from './dto/classroom.dto.js';

const INVITE_CODE_ATTEMPTS = 5;

function toDto(c: Classroom): ClassroomDto {
  return { id: c.id, schoolId: c.schoolsId, name: c.name, inviteCode: c.inviteCode, maxAccidentals: c.maxAccidentals };
}

/**
 * Classrooms: creating one, the lists of the teacher and of the student, the students of a class,
 * a new PIN, and who manages each class (`findManaged`, the access rule of every teacher route).
 */
@Injectable()
export class ClassroomsService {
  constructor(
    private readonly classrooms: ClassroomsRepository,
    private readonly schools: SchoolsRepository,
    private readonly enrollments: EnrollmentsRepository,
    private readonly assignments: AssignmentsRepository,
    private readonly answers: AnswersRepository,
    private readonly users: UsersRepository,
  ) {}

  /** A teacher opens a classroom in a school where they work, and teaches it. */
  async create(user: AuthUser, dto: CreateClassroomDto): Promise<ClassroomDto> {
    const member = await this.schools.findMembership(dto.schoolId, user.id);
    if (!member) throw new NotFoundException('school not found');

    for (let attempt = 1; ; attempt++) {
      try {
        const classroom = await this.classrooms.create({
          schoolsId: dto.schoolId,
          teacherId: user.id,
          name: dto.name,
          inviteCode: generateInviteCode(),
          maxAccidentals: dto.maxAccidentals ?? 7,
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
    const classrooms = isTeacher
      ? await this.classrooms.listManaged(user.id)
      : await this.classrooms.listEnrolled(user.id);
    const tasks = isTeacher
      ? await this.assignments.newestRunning(
          classrooms.map((c) => c.id),
          runningFrom(now, SHOWN_DAYS_AFTER_DUE),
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
      this.enrollments.listActive(classroomId),
      this.answers.lastAnsweredAt(classroomId),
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
    const enrollment = await this.enrollments.findActive(classroomId, studentId);
    if (!enrollment) throw new NotFoundException('student not found in this classroom');

    const pin = generatePin();
    await this.users.setPin(studentId, await hashSecret(pin));
    return { pin };
  }

  /** The classroom, if this teacher manages it (as its teacher, or owner/coordinator of the school); else 404. */
  async findManaged(user: AuthUser, classroomId: string): Promise<Classroom> {
    const classroom = await this.classrooms.findManaged(classroomId, user.id);
    if (!classroom) throw new NotFoundException('classroom not found');
    return classroom;
  }
}
