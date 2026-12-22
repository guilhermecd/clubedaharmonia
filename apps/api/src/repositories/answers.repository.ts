import { Injectable } from '@nestjs/common';
import type { Answer, Prisma } from '../generated/prisma/client.js';
import { TransactionHost } from '../prisma/transaction-host.js';

/** Answers: one per question of a round, with what it is evidence of. */
@Injectable()
export class AnswersRepository {
  constructor(private readonly db: TransactionHost) {}

  /** Records an answer. A second answer to the same question fails (unique: round + position). */
  create(data: Prisma.AnswerUncheckedCreateInput): Promise<Answer> {
    return this.db.client.answer.create({ data });
  }

  /** The answers of a round, in order, as they were graded (to take the round up again). */
  ofSession(gameSessionsId: string): Promise<Pick<Answer, 'position' | 'answer' | 'isCorrect' | 'result'>[]> {
    return this.db.client.answer.findMany({
      where: { gameSessionsId, deletedAt: null },
      orderBy: { position: 'asc' },
      select: { position: true, answer: true, isCorrect: true, result: true },
    });
  }

  /**
   * The last answer ever of each student in a class, whatever the week: the same "last activity"
   * on every screen of the teacher. Teacher trials never count.
   */
  async lastAnsweredAt(classroomId: string): Promise<Map<string, Date>> {
    const last = await this.db.client.$queryRaw<{ studentId: string; last: Date }[]>`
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
}
