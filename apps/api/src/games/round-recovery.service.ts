import { CONTENT_VERSION, saoPauloDate } from '@clube/games';
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { studentClassroom } from '../common/student-classroom.js';
import { AnswersRepository } from '../repositories/answers.repository.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import {
  GameSessionsRepository,
  type SessionWithAnswerCount,
  challengeDay,
} from '../repositories/game-sessions.repository.js';
import { StageCatalog } from '../trail/stage-catalog.js';
import { TrailService } from '../trail/trail.service.js';
import type { ResumableRoundDto, ResumableRoundQueryDto, RoundFlow, RoundStateDto } from './dto/round-state.dto.js';
import { mixedRoundDto, trailRoundDto } from './question-dto.mapper.js';
import { recordedAnswers } from './recorded-answers.js';
import { type StoredQuestion, readStoredRound } from './stored-question.js';

/** How long an interrupted round can be taken up again, from when it was opened. */
export const RESUME_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Whether a round is still within the 24 hours it can be answered in: the same rule to find it, to
 * show it and to take its next answer (`GamesService.submitAnswer`).
 */
export const withinResumeWindow = (session: { startedAt: Date }, now: Date) =>
  now.getTime() - session.startedAt.getTime() <= RESUME_WINDOW_MS;

/** The flow of a round (a teacher's trial is a trail round apart). */
const flowOf = (session: SessionWithAnswerCount): RoundFlow =>
  session.isTeacherTrial ? 'trial' : session.mode === 'assignment' ? 'trail' : session.mode;

/**
 * Taking an interrupted round up again (a page reloaded, the app closed, the connection lost):
 * the round kept by the API, with the same questions in the same order and the answers already
 * recorded, from the next question on. The API is the only source: the device keeps no
 * progress of its own. Only the latest round of a flow, opened in the last 24 hours, still of the
 * content version in force, of stages open in this environment and, for a student, of the class
 * logged in; a trail round only while its part is open at the same level; a Desafio do dia only on
 * its day. Every other round stays as it was and counts as abandoned.
 */
@Injectable()
export class RoundRecoveryService {
  private readonly logger = new Logger(RoundRecoveryService.name);

  constructor(
    private readonly sessions: GameSessionsRepository,
    private readonly answers: AnswersRepository,
    private readonly enrollments: EnrollmentsRepository,
    private readonly trail: TrailService,
    private readonly catalog: StageCatalog,
  ) {}

  /** The round of a flow that can be taken up again, or null. */
  async resumable(user: AuthUser, query: ResumableRoundQueryDto, now = new Date()): Promise<ResumableRoundDto> {
    const latest = await this.sessions.latestOfFlow(await this.flowWhere(user, query, now));
    if (!latest || latest.finishedAt || !withinResumeWindow(latest, now)) return { round: null };
    const state = await this.stateOf(user, latest, now);
    return { round: state.status === 'open' ? state : null };
  }

  /** A round of the user as the API keeps it (to follow it from another tab, or after a refused answer). */
  async state(user: AuthUser, sessionId: string, now = new Date()): Promise<RoundStateDto> {
    const session = await this.sessions.findWithAnswerCount(sessionId);
    if (!session) throw new NotFoundException('game session not found');
    if (session.studentId !== user.id) throw new ForbiddenException();
    return this.stateOf(user, session, now);
  }

  /** Which rounds belong to the flow asked for. */
  private async flowWhere(user: AuthUser, query: ResumableRoundQueryDto, now: Date) {
    if (query.flow === 'trial') {
      if (user.kind !== 'teacher') throw new ForbiddenException('only teachers try rounds');
      if (!query.substage || !query.level) throw new BadRequestException('give substage and level');
      return {
        studentId: user.id,
        mode: 'trail' as const,
        isTeacherTrial: true,
        substage: query.substage,
        level: query.level,
      };
    }
    if (user.kind !== 'student') throw new ForbiddenException('only students');
    const student = {
      studentId: user.id,
      isTeacherTrial: false,
      classroomsId: await studentClassroom(this.enrollments, user),
    };
    switch (query.flow) {
      case 'trail':
        if (!query.substage) throw new BadRequestException('give substage');
        return { ...student, mode: 'trail' as const, substage: query.substage };
      case 'free_practice':
        // a round of one part is found by its part; a round of a game of the stage never takes one of a part
        if (query.substage) return { ...student, mode: 'free_practice' as const, substage: query.substage };
        if (!query.stage || !query.game) throw new BadRequestException('give stage and game, or substage');
        return { ...student, mode: 'free_practice' as const, stage: query.stage, game: query.game, substage: null };
      case 'review':
        return { ...student, mode: 'review' as const };
      case 'daily_challenge':
        return { ...student, mode: 'daily_challenge' as const, dailyChallengeDate: challengeDay(saoPauloDate(now)) };
    }
  }

