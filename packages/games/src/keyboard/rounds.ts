import { type Clef, noteAtStep, toScientificPitch, whiteKeyNote } from '@clube/theory';
import { MAX_LONG, MAX_TYPE_RUN, type QuestionType, newDrawState, planTypes } from '../drawing';
import { LISTEN_TYPES } from '../listen/draw';
import { optionKey } from '../listen/questions';
import { seededRandom } from '../random';
import { T3_TYPES } from '../staff/t3';
import { T4_TYPES, noteInClef } from '../staff/t4';
import { findSubstage } from '../trail/stages';
import { TRAIL_RULES, type TrailGame } from '../trail/types';
import { type OptionQuestion, type TrailQuestion, hasOptions } from './questions';
import { T2_TYPES } from './t2';

/** The question types of each part that is not a review, level by level. */
const TYPES: Readonly<Record<string, readonly (readonly QuestionType[])[]>> = {
  ...T2_TYPES,
  ...LISTEN_TYPES,
  ...T3_TYPES,
  ...T4_TYPES,
};

/** The parts a review mixes. */
interface Review {
  /** Level 1 asks the first levels of these parts; level 2, the last ones. */
  readonly parts: readonly string[];
  /** Level 2, when its parts are others. */
  readonly lastParts?: readonly string[];
  /** How many of the first levels enter level 1 (T2 sheet: "níveis 1 e 2"; T3 and T4: "os primeiros"). */
  readonly firstLevels: number;
  /** Fewest different games in a round. */
  readonly games?: number;
}

const REVIEWS: Readonly<Record<string, Review>> = {
  'T2.8': { parts: ['T2.2', 'T2.3', 'T2.4', 'T2.5', 'T2.7'], firstLevels: 2 },
  'T3.8': { parts: ['T3.3', 'T3.4', 'T3.5', 'T3.6', 'T3.7'], firstLevels: 1 },
  'T4.9': {
    parts: ['T4.1', 'T4.2', 'T4.3', 'T4.4', 'T4.5'],
    lastParts: ['T4.2', 'T4.3', 'T4.4', 'T4.5', 'T4.6', 'T4.7', 'T4.8'],
    firstLevels: 1,
    games: 3,
  },
};

/** A part at a level. */
export interface PartLevel {
  readonly substage: string;
  readonly level: number;
}

/** A question and the part and level it came from. */
export interface PlannedQuestion extends PartLevel {
  readonly question: TrailQuestion;
}

/** True when the app has the game of this part (the others show "em breve"). */
export function isPlayableSubstage(substage: string): boolean {
  return substage in TYPES || substage in REVIEWS;
}

/**
 * The question types of a part at a level, in groups that get the same share of the round: one
 * per type, or one per part in a review.
 */
function groupsOf({ substage, level }: PartLevel): readonly (readonly QuestionType[])[] {
  const review = REVIEWS[substage];
  if (review && (level === 1 || level === 2)) {
    const parts = level === 1 ? review.parts : (review.lastParts ?? review.parts);
    return parts.map((id) => {
      const levels = TYPES[id]!;
      const types = level === 1 ? levels.slice(0, review.firstLevels).flat() : levels.at(-1)!;
      // the main game of a part may come once more there, not in a review
      return types.map((type) =>
        type.limit ? { ...type, limit: { ...type.limit, max: Math.min(type.limit.max, MAX_LONG) } } : type,
      );
    });
  }
  const types = TYPES[substage]?.[level - 1];
  if (!types) throw new Error(`No questions for ${substage} level ${level}`);
  return types.map((type) => [type]);
}

type PartType = QuestionType & { readonly part: PartLevel };

/**
 * Draws a round: the order of the types, then each question, again until the round also keeps
 * the same type at most 3 times in a row, the same note at most 2 times in a row and the same right answer at most 3.
 */
function drawRound(groups: readonly (readonly PartType[])[], seed: number, games = 1): PlannedQuestion[] {
  const random = seededRandom(seed);
  const oneNote = groups.flat().every((type) => type.part.substage === 'T2.2');
  let round: PlannedQuestion[] = [];
  for (let tries = 0; tries < 500; tries++) {
    const state = newDrawState(random);
    round = planTypes(random, groups, TRAIL_RULES.questionsPerRound).map((type, index) => {
      state.index = index;
      return { ...type.part, question: type.draw(state) };
    });
    const questions = round.map((r) => r.question);
    const types = questions.map(questionType);
    if (
      new Set(questions.map(gameOf)).size >= games &&
      // Treino livre of a game with one type; otherwise, two parts of a review may ask the same thing ("Ache o Dó" and "Toque o Ré")
      (new Set(types).size === 1 || longestRun(types) <= MAX_TYPE_RUN) &&
      longestRun(questions.map(rightAnswerKey)) <= 3 &&
      (oneNote || longestRun(questions.map(noteAsked)) <= 2)
    ) {
      break;
    }
  }
  return round;
}

