import { pick, seededRandom } from '../random';
import { drawTrailRound, isPlayableSubstage } from '../keyboard/rounds';
import type { TrailQuestion } from '../keyboard/questions';
import { findStage } from '../trail/stages';
import { TRAIL_RULES, type Stage, type TrailGame } from '../trail/types';

/**
 * The other ways to play, besides the trail: Treino livre, Desafio do dia and Revisão dos
 * erros. They reuse the questions of the trail parts and never move the student on the trail.
 */

/** Games a student can choose in Treino livre (a review part mixes them, so it is not one). */
export const PRACTICE_GAMES = ['find', 'lightning', 'listen'] as const satisfies readonly TrailGame[];
export type PracticeGame = (typeof PRACTICE_GAMES)[number];

/** A question of a mixed round, with the part it came from (the part says where an error goes). */
export interface PlannedQuestion {
  readonly substage: string;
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
    questions.push({ substage: part.substage, question: { ...round[index]!, index } });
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
    case 'name': {
      const answer = q.options[q.correctIndex];
      const st = q.stimulus;
      return `name:${st.type}:${st.type === 'after' || st.type === 'before' ? `${st.letter}:` : ''}${answer}`;
    }
    case 'find': {
      const p = q.prompt;
      if (p.type === 'group') return `find:group:${p.size}`;
      if (p.type === 'neighbor') return `find:neighbor:${p.side}:${p.size}`;
      return `find:${p.type}:${p.letter}`;
    }
    case 'listen': {
      const right = q.options[q.correctIndex]!;
      const value = right.kind === 'contour' || right.kind === 'names' ? right.value.join('-') : right.value;
      return `listen:${q.prompt}:${value}`;
    }
  }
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
