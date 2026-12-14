import { ForbiddenException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from './auth/auth-user.js';

/**
 * The class a student is playing for: the one in the token (the class code used to log in).
 * Older tokens carry none; then the student's only active class is used, and with more
 * than one the student is asked to log in again (403).
 */
export async function studentClassroom(prisma: PrismaService, user: AuthUser): Promise<string> {
  const enrollments = await prisma.enrollment.findMany({
    where: {
      studentId: user.id,
      leftAt: null,
      deletedAt: null,
      classroom: { deletedAt: null },
      ...(user.classroomId ? { classroomsId: user.classroomId } : {}),
    },
    select: { classroomsId: true },
  });
  const only = enrollments.length === 1 ? enrollments[0] : undefined;
  if (!only) throw new ForbiddenException('log in again with the class code');
  return only.classroomsId;
}