/** The longest run of the same value; `undefined` breaks a run. */
export function longestRun(values: readonly (string | undefined)[]): number {
  let longest = 0;
  let run = 0;
  values.forEach((value, i) => {
    run = value === undefined ? 0 : value === values[i - 1] ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  return longest;
}

/**
 * Draws the 10 questions of a trail round: a part, a level (from 1) and a seed. The same three
 * always give the same round.
 */
export function drawTrailRound(substage: string, level: number, seed: number): TrailQuestion[] {
  const part = { substage, level };
  const groups = groupsOf(part).map((types) => types.map((type) => ({ ...type, part })));
  return drawRound(groups, seed, REVIEWS[substage]?.games).map((r) => r.question);
}

/**
 * 10 questions drawn from several parts (Treino livre): each part gets the same share, and its
 * types are mixed as in a trail round. With a `game`, only its questions come, and a long game
 * has no limit. The same parts and seed always give the same round.
 */
export function drawMixedRound(parts: readonly PartLevel[], seed: number, game?: TrailGame): PlannedQuestion[] {
  const groups = parts
    .map((part) => {
      const types = groupsOf(part).flatMap((group) => group.map((type): PartType => ({ ...type, part })));
      return game ? types.filter((type) => isOfGame(type, game)).map((type) => withoutLimitOf(type, game)) : types;
    })
    .filter((types) => types.length > 0);
  if (groups.length === 0) throw new Error('A mixed round needs at least one part');
  // one part alone: one group per type, as on the trail
  return drawRound(groups.length === 1 ? groups[0]!.map((type) => [type]) : groups, seed);
}

/** A type without a game of its own belongs to the main game of its part. */
const isOfGame = (type: PartType, game: TrailGame) =>
  (type.game ?? findSubstage(type.part.substage)?.substage.game) === game;

function withoutLimitOf({ limit, ...type }: PartType, game: TrailGame): PartType {
  return limit && limit.key !== game ? { ...type, limit } : type;
}

/** The game of a question: the one the student sees at the top of the round. */
export function gameOf({ kind }: Pick<TrailQuestion, 'kind'>): TrailGame {
  switch (kind) {
    case 'name':
    case 'keyChoice':
    case 'staff':
    case 'staffText':
    case 'sameNote':
      return 'lightning';
    case 'stemSpot':
      return 'spot';
    // Monte a sequência on the keyboard (T4 v2.0)
    case 'keySequence':
      return 'sequence';
    // T1 v2.0 (CC): two sentences, one right
    case 'statement':
      return 'lightning';
    // T1 v2.0 (ATO, TO, DO): Monte a sequência with sounds
    case 'soundSequence':
      return 'sequence';
    default:
      return kind;
  }
}

/** Levels the questions of a part have. */
export const levelsOf = (substage: string): number => (substage in REVIEWS ? 2 : (TYPES[substage]?.length ?? 0));

/** True when the options are notes to look at, not words. */
const drawnOptions = (q: OptionQuestion): q is Extract<OptionQuestion, { kind: 'spot' | 'stemSpot' | 'sameNote' }> =>
  q.kind === 'spot' || q.kind === 'stemSpot' || q.kind === 'sameNote';

/** True for a question answered with yes or no ("Dá" and "Não dá" too). */
export function isYesNo(q: TrailQuestion): boolean {
  if (!hasOptions(q) || drawnOptions(q)) return false;
  return q.options.some((o) => {
    const value = typeof o === 'string' ? o : o.value;
    return value === 'yes' || value === 'isSame';
  });
}

/**
 * The type of a question: what it asks and how it is answered. In the parts that always ask the
 * same thing (T1.7, T2.7 level 3, T3.7) it is what changes in the sound.
 */
export function questionType(q: TrailQuestion): string {
  switch (q.kind) {
    case 'find': {
      const p = q.prompt;
      return `find:${p.type}${'direction' in p ? `:${p.direction}` : ''}`;
    }
    case 'name': {
      const st = q.stimulus;
      if (st.type !== 'gap') return `name:${st.type}`;
      // up or down, from two names that are side by side
      const order = 'CDEFGABC';
      const [a, b] = st.sequence[1] === null ? st.sequence.slice(2) : st.sequence;
      return `name:gap:${order.includes(`${a}${b}`) ? 'up' : 'down'}`;
    }
    case 'keyChoice':
    case 'staffText':
      return `${q.kind}:${q.ask}`;
    case 'staff':
    case 'spot':
    case 'stemSpot':
    case 'sameNote':
    case 'pairs':
    case 'sequence':
    case 'keySequence':
    case 'statement':
      return q.kind;
    case 'soundSequence':
      return `soundSequence:${q.ask}`;
    case 'place':
      return `place:${q.prompt.type}`;
    case 'listen': {
      const right = q.options[q.correctIndex]!;
      if (right.kind === 'staff' || right.kind === 'names') return `listen:${q.prompt}:${shapeOf(right.value)}`;
      if (q.prompt === 'whatChanged') return `listen:whatChanged:${String(right.value)}`;
      return `listen:${q.prompt}:${right.kind}`;
    }
  }
}

/** Up, down, or the turns of a melody written as notes or names. */
function shapeOf(notes: readonly unknown[]): string {
  const order = 'CDEFGABC';
  const names = notes.map((n) => (typeof n === 'string' ? n : (n as { note: { letter: string } }).note.letter));
  const steps = names.slice(1).map((n, i) => (order.includes(`${names[i]}${n}`) ? 'up' : 'down'));
  return steps.filter((s, i) => s !== steps[i - 1]).join('-') || 'one';
}

/** The right answer, to keep it from repeating; undefined when the answer is a key or a place. */
export function rightAnswerKey(q: TrailQuestion): string | undefined {
  if (q.kind === 'pairs') return q.matches.join('-');
  if (q.kind === 'sequence') return q.answer.join('-');
  if (q.kind === 'keySequence') return q.targets.join('-');
  if (q.kind === 'soundSequence') return q.answer.join('-');
  if (!hasOptions(q)) return undefined;
  // T1 v2.0 (X2): the two together
  if (q.kind === 'listen' && q.correctSet) return q.correctSet.join('-');
  if (drawnOptions(q)) return `option${q.correctIndex}`;
  const option = q.options[q.correctIndex]!;
  if (typeof option === 'string') return option;
  // a drawing changes place: what repeats is the button
  if (option.kind === 'contour' || option.kind === 'names' || option.kind === 'staff') return `option${q.correctIndex}`;
  return option.kind === 'instrument' ? optionKey(option) : String(option.value);
}

/** The note a question asks about; undefined for the ones that are not about a note. */
export function noteAsked(q: TrailQuestion): string | undefined {
  switch (q.kind) {
    case 'find': {
      const p = q.prompt;
      if (p.type === 'group' || p.type === 'neighbor' || p.type === 'inside') return undefined;
      if (p.type === 'staff') return toScientificPitch(p.note);
      if (p.type === 'staffPair') return toScientificPitch(whiteKeyNote(q.targets[0]!)!);
      return p.type === 'between' ? whiteKeyNote(q.targets[0]!)!.note.letter : p.letter;
    }
    case 'name':
      return q.options[q.correctIndex];
    case 'keyChoice':
      return q.letter;
    case 'staff':
    case 'sameNote':
      return toScientificPitch(q.note);
    case 'spot':
    case 'stemSpot':
      return toScientificPitch(q.options[q.correctIndex]!.note);
    case 'staffText': {
      if (q.ask === 'lower' || q.ask === 'higher') return undefined;
      if (q.ask === 'compare' || q.ask === 'compareClefs' || q.ask === 'compareSame') return undefined;
      // T3 v2.0: about the order of notes, not one of them
      if (q.ask === 'direction' || q.ask === 'keyOrder' || q.ask === 'clefLine') return undefined;
      if (q.ask === 'whichClef') return toScientificPitch(noteInClef(q, q.options[q.correctIndex] as Clef));
      return toScientificPitch(q.notes[q.options[q.correctIndex] === 'note2' ? 1 : 0]!);
    }
    case 'place':
      return toScientificPitch(noteAtStep(q.targets[0]!, q.clefSign ?? 'treble'));
    // several notes
    case 'pairs':
    case 'sequence':
    case 'keySequence':
    case 'listen':
    case 'statement':
      return undefined;
  }
}
