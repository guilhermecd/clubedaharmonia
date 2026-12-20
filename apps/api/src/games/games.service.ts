import {
  type KeyboardView,
  type PlannedQuestion,
  type PublicQuestion,
  type Substage,
  type TrailAnswer,
  type TrailQuestion,
  type ContentVersion,
  activeVersionOf,
  answerFits,
  drawTrailRoundV2,
  isPlayableV2,
  levelsInVersion,
  partOfObjective,
  drawTrailRound,
  findSubstage,
  gradeAnswer,
  isPlayableSubstage,
  levelsOf,
  missedCard,
  missedNote,
  newSeed,
  publicQuestion,
  reviewTarget,
  type PairCard,
  type Modality,
  keySequenceCounts,
  soundSequenceRight,
  optionSetRight,
} from '@clube/games';
import { type PitchedNote, noteAtStep, type Letter } from '@clube/theory';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { isUniqueViolation } from '../common/prisma-errors.js';
import type { Env } from '../config/env.js';
import type { GameMode, GameSession } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { TrailRoundDto } from '../trail/dto/trail.dto.js';
import { TrailService } from '../trail/trail.service.js';
import type { AnswerResultDto, SubmitAnswerDto } from './dto/answer.dto.js';
import type { MixedRoundDto } from './dto/mixed-round.dto.js';
import type { KeyboardViewDto, TrailQuestionDto } from './dto/trail-question.dto.js';

/** A question stored with its round: its part and, in the Revisão, its item. */
export interface StoredQuestion extends PlannedQuestion {
  readonly reviewItemId?: string;
  /** Content 2.0: what the question is evidence of, recorded with each answer. */
  readonly evidence?: {
    readonly objective: string;
    readonly family: string;
    readonly origin?: string;
    readonly competencies: readonly string[];
    /** By eye or by ear (absent in rounds stored before it was kept: by eye). */
    readonly modality?: Modality;
    /** Preparatory evidence (T3-O01 to O04); absent: not preparatory. */
    readonly preparatory?: boolean;
  };
}

/** What a round drawn from several parts or from the review needs to start. */
export interface PlannedRound {
  classroomsId: string;
  mode: Extract<GameMode, 'free_practice' | 'daily_challenge' | 'review'>;
  game: string;
  stage?: string;
  substage?: string;
  seed: number;
  questions: readonly StoredQuestion[];
  dailyChallengeDate?: Date;
}

/** Right answers in the Revisão that take an error off the list. */
export const REVIEW_HITS_TO_CLEAR = 2;

/**
 * Opens rounds and grades answers. The questions are kept with the session, right answers
 * included: the device gets them without the answers, and each answer is graded from the copy
 * kept here. So a round already open stays the same when the app changes how it draws.
 */
