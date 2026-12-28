import {
  CONTENT_VERSION,
  answerFits,
  gradeAnswer,
  isPlayableLevel,
  isPlayableSubstage,
  newSeed,
  MEMORY_ROUNDS,
  plannedTrailRound,
  type RecentRounds,
  VARIANT_NAMES,
  type VariantName,
  variantsOf,
} from '@clube/games';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { TransactionHost } from '../prisma/transaction-host.js';
import { AnswersRepository } from '../repositories/answers.repository.js';
import { GameSessionsRepository, type SessionWithAnswerCount } from '../repositories/game-sessions.repository.js';
import type { TrailRoundDto } from '../trail/dto/trail.dto.js';
import { TrailService } from '../trail/trail.service.js';
import { StageCatalog } from '../trail/stage-catalog.js';
import { answerHelp, answerResult, evidenceOf, questionJson, sameAnswer, trailAnswer } from './answer-record.js';
import { recordedAnswers } from './recorded-answers.js';
import type { AnswerResultDto, SubmitAnswerDto } from './dto/answer.dto.js';
import type { MixedRoundDto } from './dto/mixed-round.dto.js';
import { mixedRoundDto, trailRoundDto } from './question-dto.mapper.js';
import { ReviewService } from './review.service.js';
import { withinResumeWindow } from './round-recovery.service.js';
import { type PlannedRound, readStoredRound, storedQuestions } from './stored-question.js';

/**
 * Opens rounds and grades answers. The questions are kept with the session, right answers
 * included: the device gets them without the answers, and each answer is graded from the copy
 * kept here. So a round already open stays the same when the app changes how it draws.
 */
@Injectable()
export class GamesService {
  private readonly logger = new Logger(GamesService.name);

  constructor(
    private readonly sessions: GameSessionsRepository,
    private readonly answers: AnswersRepository,
    private readonly review: ReviewService,
    private readonly trail: TrailService,
    private readonly classrooms: ClassroomsService,
    private readonly transaction: TransactionHost,
    private readonly catalog: StageCatalog,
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
    // the right answers alternate their extra places by the rounds already played at this level
    const round = await this.sessions.countFinishedAtLevel({
      studentId: user.id,
      classroomsId: plan.classroomsId,
      substage: plan.substage.id,
      level: plan.level,
      contentVersion: CONTENT_VERSION,
    });
    const recent = await this.recentRounds(user.id, plan.substage.id, plan.level);
    const questions = plannedTrailRound(plan.substage.id, plan.level, seed, round, plan.goodRounds, recent);
    const session = await this.sessions.create({
      studentId: user.id,
      classroomsId: plan.classroomsId,
      seed,
      game: plan.substage.game,
      stage: plan.stage,
      substage: plan.substage.id,
      level: plan.level,
      mode: 'trail',
      contentVersion: CONTENT_VERSION,
      progressionModel: plan.progressionModel,
      questions: storedQuestions(questions),
    });
    return trailRoundDto(session.id, plan.substage, plan.level, questions);
  }

  /**
   * The questions the student met in their last rounds at this level (Fase 11.2), which the draw
   * avoids when it can: a finished round, all of them; a round left halfway, the ones answered
   * and the one that was on screen. A round stored by an older version that does not fit is left
   * out, never guessed (as everywhere stored questions are read).
   */
  private async recentRounds(studentId: string, substage: string, level: number): Promise<RecentRounds> {
    const rounds = await this.sessions.latestAtLevel(
      { studentId, substage, level, contentVersion: CONTENT_VERSION },
      MEMORY_ROUNDS,
    );
    return rounds.flatMap((round) => {
      const stored = readStoredRound(round.questions);
      if (!stored.ok) return [];
      const met = round.finishedAt ? stored.value.length : round._count.answers + 1;
      return [stored.value.slice(0, met).map((q) => q.question)];
    });
  }