  /** The round with its answers, and whether it goes on. A record that does not fit closes it. */
  private async stateOf(user: AuthUser, session: SessionWithAnswerCount, now: Date): Promise<RoundStateDto> {
    const base = { sessionId: session.id, flow: flowOf(session), level: session.level };
    const ended = session.finishedAt ? ('finished' as const) : ('closed' as const);
    const read = session.questions === null ? undefined : readStoredRound(session.questions);
    if (!read?.ok) {
      if (read) this.logger.error(`game session ${session.id}: stored questions do not fit (${read.problem})`);
      return { ...base, status: ended, questions: [], answers: [] };
    }
    const recorded = recordedAnswers(read.value, await this.answers.ofSession(session.id));
    if (!recorded.ok) {
      this.logger.error(`game session ${session.id}: stored answers do not fit (${recorded.problem})`);
      return { ...base, status: ended, questions: [], answers: [] };
    }
    const open = !session.finishedAt && (await this.goesOn(user, session, read.value, recorded.value.length, now));
    return {
      ...base,
      status: open ? 'open' : ended,
      questions: this.questionsOf(session, read.value),
      answers: recorded.value.map(({ position, answer, grade }) => ({ position, answer, grade })),
    };
  }

  /** The questions as the round sent them when it opened (a trail round as a trail round). */
  private questionsOf(session: SessionWithAnswerCount, questions: readonly StoredQuestion[]) {
    const part = session.mode === 'trail' && session.substage ? this.catalog.findSubstage(session.substage) : undefined;
    if (!part || session.level === null) return mixedRoundDto(session.id, questions).questions;
    return trailRoundDto(session.id, part.substage, session.level, questions).questions.map((question) => ({
      substage: part.substage.id,
      question,
    }));
  }

  /** True when the round can take its next answer: see the class comment. */
  private async goesOn(
    user: AuthUser,
    session: SessionWithAnswerCount,
    questions: readonly StoredQuestion[],
    answered: number,
    now: Date,
  ): Promise<boolean> {
    if (
      session.seed === null ||
      session.contentVersion !== CONTENT_VERSION ||
      answered >= questions.length ||
      !withinResumeWindow(session, now)
    ) {
      return false;
    }
    // a stage closed in this environment since the round was drawn (STAGE_AVAILABILITY changed)
    const left = questions.slice(answered);
    if (left.some((q) => !this.catalog.findSubstage(q.substage))) return false;
    if (session.isTeacherTrial) return true;
    // a student plays for the class they logged in with
    const classroomsId = await studentClassroom(this.enrollments, user).catch(() => undefined);
    if (!classroomsId || session.classroomsId !== classroomsId) return false;
    switch (session.mode) {
      case 'daily_challenge':
        return session.dailyChallengeDate?.toISOString().slice(0, 10) === saoPauloDate(now);
      case 'trail':
        return this.sameTrailLevel(user, session);
      default: {
        // Treino livre and Revisão: only parts still open to the student (a release may have closed)
        const open = new Set((await this.trail.progress(user.id, classroomsId)).map((r) => r.substage));
        return left.every((q) => open.has(q.substage));
      }
    }
  }

  /** A trail round goes on while its part is open to the student at the level it was drawn at. */
  private async sameTrailLevel(user: AuthUser, session: SessionWithAnswerCount): Promise<boolean> {
    if (!session.substage) return false;
    try {
      return (await this.trail.planRound(user, session.substage, false)).level === session.level;
    } catch (error) {
      if (error instanceof HttpException) return false;
      throw error;
    }
  }
}
