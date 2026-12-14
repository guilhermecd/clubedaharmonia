import { toScientificPitch } from '@clube/theory';
import { pick, seededRandom } from '../random';
import { drawTrailRound, isPlayableSubstage } from '../keyboard/rounds';
import type { TrailAnswer, TrailQuestion } from '../keyboard/questions';
import { findStage } from '../trail/stages';
import { TRAIL_RULES, type Stage, type TrailGame } from '../trail/types';

/**
 * The other ways to play, besides the trail: Treino livre, Desafio do dia and Revisão dos
 * erros. They reuse the questions of the trail parts and never move the student on the trail.
 */

/** Games a student can choose in Treino livre (a review part mixes them, so it is not one). */
export const PRACTICE_GAMES = ['find', 'lightning', 'listen'] as const satisfies readonly TrailGame[];
export type PracticeGame = (typeof PRACTICE_GAMES)[number];

/** A question of a mixed round, with the part and level it came from (they say where an error goes). */
export interface PlannedQuestion {
  readonly substage: string;
  readonly level: number;
  readonly question: TrailQuestion;
}

/** A part a mixed round may draw from, at the level the student reached. */
export interface PartLevel {
  readonly substage: string;
  readonly level: number;
}

/** The parts of a stage that use a game and that the app can play. */
export function partsWithGame(stage: Stage, game: TrailGame): string[] {
  return stage.substages.filter((s) => s.game === game && s.assetsReady && isPlayableSubstage(s.id)).map((s) => s.id);
}

/** The games of Treino livre a stage has (playable parts only). */
export function practiceGamesOf(stageId: string): PracticeGame[] {
  const stage = findStage(stageId);
  if (!stage) return [];
  return PRACTICE_GAMES.filter((g) => partsWithGame(stage, g).length > 0);
}

/**
 * 10 questions drawn from several parts (Treino livre): question i comes from a part chosen
 * by the seed, as the i-th question of that part's own round, so no question repeats inside a
 * part. The same parts and seed always give the same round.
 */
export function drawMixedRound(parts: readonly PartLevel[], seed: number): PlannedQuestion[] {
  if (parts.length === 0) throw new Error('A mixed round needs at least one part');
  const random = seededRandom(seed);
  const rounds = new Map<string, TrailQuestion[]>();
  const questions: PlannedQuestion[] = [];
  for (let index = 0; index < TRAIL_RULES.questionsPerRound; index++) {
    const part = pick(random, parts);
    const key = `${part.substage}:${part.level}`;
    let round = rounds.get(key);
    if (!round) {
      round = drawTrailRound(part.substage, part.level, seed + rounds.size + 1);
      rounds.set(key, round);
    }
    questions.push({ substage: part.substage, level: part.level, question: { ...round[index]!, index } });
  }
  return questions;
}

/**
 * What a question is about, to group errors in the Revisão: one item per part and subject.
 * Two errors with the same subject (the Lá of T2.3, the Dó central on the staff) are one item.
 */
export function questionTarget(q: TrailQuestion): string {
  switch (q.kind) {
    case 'staff':
      return `staff:${q.note.note.letter}${q.note.octave}`;
    case 'staffText':
      return `staff:${q.notes.map(toScientificPitch).join('-')}`;
    case 'name': {
      const answer = q.options[q.correctIndex];
      const st = q.stimulus;
      return `name:${st.type}:${st.type === 'after' || st.type === 'before' ? `${st.letter}:` : ''}${answer}`;
    }
    case 'find': {
      const p = q.prompt;
      if (p.type === 'staff') return `staff:${toScientificPitch(p.note)}`;
      if (p.type === 'group') return `find:group:${p.size}`;
      if (p.type === 'neighbor') return `find:neighbor:${p.side}:${p.size}`;
      return `find:${p.type}:${p.letter}`;
    }
    case 'listen': {
      const right = q.options[q.correctIndex]!;
      if (right.kind === 'staff') return `listen:${q.prompt}:${right.value.map(toScientificPitch).join('-')}`;
      const value = right.kind === 'contour' || right.kind === 'names' ? right.value.join('-') : right.value;
      return `listen:${q.prompt}:${value}`;
    }
  }
}