@Injectable()
export class GamesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly trail: TrailService,
    private readonly classrooms: ClassroomsService,
    private readonly config: ConfigService<Env, true>,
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
    const round =
      plan.contentVersion === '2.0'
        ? await this.prisma.gameSession.count({
            where: {
              studentId: user.id,
              classroomsId: plan.classroomsId,
              substage: plan.substage.id,
              level: plan.level,
              contentVersion: '2.0',
              mode: 'trail',
              finishedAt: { not: null },
              deletedAt: null,
            },
          })
        : 0;
    const questions = trailQuestions(plan.substage.id, plan.level, seed, plan.contentVersion, round);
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
        contentVersion: plan.contentVersion,
        progressionModel: plan.progressionModel,
        questions: stored(questions),
      },
    });
    return trailRoundDto(session.id, plan.substage, plan.level, questions);
  }

  /**
   * Opens a round for a teacher to try a part, at the level they choose, open to the class or
   * not. The session is marked as a trial and tied to no class, so nothing of the class ever
   * counts it: reports, trail progress, Revisão, Desafio do dia.
   * The route accepts a fixed seed only where parts can be previewed (`PREVIEW_PARTS`).
   */
  async openTrialRound(
    user: AuthUser,
    classroomId: string | undefined,
    substageId: string,
    level: number,
    seed: number = newSeed(),
    /** The content version to try; the active one of the stage when absent. */
    version?: ContentVersion,
  ): Promise<TrailRoundDto> {
    const preview = this.config.get('PREVIEW_PARTS', { infer: true });
    // from Trilhas there is no class; from a class, it must be theirs
    if (classroomId) await this.classrooms.findManaged(user, classroomId);
    const found = findSubstage(substageId);
    if (!found) throw new NotFoundException('no such part');
    const { stage, substage } = found;
    const ready = substage.assetsReady || preview;
    if (!ready || !isPlayableSubstage(substage.id)) throw new ConflictException('this part is not ready yet');
    const contentVersion = version ?? activeVersionOf(stage.id);
    // T1 v2.0: a part may have another number of levels in each version
    const levels = levelsInVersion(substage.id, contentVersion, substage.levels);
    if (level > levels) throw new BadRequestException(`${substage.id} has ${levels} level(s)`);
    const built = contentVersion === '2.0' ? isPlayableV2(substage.id, level) : level <= levelsOf(substage.id);
    if (!built) throw new ConflictException('this level is not ready yet');
    const questions = trailQuestions(substage.id, level, seed, contentVersion);
    const session = await this.prisma.gameSession.create({
      data: {
        studentId: user.id,
        classroomsId: null,
        isTeacherTrial: true,
        seed,
        game: substage.game,
        stage: stage.id,
        substage: substage.id,
        level,
        mode: 'trail',
        contentVersion,
        questions: stored(questions),
      },
    });
    return trailRoundDto(session.id, substage, level, questions, levels);
  }

  /**
   * Opens a round of questions from several parts (Treino livre, Desafio do dia, Revisão).
   * These rounds never move the student on the trail.
   */
  async openPlannedRound(user: AuthUser, round: PlannedRound): Promise<MixedRoundDto> {
    const session = await this.prisma.gameSession.create({
      data: {
        studentId: user.id,
        classroomsId: round.classroomsId,
        seed: round.seed,
        game: round.game,
        stage: round.stage ?? null,
        substage: round.substage ?? null,
        mode: round.mode,
        dailyChallengeDate: round.dailyChallengeDate ?? null,
        questions: stored(round.questions),
      },
    });
    return {
      sessionId: session.id,
      questions: round.questions.map((q, index) => ({
        ...questionDto(publicQuestion({ ...q.question, index })),
        substage: q.substage,
      })),
    };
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

    const questions = session.questions as StoredQuestion[] | null;
    // a trail round opened before its questions were kept cannot be graded any more
    if (!questions) throw new ConflictException('this round is closed');
    const planned = questions[dto.position];
    if (!planned) throw new ConflictException('no such question');
    const { question, substage, level } = planned;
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

    try {
      await this.prisma.$transaction([
        this.prisma.answer.create({
          data: {
            gameSessionsId: session.id,
            position: dto.position,
            question: questionJson(question, answer),
            answer: { ...answer, result: grade.result },
            isCorrect,
            result: grade.result,
            ...(planned.evidence
              ? {
                  objectiveId: planned.evidence.objective,
                  family: planned.evidence.family,
                  originObjectiveId: planned.evidence.origin ?? null,
                  competencies: [...planned.evidence.competencies],
                  modality: planned.evidence.modality ?? 'visual',
                  preparatory: planned.evidence.preparatory ?? false,
                  ...componentsOf(question, answer),
                }
              : {}),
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
      ...(grade.correctSteps ? { correctSteps: [...grade.correctSteps] } : {}),
      ...(grade.correctPairs ? { correctPairs: [...grade.correctPairs] } : {}),
      ...(grade.correctNames ? { correctNames: [...grade.correctNames] } : {}),
      ...(grade.correctOrder ? { correctOrder: [...grade.correctOrder] } : {}),
      ...(grade.correctIndexes ? { correctIndexes: [...grade.correctIndexes] } : {}),
      finished,
      correctCount,
    };
    if (session.classroomsId && !session.isTeacherTrial) {
      await this.updateReview(session, { substage, level, question, answer, isCorrect }, planned.reviewItemId);
    }
    // a finished trail round moves the student along the trail (abandoned rounds never get here)
    if (finished && session.mode === 'trail' && !session.isTeacherTrial) {
      result.trail = await this.trail.applyFinishedRound({ ...session, correctCount });
    }
    return result;
  }

  /**
   * Keeps the Revisão up to date: a wrong answer adds its subject to the list (or counts it
   * again); a right answer given in the Revisão counts towards taking it off.
   */
  private async updateReview(
    session: Pick<GameSession, 'studentId' | 'classroomsId' | 'mode'>,
    graded: { substage: string; level: number; question: TrailQuestion; answer: TrailAnswer; isCorrect: boolean },
    reviewItemId: string | undefined,
  ): Promise<void> {
    const { substage, level, question, answer, isCorrect } = graded;
    const classroomsId = session.classroomsId!;
    if (isCorrect) {
      if (session.mode !== 'review' || !reviewItemId) return;
      const item = await this.prisma.reviewItem.update({
        where: { id: reviewItemId },
        data: { hits: { increment: 1 } },
      });
      if (item.hits >= REVIEW_HITS_TO_CLEAR && !item.resolvedAt) {
        await this.prisma.reviewItem.update({ where: { id: item.id }, data: { resolvedAt: new Date() } });
      }
      return;
    }
    const data = {
      source: session.mode,
      question: JSON.parse(JSON.stringify(question)) as object,
      lastAnswer: { ...answer },
    };
    // missed again in the Revisão: the same item (a sound question there is a new draw)
    if (session.mode === 'review' && reviewItemId) {
      // keeps where the error first came from (trail, practice, challenge)
      const { source: _source, ...again } = data;
      await this.prisma.reviewItem.update({
        where: { id: reviewItemId },
        data: { ...again, misses: { increment: 1 } },
      });
      return;
    }
    const target = reviewTarget(question, level, answer);
    const key = { studentId: session.studentId, classroomsId, substage, target };
    const existing = await this.prisma.reviewItem.findUnique({
      where: { studentId_classroomsId_substage_target: key },
    });
    if (!existing) {
      await this.prisma.reviewItem.create({ data: { ...key, stage: substage.split('.')[0]!, ...data } });
      return;
    }
    await this.prisma.reviewItem.update({
      where: { id: existing.id },
      // a subject already cleared comes back to the list from zero; one still on it keeps its hits
      data: { ...data, misses: { increment: 1 }, ...(existing.resolvedAt ? { resolvedAt: null, hits: 0 } : {}) },
    });
  }
}

/** The answer in a request; undefined without one. */
function trailAnswer({
  keys,
  optionIndex,
  step,
  pairs,
  names,
  order,
  optionIndexes,
}: SubmitAnswerDto): TrailAnswer | undefined {
  if (order !== undefined) return { order };
  if (optionIndexes !== undefined) return { optionIndexes };
  if (keys !== undefined) return { keys };
  if (optionIndex !== undefined) return { optionIndex };
  if (step !== undefined) return { step };
  if (pairs !== undefined) return { pairs };
  return names !== undefined ? { names: names as Letter[] } : undefined;
}

/** What the API expects as the answer to a question, for whoever sent something else. */
function answerHelp(question: TrailQuestion): string {
  if (question.kind === 'find') return `send keys: ${question.taps} key(s)`;
  if (question.kind === 'place') return `send step: from ${question.minStep} to ${question.maxStep}`;
  if (question.kind === 'pairs') return 'send pairs: the position of a different name for each card';
  if (question.kind === 'sequence') return `send names: ${question.notes.length} of the cards, each one once`;
  if (question.kind === 'keySequence') return `send keys: ${question.notes.length} key(s), in order`;
  if (question.kind === 'soundSequence') {
    return question.ask === 'path'
      ? `send order: ${question.places} arrow(s), each one of the arrows by its position`
      : `send order: the ${question.places} cards, each one once`;
  }
  if (question.kind === 'listen' && question.correctSet) {
    return `send optionIndexes: ${question.correctSet.length} different options`;
  }
  return 'send optionIndex: one of the options';
}

/** The questions of a round, as JSON for the database. */
const stored = (questions: readonly StoredQuestion[]) => JSON.parse(JSON.stringify(questions)) as object;

/** Draws a round of one part at a level. */
/**
 * The questions of a trail round, in the content version of the stage: version 2.0 keeps what
 * each question is evidence of, and alternates the places of the right answers by `round`.
 */
function trailQuestions(
  substage: string,
  level: number,
  seed: number,
  version: string = '1.0',
  round = 0,
): StoredQuestion[] {
  if (version !== '2.0')
    return drawTrailRound(substage, level, seed).map((question) => ({ substage, level, question }));
  return drawTrailRoundV2(substage, level, seed, round).map(
    ({ question, objective, family, origin, competencies, modality, preparatory }) => ({
      substage,
      level,
      question,
      evidence: {
        objective,
        family,
        ...(origin ? { origin } : {}),
        competencies,
        modality,
        ...(preparatory ? { preparatory } : {}),
      },
    }),
  );
}

/** A round of one part as the API sends it: the questions, without their answers. */
function trailRoundDto(
  sessionId: string,
  substage: Substage,
  level: number,
  questions: readonly StoredQuestion[],
  levels = substage.levels,
): TrailRoundDto {
  return {
    sessionId,
    stage: substage.id.split('.')[0]!,
    substage: substage.id,
    game: substage.game,
    level,
    levels,
    questions: questions.map((q) => {
      // T1 v2.0 (O21, O22): a review item says the part it takes up again ("retome a habilidade")
      const origin = substage.id.startsWith('T1.') ? q.evidence?.origin : undefined;
      const reviewOf = origin ? partOfObjective(origin) : undefined;
      return { ...questionDto(publicQuestion(q.question)), ...(reviewOf ? { reviewOf } : {}) };
    }),
  };
}

const pitched = (p: PitchedNote) => ({ letter: p.note.letter, accidental: p.note.accidental, octave: p.octave });
const natural = (letter: string) => ({ letter, accidental: 0 });
const keyboardDto = (k: KeyboardView): KeyboardViewDto => ({
  first: pitched(k.first),
  whiteKeys: k.whiteKeys,
  labels: k.labels,
  lit: [...k.lit],
  ...(k.minimap ? { minimap: true } : {}),
  ...(k.reference !== undefined ? { reference: k.reference } : {}),
});

const pairCard = (card: PairCard) => ({
  note: pitched(card.note),
  ...(card.clefSign ? { clefSign: card.clefSign } : {}),
});

/** A trail question as the API sends it (no answer in it). */
export function questionDto(q: PublicQuestion): TrailQuestionDto {
  if (q.kind === 'staff')
    return {
      kind: q.kind,
      index: q.index,
      note: pitched(q.note),
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      ...(q.neighbour ? { neighbour: q.neighbour } : {}),
      options: q.options.map(natural),
    };
  if (q.kind === 'spot') {
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      cards: q.options.map((card) => ({ note: pitched(card.note), letter: card.letter })),
    };
  }
  if (q.kind === 'stemSpot') {
    const stemCards = q.options.map((card) => ({ note: pitched(card.note), stem: { ...card.stem } }));
    return { kind: q.kind, index: q.index, stemCards };
  }
  if (q.kind === 'sameNote') {
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      note: pitched(q.note),
      staves: q.options.map(pitched),
    };
  }
  if (q.kind === 'place') {
    const { prompt: p } = q;
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      write:
        p.type === 'note'
          ? {
              type: p.type,
              letter: p.letter,
              ...(p.side ? { side: p.side } : {}),
              ...(p.register ? { register: p.register } : {}),
            }
          : p.type === 'key'
            ? { type: p.type, keyboard: keyboardDto(p.keyboard) }
            : p.type === 'step'
              ? { type: p.type, direction: p.direction, reference: pitched(p.reference) }
              : { type: p.type, reference: pitched(p.reference) },
      start: q.start,
      minStep: q.minStep,
      maxStep: q.maxStep,
    };
  }
  if (q.kind === 'pairs') {
    return {
      kind: q.kind,
      index: q.index,
      pairCards: q.cards.map(pairCard),
      names: [...q.names],
      ...(q.partners ? { partners: q.partners.map(pairCard) } : {}),
    };
  }
  if (q.kind === 'sequence' && q.given !== undefined) {
    // T2 v2.0 (V5): no staff; the notes would tell the answer, so only how many places there are
    return {
      kind: q.kind,
      index: q.index,
      notes: [],
      names: [...q.cards],
      given: q.given,
      ...(q.direction ? { direction: q.direction } : {}),
      places: q.notes.length,
      // T2 v2.0 (A4): the melody to hear, and the bank of the 7 names
      ...(q.heard ? { sounds: [{ events: q.heard.events.map((e) => ({ ...e })) }], mustHear: true } : {}),
      ...(q.reusableCards ? { reusable: true } : {}),
    };
  }
  if (q.kind === 'sequence') {
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      notes: q.notes.map(pitched),
      names: [...q.cards],
      ...(q.reusableCards ? { reusable: true } : {}),
    };
  }
  if (q.kind === 'keySequence') {
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      notes: q.notes.map(pitched),
      keyboard: keyboardDto(q.keyboard),
      ...(q.silentTaps ? { silentTaps: true } : {}),
    };
  }
  if (q.kind === 'staffText') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.ask,
      clef: q.clef,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      notes: q.notes.map(pitched),
      ...(q.place ? { place: q.place } : {}),
      ...(q.letter ? { letter: q.letter } : {}),
      ...(q.stems ? { stems: q.stems.map((stem) => ({ ...stem })) } : {}),
      ...(q.direction ? { direction: q.direction } : {}),
      ...(q.silent ? { silent: true } : {}),
      ...(q.register ? { register: q.register } : {}),
      ...(q.keyboard ? { keyboard: keyboardDto(q.keyboard) } : {}),
      choices: [...q.options],
    };
  }
  if (q.kind === 'keyChoice') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.ask,
      keyboard: keyboardDto(q.keyboard),
      ...(q.letter ? { letter: q.letter } : {}),
      choices: [...q.options],
    };
  }
  if (q.kind === 'find') {
    const { prompt: p } = q;
    const sign = 'clefSign' in p && p.clefSign ? { clefSign: p.clefSign } : {};
    const prompt =
      p.type === 'staff'
        ? { type: p.type, note: pitched(p.note), ...sign }
        : p.type === 'staffPair'
          ? { type: p.type, direction: p.direction, notes: p.notes.map(pitched), ...sign }
          : { ...p };
    const confirm = q.confirm ? { confirm: true } : {};
    const naturalOnly = q.naturalOnly ? { naturalOnly: true } : {};
    const groupArea = q.groupArea ? { groupArea: true } : {};
    const multiSelect = q.multiSelect ? { multiSelect: true } : {};
    return {
      kind: q.kind,
      index: q.index,
      keyboard: keyboardDto(q.keyboard),
      prompt,
      taps: q.taps,
      ...confirm,
      ...naturalOnly,
      ...groupArea,
      ...multiSelect,
    };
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
          : o.kind === 'bars'
            ? { kind: o.kind, lengths: [...o.value] }
            : o.kind === 'names'
              ? { kind: o.kind, letters: [...o.value] }
              : o.kind === 'key'
                ? { kind: o.kind, key: o.value }
                : o.kind === 'staff'
                  ? { kind: o.kind, notes: o.value.map(pitched), ...(o.clefSign ? { clefSign: o.clefSign } : {}) }
                  : { kind: o.kind, value: o.value },
      ),
      ...(q.written ? { written: q.written.map(pitched) } : {}),
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      ...(q.shown !== undefined ? { shown: q.shown } : {}),
      ...(q.mustHear ? { mustHear: true } : {}),
      ...(q.replayAfterAnswer ? { replayAfterAnswer: true } : {}),
      ...(q.instrument ? { instrument: q.instrument } : {}),
      ...(q.startLetter ? { startLetter: q.startLetter } : {}),
      ...(q.melodyKeys ? { melodyKeys: [...q.melodyKeys] } : {}),
      ...(q.gapNames ? { gapNames: q.gapNames.map((l) => l ?? '') } : {}),
      ...(q.keyboard ? { keyboard: keyboardDto(q.keyboard) } : {}),
      // T1 v2.0
      ...(q.soundRequired ? { soundRequired: true } : {}),
      ...(q.evenTiming ? { evenTiming: true } : {}),
      ...(q.confirm ? { confirm: true } : {}),
      ...(q.reference ? { reference: true } : {}),
      ...(q.choose ? { choose: q.choose } : {}),
      ...(q.transfer ? { transfer: true } : {}),
    };
  }
  // T1 v2.0 (CC): two sentences, by id
  if (q.kind === 'statement') return { kind: q.kind, index: q.index, statements: [...q.options] };
  // T1 v2.0 (ATO, TO, DO): the cards or the melody, never the order
  if (q.kind === 'soundSequence') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.ask,
      sounds: q.sounds.map((s) => ({ events: s.events.map((e) => ({ ...e })) })),
      ...(q.arrows ? { arrows: [...q.arrows] } : {}),
      places: q.places,
      ...(q.mustHear ? { mustHear: true } : {}),
      ...(q.soundRequired ? { soundRequired: true } : {}),
      ...(q.evenTiming ? { evenTiming: true } : {}),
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
          ? {
              type: st.type,
              sequence: st.sequence.map((l) => l ?? ''),
              ...(st.direction ? { direction: st.direction } : {}),
            }
          : { ...st },
  };
}

