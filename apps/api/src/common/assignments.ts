import { findSubstage } from '@clube/games';
import type { AssignmentWithStudents } from '../repositories/assignments.repository.js';
import { addDays, localDate, startOfLocalDay } from '../reports/week.js';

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

/**
 * From when a task is still running: due today or later (São Paulo), or up to `graceDays` days
 * ago (the teacher still follows it on the class panel).
 */
export function runningFrom(now: Date, graceDays = 0): Date {
  return startOfLocalDay(addDays(localDate(now), -graceDays));
}