  /**
   * Opens a round for a teacher to try a part, at the level they choose, open to the class or
   * not. The session is marked as a trial and tied to no class, so nothing of the class ever
   * counts it: reports, trail progress, Revisão, Desafio do dia.
   * Only a part open in this environment (`StageCatalog`), like every other flow.
   */
  async openTrialRound(
    user: AuthUser,
    classroomId: string | undefined,
    substageId: string,
    level: number,
    seed: number = newSeed(),
    variant?: VariantName,
  ): Promise<TrailRoundDto> {
    // from Trilhas there is no class; from a class, it must be theirs
    if (classroomId) await this.classrooms.findManaged(user, classroomId);
    const found = this.catalog.findSubstage(substageId);
    if (!found) throw new NotFoundException('no such part');
    const { stage, substage } = found;
    if (!substage.assetsReady || !isPlayableSubstage(substage.id))
      throw new ConflictException('this part is not ready yet');
    if (level > substage.levels) throw new BadRequestException(`${substage.id} has ${substage.levels} level(s)`);
    if (!isPlayableLevel(substage.id, level)) throw new ConflictException('this level is not ready yet');
    // T5-O19: the variant a student meets after 0, 1 or 2 good rounds, without recording any
    const variants = variantsOf(substage.id, level);
    if (variant && !variants) throw new BadRequestException(`${substage.id} level ${level} has no variants`);
    const goodRounds = variant ? VARIANT_NAMES.indexOf(variant) : 0;
    if (goodRounds >= Math.max(variants, 1)) throw new BadRequestException(`no variant ${variant} here`);
    const questions = plannedTrailRound(substage.id, level, seed, 0, goodRounds);
    const session = await this.sessions.create({
      studentId: user.id,
      classroomsId: null,
      isTeacherTrial: true,
      seed,
      game: substage.game,
      stage: stage.id,
      substage: substage.id,
      level,
      mode: 'trail',
      contentVersion: CONTENT_VERSION,
      questions: storedQuestions(questions),
    });
    return trailRoundDto(session.id, substage, level, questions);
  }

  /**
   * Opens a round of questions from several parts (Treino livre, Desafio do dia, Revisão).
   * These rounds never move the student on the trail.
   */
  async openPlannedRound(user: AuthUser, round: PlannedRound): Promise<MixedRoundDto> {
    const session = await this.sessions.create({
      studentId: user.id,
      classroomsId: round.classroomsId,
      seed: round.seed,
      game: round.game,
      stage: round.stage ?? null,
      substage: round.substage ?? null,
      mode: round.mode,
      contentVersion: CONTENT_VERSION,
      dailyChallengeDate: round.dailyChallengeDate ?? null,
      questions: storedQuestions(round.questions),
    });
    return mixedRoundDto(session.id, round.questions);
  }