/**
 * The subject of an error in the Revisão. For a note (keyboard, staff, before and after) it is
 * the note: `questionTarget`. For Ouça e responda the right answer ("Som 2", "Desceu") changes
 * at every draw and is not what the child must learn: the subject is the part and its level
 * (`listen:L3`); in T1.6 also the two instruments mixed up (`listen:L4:pair:piano:voice`).
 * The same for T3.1 and T3.2 (`staff:L2`): "Linha" and "Nota 2" are not subjects either.
 */
export function reviewTarget(q: TrailQuestion, level: number, answer?: TrailAnswer): string {
  if (q.kind === 'staffText' && q.ask !== 'isG') return `staff:L${level}`;
  if (q.kind !== 'listen') return questionTarget(q);
  const right = q.options[q.correctIndex]!;
  const chosen = answer && 'optionIndex' in answer ? q.options[answer.optionIndex] : undefined;
  if (right.kind === 'instrument' && chosen?.kind === 'instrument' && chosen.value !== right.value) {
    return `listen:L${level}:pair:${[right.value, chosen.value].sort().join(':')}`;
  }
  return `listen:L${level}`;
}

/** A Revisão subject that is a part and level (Ouça e responda, T3.1, T3.2), with the T1.6 pair if any. */
export interface PartSubject {
  readonly level: number;
  readonly pair?: readonly [string, string];
}

/** Reads a part-and-level subject from a review target; undefined for a note subject. */
export function partSubject(target: string): PartSubject | undefined {
  const match = /^(?:listen|staff):L(\d+)(?::pair:([a-z]+):([a-z]+))?$/.exec(target);
  if (!match) return undefined;
  const level = Number(match[1]);
  return match[2] && match[3] ? { level, pair: [match[2], match[3]] } : { level };
}

/**
 * A new question for a part-and-level subject of the Revisão: drawn again from that part and
 * level, so the child never learns "it was Som 2". For a T1.6 pair, a question about one of the
 * two instruments with the other among the options, when the draw has one.
 */
export function drawReviewQuestion(substage: string, target: string, seed: number): TrailQuestion | undefined {
  const subject = partSubject(target);
  if (!subject) return undefined;
  // a review part mixes games: draw until one is about this kind of subject
  const kind = target.startsWith('staff:') ? 'staffText' : 'listen';
  let round: TrailQuestion[] = [];
  for (let tries = 0; tries < 20 && round.length === 0; tries++) {
    round = drawTrailRound(substage, subject.level, seed + tries).filter((q) => q.kind === kind);
  }
  const pair = subject.pair;
  if (pair) {
    const both = round.find((q) => {
      if (q.kind !== 'listen') return false;
      const values = q.options.map((o) => String(o.value));
      return pair.includes(String(q.options[q.correctIndex]!.value)) && pair.every((v) => values.includes(v));
    });
    if (both) return both;
  }
  return round[0];
}

/** A string to a positive 32-bit seed (FNV-1a). */
export function seedFromText(text: string): number {
  let hash = 0x811c9dc5;
  for (const char of text) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return (hash % 0x7ffffffe) + 1;
}

/** The seed of a class's Desafio do dia: the same for everyone in the class on that day. */
export function challengeSeed(classroomId: string, date: string): number {
  return seedFromText(`${classroomId}:${date}`);
}

/**
 * The part of a Desafio do dia, among the parts of the stages the whole class has opened:
 * the latest of those stages, one of its playable parts (not its review), chosen by the seed.
 */
export function challengePart(commonStages: readonly string[], seed: number): string | undefined {
  const random = seededRandom(seed);
  const stages = commonStages.map(findStage).filter((s): s is Stage => s !== undefined);
  for (const stage of stages.reverse()) {
    const parts = stage.substages.filter((s) => s.game !== 'mixed' && s.assetsReady && isPlayableSubstage(s.id));
    if (parts.length > 0) return pick(random, parts).id;
  }
  return undefined;
}

/** "2026-12-13": the date in São Paulo, where the days of the app turn. */
export function saoPauloDate(at: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(at);
}

const dayBefore = (date: string) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

/**
 * Days in a row with at least one finished round, counting back from today. A day not
 * played yet today does not break the run: it counts from yesterday.
 */
export function streakDays(playedDates: readonly string[], today: string): number {
  const played = new Set(playedDates);
  let day = played.has(today) ? today : dayBefore(today);
  let count = 0;
  while (played.has(day)) {
    count++;
    day = dayBefore(day);
  }
  return count;
}
