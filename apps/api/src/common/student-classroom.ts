import { ForbiddenException } from '@nestjs/common';
import type { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import type { AuthUser } from './auth/auth-user.js';

/**
 * The class a student is playing for: the one in the token (the class code used to log in).
 * Older tokens carry none; then the student's only active class is used, and with more
 * than one the student is asked to log in again (403).
 */
export async function studentClassroom(enrollments: EnrollmentsRepository, user: AuthUser): Promise<string> {
  const classes = await enrollments.activeClassroomIds(user.id, user.classroomId);
  if (classes.length !== 1) throw new ForbiddenException('log in again with the class code');
  return classes[0]!;
}
