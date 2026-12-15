import type { PrismaService } from '../prisma/prisma.service.js';

/**
 * The last answer ever of each student in a class, whatever the week: the same "last activity"
 * on every screen of the teacher. Teacher trials never count.
 */
export async function lastAnsweredAt(prisma: PrismaService, classroomId: string): Promise<Map<string, Date>> {
  const last = await prisma.$queryRaw<{ studentId: string; last: Date }[]>`
    select gs.student_id as "studentId", max(a.created_at) as "last"
    from answers a
    join game_sessions gs on gs.id = a.game_sessions_id
    where gs.classrooms_id = ${classroomId}::uuid
      and not gs.is_teacher_trial
      and gs.deleted_at is null
      and a.deleted_at is null
    group by gs.student_id`;
  return new Map(last.map((l) => [l.studentId, l.last]));
}
