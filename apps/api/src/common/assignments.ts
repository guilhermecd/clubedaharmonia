import { findSubstage } from '@clube/games';
import type { Assignment, AssignmentStudent } from '../generated/prisma/client.js';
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
  const since = startOfLocalDay(addDays(localDate(now), -graceDays));
  return prisma.assignment.findMany({
    where: { classroomsId, deletedAt: null, game: 'trail', dueAt: { gte: since } },
    include: { students: { where: { deletedAt: null }, select: { studentId: true } } },
    orderBy: { createdAt: 'desc' },
  });
}
