import { type TrebleReadingQuestion, ROUND_LENGTH, drawTrebleReadingRound, newSeed } from '@clube/games';
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { isUniqueViolation } from '../common/prisma-errors.js';
import { studentClassroom } from '../common/student-classroom.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { TrailRoundDto } from '../trail/dto/trail.dto.js';
import { TrailService } from '../trail/trail.service.js';
import type { AnswerResultDto, LightningRoundDto, LightningStage, SubmitAnswerDto } from './dto/lightning-round.dto.js';

/** Game id stored in `game_sessions.game`. */
export const LIGHTNING_GAME = 'lightning';

/**
 * Opens rounds and grades answers. The seed stays in the database: the device only gets the
 * questions, and each answer is checked here by redrawing the round from the seed.
 */
@Injectable()
export class GamesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly trail: TrailService,
  ) {}

  /**
   * Opens a trail round for a student: the trail says whether the part is open and which
   * level to play; the round is recorded with its part and level.
   */
  async openTrailRound(
    user: AuthUser,
    substageId: string,
    cardSeen: boolean,
    seed: number = newSeed(),
  ): Promise<TrailRoundDto> {
    const plan = await this.trail.planRound(user, substageId, cardSeen);
    const session = await this.prisma.gameSession.create({
      data: {
        studentId: user.id,
        classroomsId: plan.classroomsId,
        seed,
        game: plan.substage.game,
        stage: plan.stage,
        substage: plan.substage.id,
        level: plan.level,
        mode: 'trail',
      },
    });
    return {
      sessionId: session.id,
      stage: plan.stage,
      substage: plan.substage.id,
      game: plan.substage.game,
      level: plan.level,
      levels: plan.substage.levels,
      questions: publicQuestions(seed),
    };
  }

  /** Opens a Lightning round: records the game session and returns the questions without answers. */
  async openLightningRound(
    user: AuthUser,
    stage: LightningStage,
    seed: number = newSeed(),
  ): Promise<LightningRoundDto> {
    const isTeacherTrial = user.kind === 'teacher';
    const classroomsId = isTeacherTrial ? null : await studentClassroom(this.prisma, user);
    const session = await this.prisma.gameSession.create({
      data: {
        studentId: user.id,
        classroomsId,
        isTeacherTrial,
        seed,
        game: LIGHTNING_GAME,
        stage,
        mode: 'free_practice',
      },
    });
    return { sessionId: session.id, stage, questions: publicQuestions(seed) };
  }

  /**
   * Grades one answer, in order (question 0, then 1...). Records it and keeps the session's
   * counts up to date; the last answer closes the session.
   */
  async submitAnswer(user: AuthUser, sessionId: string, dto: SubmitAnswerDto): Promise<AnswerResultDto> {
    const session = await this.prisma.gameSession.findFirst({
      where: { id: sessionId, deletedAt: null },
      include: { _count: { select: { answers: true } } },
    });
    if (!session) throw new NotFoundException('game session not found');
    if (session.studentId !== user.id) throw new ForbiddenException();
    if (session.finishedAt || session.seed === null) throw new ConflictException('this round is closed');
    if (dto.position !== session._count.answers) {
      throw new ConflictException(`expected the answer to question ${session._count.answers}`);
    }

    const question = drawTrebleReadingRound(session.seed)[dto.position];
    if (!question) throw new ConflictException('no such question');
    const isCorrect = dto.optionIndex === question.correctIndex;
    const correctCount = session.correctCount + (isCorrect ? 1 : 0);
    const wrongCount = session.wrongCount + (isCorrect ? 0 : 1);
    const now = new Date();
    const finished = dto.position === ROUND_LENGTH - 1;

    try {
      await this.prisma.$transaction([
        this.prisma.answer.create({
          data: {
            gameSessionsId: session.id,
            position: dto.position,
            question: questionJson(question),
            answer: { optionIndex: dto.optionIndex },
            isCorrect,
            timeMs: dto.timeMs ?? null,
          },
        }),
        this.prisma.gameSession.update({
          where: { id: session.id },
          data: {
            correctCount,
            wrongCount,
            ...(finished
              ? {
                  finishedAt: now,
                  durationSeconds: Math.round((now.getTime() - session.startedAt.getTime()) / 1000),
                  score: correctCount, // no points system yet
                }
              : {}),
          },
        }),
      ]);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('this question was already answered');
      throw error;
    }
    const result: AnswerResultDto = { isCorrect, correctIndex: question.correctIndex, finished, correctCount };
    // a finished trail round moves the student along the trail (abandoned rounds never get here)
    if (finished && session.mode === 'trail') {
      result.trail = await this.trail.applyFinishedRound({ ...session, correctCount });
    }
    return result;
  }
}

/** The questions of a round as the device sees them: note and options, never the right one. */
export function publicQuestions(seed: number): LightningRoundDto['questions'] {
  return drawTrebleReadingRound(seed).map((q) => ({
    index: q.index,
    note: { letter: q.note.note.letter, accidental: q.note.note.accidental, octave: q.note.octave },
    options: q.options.map((o) => ({ letter: o.letter, accidental: o.accidental })),
  }));
}

/** What is stored in `answers.question`: the note, the options and the right one. */
function questionJson(q: TrebleReadingQuestion) {
  return {
    note: { letter: q.note.note.letter, accidental: q.note.note.accidental, octave: q.note.octave },
    options: q.options.map((o) => ({ letter: o.letter, accidental: o.accidental })),
    correctIndex: q.correctIndex,
  };
}
