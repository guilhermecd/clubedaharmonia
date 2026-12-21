import { Injectable } from '@nestjs/common';
import type { Assignment, AssignmentStudent, Prisma } from '../generated/prisma/client.js';
import { TransactionHost } from '../prisma/transaction-host.js';

/** An assignment with the students it is for (empty when it is for the whole class). */
export type AssignmentWithStudents = Assignment & { students: Pick<AssignmentStudent, 'studentId'>[] };

/** A trail task to give: its parts, until when, for the class or some students. */
export interface NewAssignment {
  classroomsId: string;
  createdBy: string;
  stage: string;
  substages: string[];
  opensStage: boolean;
  dueAt: Date;
  /** null: the whole class. */
  studentIds: string[] | null;
}

const withStudents = {
  students: { where: { deletedAt: null }, select: { studentId: true } },
} satisfies Prisma.AssignmentInclude;

/** Trail tasks the teacher gives ("Passar tarefa"). */
@Injectable()
export class AssignmentsRepository {
  constructor(private readonly db: TransactionHost) {}

  create(task: NewAssignment): Promise<AssignmentWithStudents> {
    const { studentIds, ...data } = task;
    return this.db.client.assignment.create({
      data: {
        ...data,
        title: task.stage,
        game: 'trail',
        allStudents: !studentIds,
        ...(studentIds ? { students: { create: studentIds.map((studentId) => ({ studentId })) } } : {}),
      },
      include: { students: { select: { studentId: true } } },
    });
  }

  /** Every trail task of the class not cancelled, newest first. */
  listForClass(classroomsId: string): Promise<AssignmentWithStudents[]> {
    return this.db.client.assignment.findMany({
      where: { classroomsId, deletedAt: null, game: 'trail', stage: { not: null }, dueAt: { not: null } },
      include: withStudents,
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Trail tasks of the class not cancelled and due from `dueFrom` on, newest first. */
  running(classroomsId: string, dueFrom: Date): Promise<AssignmentWithStudents[]> {
    return this.db.client.assignment.findMany({
      where: { classroomsId, deletedAt: null, game: 'trail', dueAt: { gte: dueFrom } },
      include: withStudents,
      orderBy: { createdAt: 'desc' },
    });
  }

  /** The newest of `running` of each class, in one query (the list of classes). */
  async newestRunning(
    classroomIds: readonly string[],
    dueFrom: Date,
  ): Promise<Map<string, Pick<Assignment, 'stage' | 'dueAt'>>> {
    const newest = await this.db.client.assignment.findMany({
      where: { classroomsId: { in: [...classroomIds] }, deletedAt: null, game: 'trail', dueAt: { gte: dueFrom } },
      select: { classroomsId: true, stage: true, dueAt: true },
      orderBy: { createdAt: 'desc' },
      distinct: ['classroomsId'],
    });
    return new Map(newest.map((a) => [a.classroomsId, a]));
  }

  /** Cancels a task of the class; false when there is no such task (or it was cancelled already). */
  async cancel(id: string, classroomsId: string, at: Date): Promise<boolean> {
    const { count } = await this.db.client.assignment.updateMany({
      where: { id, classroomsId, deletedAt: null },
      data: { deletedAt: at },
    });
    return count === 1;
  }
}
