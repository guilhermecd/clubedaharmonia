import {
  type KeyboardView,
  type PublicQuestion,
  type TrailAnswer,
  type TrailQuestion,
  ROUND_LENGTH,
  answerFits,
  drawTrailRound,
  drawTrebleReadingRound,
  gradeAnswer,
  newSeed,
  publicQuestion,
} from '@clube/games';
import type { PitchedNote } from '@clube/theory';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { isUniqueViolation } from '../common/prisma-errors.js';
import { studentClassroom } from '../common/student-classroom.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { TrailRoundDto } from '../trail/dto/trail.dto.js';
import { TrailService } from '../trail/trail.service.js';
import type { AnswerResultDto, LightningRoundDto, LightningStage, SubmitAnswerDto } from './dto/lightning-round.dto.js';
import type { KeyboardViewDto, TrailQuestionDto } from './dto/trail-question.dto.js';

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
      questions: drawTrailRound(plan.substage.id, plan.level, seed).map((q) => questionDto(publicQuestion(q))),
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

    // free Lightning rounds have no part: they are the T3 staff reading
    const question = drawTrailRound(session.substage ?? 'T3.1', session.level ?? 1, session.seed)[dto.position];
    if (!question) throw new ConflictException('no such question');
    const answer: TrailAnswer | undefined =
      dto.keys !== undefined
        ? { keys: dto.keys }
        : dto.optionIndex !== undefined
          ? { optionIndex: dto.optionIndex }
          : undefined;
    if (!answer || !answerFits(question, answer)) {
      throw new BadRequestException(
        question.kind === 'find' ? `send keys: ${question.taps} key(s)` : 'send optionIndex: one of the 4 options',
      );
    }
    const grade = gradeAnswer(question, answer);
    const isCorrect = grade.result === 'correct';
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
            answer: { ...answer, result: grade.result },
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
    const result: AnswerResultDto = {
      isCorrect,
      result: grade.result,
      ...(grade.correctIndex !== undefined ? { correctIndex: grade.correctIndex } : {}),
      ...(grade.correctKeys ? { correctKeys: [...grade.correctKeys] } : {}),
      finished,
      correctCount,
    };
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

const pitched = (p: PitchedNote) => ({ letter: p.note.letter, accidental: p.note.accidental, octave: p.octave });
const natural = (letter: string) => ({ letter, accidental: 0 });
const keyboardDto = (k: KeyboardView): KeyboardViewDto => ({
  first: pitched(k.first),
  whiteKeys: k.whiteKeys,
  labels: k.labels,
  lit: [...k.lit],
});

/** A trail question as the API sends it (no answer in it). */
export function questionDto(q: PublicQuestion): TrailQuestionDto {
  if (q.kind === 'staff')
    return { kind: q.kind, index: q.index, note: pitched(q.note), options: q.options.map(natural) };
  if (q.kind === 'find') {
    return { kind: q.kind, index: q.index, keyboard: keyboardDto(q.keyboard), prompt: { ...q.prompt }, taps: q.taps };
  }
  if (q.kind === 'listen') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.prompt,
      sounds: q.sounds.map((s) => ({ events: s.events.map((e) => ({ ...e })) })),
      answers: q.options.map((o) =>
        o.kind === 'contour'
          ? { kind: o.kind, heights: [...o.value] }
          : o.kind === 'names'
            ? { kind: o.kind, letters: [...o.value] }
            : { kind: o.kind, value: o.value },
      ),
      ...(q.startLetter ? { startLetter: q.startLetter } : {}),
      ...(q.melodyKeys ? { melodyKeys: [...q.melodyKeys] } : {}),
    };
  }
  const st = q.stimulus;
  return {
    kind: q.kind,
    index: q.index,
    options: q.options.map(natural),
    stimulus:
      st.type === 'key'
        ? { type: st.type, keyboard: keyboardDto(st.keyboard) }
        : st.type === 'gap'
          ? { type: st.type, sequence: st.sequence.map((l) => l ?? '') }
          : { type: st.type, letter: st.letter },
  };
}

/**
 * What is stored in `answers.question`: the whole question with its answer. Staff questions
 * keep `note` at the top, which the weekly report reads.
 */
function questionJson(q: TrailQuestion) {
  return JSON.parse(JSON.stringify(q.kind === 'staff' ? { ...q, note: pitched(q.note) } : q)) as object;
}
