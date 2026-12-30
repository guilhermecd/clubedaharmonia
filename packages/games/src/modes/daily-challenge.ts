import type { PlannedQuestion } from '../keyboard/rounds';
import { seededRandom, shuffle } from '../random';
import { firstOpenPart } from '../trail/stages';
import type { Stage, Substage } from '../trail/types';
import { isPlayableLevel, isPlayableSubstage, levelsOf, plannedTrailRound } from '../v2';
import { challengeSeed, drawMixedRound, seedFromText } from './modes';

/*
 * Desafio do dia (Fase 7.1): the same 10 questions for the whole class on a day, from a stage the
 * whole class has opened and only from what every student already has: a part open to all, at the
 * levels all have passed. The questions are the trail's own (the 2.0 recipes); the day only
 * chooses the part and the levels, and the date is the seed.
 */

/** What a student has of a part: the level being played (from 1) and whether it is finished. */
export interface PartReach {
  readonly level: number;
  readonly done: boolean;
}

/** The parts open to a student (their own and the ones released to the class), by part. */
export type StudentReach = ReadonlyMap<string, PartReach>;

/** The part and levels of a day's challenge. */
export interface ChallengePlan {
  readonly stage: string;
  readonly substage: string;
  readonly levels: readonly number[];
}

/** The most levels a challenge asks at once: the last ones every student has passed. */
export const CHALLENGE_LEVELS = 2;

/** A new student has the first open part of the trail, at level 1 (nothing when no stage is open). */
const newStudent = (trail: readonly Stage[]): StudentReach => {
  const first = firstOpenPart(trail);
  return new Map(first ? [[first.substage.id, { level: 1, done: false }]] : []);
};

/** The parts a challenge may ask: playable, not the review of a stage, and open to every student. */
export function challengeParts(trail: readonly Stage[], students: readonly StudentReach[]): Substage[] {
  const all = students.length > 0 ? students : [newStudent(trail)];
  return trail.flatMap((stage) =>
    stage.substages.filter(
      (s) => s.game !== 'mixed' && s.assetsReady && isPlayableSubstage(s.id) && all.every((r) => r.has(s.id)),
    ),
  );
}

/**
 * The levels asked of a part: the last `CHALLENGE_LEVELS` every student has passed (a finished part:
 * all of its levels); level 1 while someone has not passed it, since every student has it open.
 */
export function challengeLevels(substage: string, students: readonly StudentReach[]): number[] {
  const built = levelsOf(substage);
  const passed = Math.min(
    ...students.map((student) => {
      const reach = student.get(substage);
      return !reach ? 0 : reach.done ? built : reach.level - 1;
    }),
  );
  const top = Math.max(1, Math.min(passed, built));
  return Array.from({ length: top }, (_, i) => i + 1)
    .slice(-CHALLENGE_LEVELS)
    .filter((level) => isPlayableLevel(substage, level));
}

/** Days since 1970-01-01 of a date ("2026-12-22"). */
const dayNumber = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);

/** The day each part was last asked in a class's challenge ("T2.3" → "2026-12-20"). */
export type AskedParts = ReadonlyMap<string, string>;

/**
 * The part of a day among the candidates: the one asked longest ago, never-asked parts first (in an
 * order shuffled per class and day). So every part comes once before any comes again, a part new to
 * the class comes soon, and yesterday's part never comes again while there is another. Only days
 * before `date` count.
 */
export function challengePartOf(
  candidates: readonly string[],
  classroomId: string,
  date: string,
  asked: AskedParts = new Map(),
): string {
  const last = (part: string) => {
    const day = asked.get(part);
    return day && day < date ? day : '';
  };
  const shuffled = shuffle(seededRandom(seedFromText(`${classroomId}:${date}`)), candidates);
  // a stable sort: among parts asked on the same day (or never), the shuffled order
  return shuffled.sort((a, b) => last(a).localeCompare(last(b)))[0]!;
}

/**
 * The challenge of a class on a day, among the parts open to every student, at the levels all have
 * passed. Days take turns: one asks a part of the latest stage the whole class has (what it is
 * learning), the next a part of an earlier stage (what it learned, asked again days later), while
 * there is one; in each, the part asked longest ago (`challengePartOf`). Undefined when there is no
 * part. `asked`: the day each part was last asked in the class.
 */
export function planDailyChallenge(
  trail: readonly Stage[],
  students: readonly StudentReach[],
  classroomId: string,
  date: string,
  asked: AskedParts = new Map(),
): ChallengePlan | undefined {
  const parts = challengeParts(trail, students);
  const stageOf = (part: Substage) => trail.find((s) => s.substages.includes(part))!;
  const latest = parts.at(-1) && stageOf(parts.at(-1)!);
  if (!latest) return undefined;
  const current = parts.filter((p) => stageOf(p) === latest).map((p) => p.id);
  const earlier = parts.filter((p) => stageOf(p) !== latest).map((p) => p.id);
  const pool = earlier.length > 0 && dayNumber(date) % 2 === 1 ? earlier : current;
  const substage = challengePartOf(pool, classroomId, date, asked);
  const all = students.length > 0 ? students : [newStudent(trail)];
  return { stage: stageOf(parts.find((p) => p.id === substage)!).id, substage, levels: challengeLevels(substage, all) };
}

/**
 * The 10 questions of a challenge, drawn by the trail's own recipes: one level, a round of it; two,
 * the same share of each (`drawMixedRound`, with the rules of every round). The same plan and day
 * always give the same questions.
 */
export function drawDailyChallenge(plan: ChallengePlan, classroomId: string, date: string): PlannedQuestion[] {
  const seed = challengeSeed(classroomId, date);
  if (plan.levels.length === 1) return plannedTrailRound(plan.substage, plan.levels[0]!, seed);
  return drawMixedRound(
    plan.levels.map((level) => ({ substage: plan.substage, level })),
    seed,
  );
}
