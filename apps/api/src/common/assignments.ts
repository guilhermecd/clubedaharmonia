import { findSubstage } from '@clube/games';
import type { Assignment, AssignmentStudent, Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { addDays, localDate, startOfLocalDay } from '../reports/week.js';

/** An assignment with the students it is for (empty when it is for the whole class). */
export type AssignmentWithStudents = Assignment & { students: Pick<AssignmentStudent, 'studentId'>[] };

/** How long after its due day the teacher still sees an assignment on the class panel. */
export const SHOWN_DAYS_AFTER_DUE = 7;

/** The end of a due day in São Paulo ("2026-12-18" → 23:59:59.999 of that day). */
export function dueAtOf(dueDate: string): Date {
  return new Date(startOfLocalDay(addDays(dueDate, 1)).getTime() - 1);
}

/** The due day back from its instant. */
export function dueDateOf(dueAt: Date | null): string | null {
  return dueAt ? localDate(dueAt) : null;
}

/** Has its due day passed (São Paulo)? */
export function isOverdue(dueAt: Date, now: Date): boolean {
  return localDate(dueAt) < localDate(now);
}

/** Is this assignment for this student? */
export function isFor(assignment: AssignmentWithStudents, studentId: string): boolean {
  return assignment.allStudents || assignment.students.some((s) => s.studentId === studentId);
}

/** Parts of an assignment in trail order. */
export function inTrailOrder(substages: readonly string[]): string[] {
  const order = (id: string) => {
    const found = findSubstage(id);
    return found ? Number(found.stage.id.slice(1)) * 100 + found.index : Number.MAX_SAFE_INTEGER;
  };
  return [...substages].sort((a, b) => order(a) - order(b));
}

/** Not cancelled, and due today or later (or up to `graceDays` days ago). */
function running(now: Date, graceDays = 0): Prisma.AssignmentWhereInput {
  return {
    deletedAt: null,
    game: 'trail',
    dueAt: { gte: startOfLocalDay(addDays(localDate(now), -graceDays)) },
  };
}

/**
 * The class's assignments still running (due today or later), newest first; with
 * `graceDays`, also those due up to that many days ago (the teacher still follows them).
 */
export function runningAssignments(
  prisma: PrismaService,
  classroomsId: string,
  now: Date,
  graceDays = 0,
): Promise<AssignmentWithStudents[]> {
  return prisma.assignment.findMany({
    where: { classroomsId, ...running(now, graceDays) },
    include: { students: { where: { deletedAt: null }, select: { studentId: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

/** The first of `runningAssignments` of each class, in one query (the list of classes). */
export async function newestRunning(
  prisma: PrismaService,
  classroomIds: readonly string[],
  now: Date,
  graceDays = 0,
): Promise<Map<string, Pick<Assignment, 'stage' | 'dueAt'>>> {
  const newest = await prisma.assignment.findMany({
    where: { classroomsId: { in: [...classroomIds] }, ...running(now, graceDays) },
    select: { classroomsId: true, stage: true, dueAt: true },
    orderBy: { createdAt: 'desc' },
    distinct: ['classroomsId'],
  });
  return new Map(newest.map((a) => [a.classroomsId, a]));
}