/** The note a question asks to read or to write on the staff, if it does. With several notes, the first one missed. */
function noteRead(q: TrailQuestion, answer: TrailAnswer): PitchedNote | undefined {
  if (q.kind === 'staff' || q.kind === 'sameNote') return q.note;
  if (q.kind === 'place') return noteAtStep(q.targets[0]!, q.clefSign ?? 'treble');
  if (q.kind === 'pairs') return q.cards[missedCard(q.matches, answer)]!.note;
  if (q.kind === 'sequence') return q.notes[missedNote(q.answer, answer)];
  if (q.kind === 'keySequence') {
    const keys = 'keys' in answer ? answer.keys : [];
    return q.notes[
      Math.max(
        0,
        q.targets.findIndex((key, i) => keys[i] !== key),
      )
    ];
  }
  if (q.kind === 'spot') return q.options[q.correctIndex]?.note;
  if (q.kind === 'staffText' && (q.ask === 'isNote' || q.ask === 'isG' || q.ask === 'whichLedger')) return q.notes[0];
  if (q.kind === 'staffText' && q.ask === 'whichNote') return q.notes[q.correctIndex];
  if (q.kind === 'find' && q.prompt.type === 'staff') return q.prompt.note;
  return undefined;
}

/**
 * What is stored in `answers.question`: the whole question with its answer. Questions that
 * read a note on the staff keep it at the top as `note`, which the weekly report counts; on the
 * bass clef the note says so (without `clef`, treble).
 */