  /**
   * Grades one answer, in order (question 0, then 1...). In one transaction: the answer, the
   * session's counts (the last answer closes it), the Revisão and, at the end of a trail round,
   * the student's progress. All of it is saved, or none of it: an answer that fails can be sent
   * again, and a round is never closed without its progress. The same answer sent again gets the
   * same grade, never recorded twice (`answerAgain`).
   */
  async submitAnswer(user: AuthUser, sessionId: string, dto: SubmitAnswerDto): Promise<AnswerResultDto> {
    const session = await this.sessions.findWithAnswerCount(sessionId);
    if (!session) throw new NotFoundException('game session not found');
    if (session.studentId !== user.id) throw new ForbiddenException();
    if (dto.position < session._count.answers) return this.answerAgain(session, dto);
    if (session.finishedAt || session.seed === null) throw new ConflictException('this round is closed');
    // a round drawn in content 1.0 is history: left open when 2.0 became the official version, it
    // counts as abandoned (an abandoned round never counts), and its answers stay as they were
    if (session.contentVersion !== CONTENT_VERSION) throw new ConflictException('this round is closed');
    if (dto.position > session._count.answers) {
      throw new ConflictException(`expected the answer to question ${session._count.answers}`);
    }
    // opened more than 24 hours ago: no longer taken up again, nor answered (an abandoned round)
    if (!withinResumeWindow(session, new Date())) throw new ConflictException('this round is closed');

    // a trail round opened before its questions were kept cannot be graded any more
    if (session.questions === null) throw new ConflictException('this round is closed');
    const read = readStoredRound(session.questions);
    if (!read.ok) {
      // stored by an older version in a shape this one does not know: never graded by a guess;
      // the round stays as it was (an abandoned round never counts)
      this.logger.error(`game session ${session.id}: stored questions do not fit (${read.problem})`);
      throw new ConflictException('this round can no longer be answered');
    }
    const questions = read.value;
    const planned = questions[dto.position];
    if (!planned) throw new ConflictException('no such question');
    const { question, substage, level } = planned;
    // a stage closed in this environment since the round was drawn (STAGE_AVAILABILITY changed):
    // the round stays as it was, with its answers, and counts as abandoned
    if (!this.catalog.findSubstage(substage)) throw new ConflictException('this round is closed');
    const answer = trailAnswer(dto);
    if (!answer || !answerFits(question, answer)) {
      throw new BadRequestException(answerHelp(question));
    }
    const grade = gradeAnswer(question, answer);
    const isCorrect = grade.result === 'correct';
    const correctCount = session.correctCount + (isCorrect ? 1 : 0);
    const wrongCount = session.wrongCount + (isCorrect ? 0 : 1);
    const now = new Date();
    const finished = dto.position === questions.length - 1;
    const result = answerResult(grade, finished, correctCount);

    try {
      return await this.transaction.run(async () => {
        // the same question answered twice at once: the second insert fails (unique position)
        await this.answers.create({
          gameSessionsId: session.id,
          position: dto.position,
          question: questionJson(question, answer),
          answer: { ...answer, result: grade.result },
          isCorrect,
          result: grade.result,
          ...evidenceOf(planned, answer),
          timeMs: dto.timeMs ?? null,
        });
        await this.sessions.update(session.id, {
          correctCount,
          wrongCount,
          ...(finished
            ? {
                finishedAt: now,
                durationSeconds: Math.round((now.getTime() - session.startedAt.getTime()) / 1000),
                score: correctCount, // no points system yet
              }
            : {}),
        });
        const counts = session.classroomsId !== null && !session.isTeacherTrial;
        if (counts) {
          await this.review.recordAnswer(
            { studentId: session.studentId, classroomsId: session.classroomsId!, mode: session.mode },
            { substage, level, question, answer, isCorrect },
            planned.reviewItemId,
            now,
          );
        }
        // a finished trail round moves the student along the trail (abandoned rounds never get here)
        if (finished && session.mode === 'trail' && !session.isTeacherTrial) {
          result.trail = await this.trail.applyFinishedRound({ ...session, correctCount });
        }
        return result;
      });
    } catch (error) {
      // the same question answered twice at once: the second gets the grade of the first, if it is the same answer
      if (isUniqueViolation(error)) return this.answerAgain(session, dto);
      throw error;
    }
  }

  /**
   * An answer sent again to a question already answered (the grade was lost on the way, a second
   * tap, another tab): the same answer gets the grade it got, and nothing is recorded twice; a
   * different one is refused (409), and the device reads the round again. Without the trail
   * outcome: the round moved the trail once, when it was graded.
   */
  private async answerAgain(session: SessionWithAnswerCount, dto: SubmitAnswerDto): Promise<AnswerResultDto> {
    const answer = trailAnswer(dto);
    const read = session.questions === null ? undefined : readStoredRound(session.questions);
    if (answer && read?.ok) {
      const recorded = recordedAnswers(read.value, await this.answers.ofSession(session.id));
      const given = recorded.ok ? recorded.value.find((r) => r.position === dto.position) : undefined;
      if (given && sameAnswer(given.answer, answer)) return given.grade;
    }
    throw new ConflictException('this question was already answered');
  }
}