function questionJson(q: TrailQuestion, answer: TrailAnswer) {
  const note = noteRead(q, answer);
  const on = q.kind === 'pairs' ? q.cards[missedCard(q.matches, answer)]! : q.kind === 'find' ? q.prompt : q;
  const clef = 'clefSign' in on && on.clefSign ? { clef: on.clefSign } : {};
  return JSON.parse(JSON.stringify(note ? { ...q, note: { ...pitched(note), ...clef } } : q)) as object;
}

/**
 * The parts of an answer, kept for the diagnosis: in a sequence on the keys, the exact keys and
 * the keys of the right name at their place, apart (a ✓ in every competency is never assumed).
 */
function componentsOf(question: TrailQuestion, answer: TrailAnswer) {
  // T1 v2.0 (ATO, TO, DO): the places right, out of all (DO: the moves, x/n)
  if (question.kind === 'soundSequence' && 'order' in answer) {
    return { components: { right: soundSequenceRight(question, answer.order), total: question.places } };
  }
  // T1 v2.0 (X2): the properties right, out of two
  if (question.kind === 'listen' && question.correctSet && 'optionIndexes' in answer) {
    return {
      components: {
        right: optionSetRight(question.correctSet, answer.optionIndexes),
        total: question.correctSet.length,
      },
    };
  }
  // T3 v2.0 (SN): the names right in their place, out of all (a name has no octave to count apart)
  // T2 v2.0 (V5): the places after the given name, right in their place, out of those
  if (question.kind === 'sequence' && question.given !== undefined && 'names' in answer) {
    const right = question.answer.filter((name, i) => i > 0 && answer.names[i] === name).length;
    return { components: { right, total: question.answer.length - 1 } };
  }
  if (question.kind === 'sequence' && question.reusableCards && 'names' in answer) {
    const right = question.answer.filter((name, i) => answer.names[i] === name).length;
    return { components: { right, total: question.answer.length } };
  }
  // T2 v2.0 (R3): the keys right, the ones missed and the wrong ones, apart (never more score)
  if (question.kind === 'find' && question.multiSelect && 'keys' in answer) {
    const targets = new Set(question.targets);
    const right = answer.keys.filter((k) => targets.has(k)).length;
    return {
      components: { right, missed: targets.size - right, wrong: answer.keys.length - right, total: targets.size },
    };
  }
  if (question.kind !== 'keySequence' || !('keys' in answer)) return {};
  const { exact, named } = keySequenceCounts(question.targets, answer.keys);
  return { components: { right: exact, named, total: question.targets.length } };
}
