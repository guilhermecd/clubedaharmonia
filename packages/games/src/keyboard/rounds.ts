import { type Clef, noteAtStep, toScientificPitch, whiteKeyNote } from '@clube/theory';
import { MAX_TYPE_RUN, type QuestionType, newDrawState, planTypes } from '../drawing';
import { LISTEN_TYPES } from '../listen/draw';
import { optionKey } from '../listen/questions';
import { seededRandom } from '../random';
import { T3_TYPES } from '../staff/t3';
import { T4_TYPES, noteInClef } from '../staff/t4';
import { TRAIL_RULES } from '../trail/types';
import { type OptionQuestion, type TrailQuestion, hasOptions } from './questions';
import { T2_TYPES } from './t2';

/** The question types of each part that is not a review, level by level. */
const TYPES: Readonly<Record<string, readonly (readonly QuestionType[])[]>> = {
  ...T2_TYPES,
  ...LISTEN_TYPES,
  ...T3_TYPES,
  ...T4_TYPES,
};

/** The parts a review mixes: level 1 asks their first levels, level 2 their last ones. */
const REVIEWS: Readonly<Record<string, readonly string[]>> = {
  'T2.8': ['T2.2', 'T2.3', 'T2.4', 'T2.5', 'T2.7'],
  'T3.8': ['T3.3', 'T3.4', 'T3.5', 'T3.6', 'T3.7'],
};
/** How many of the first levels enter level 1 of a review (T2 sheet: "níveis 1 e 2"; T3: "os primeiros"). */
const FIRST_LEVELS: Readonly<Record<string, number>> = { 'T2.8': 2, 'T3.8': 1 };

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
  const parts = REVIEWS[substage];
  if (parts && (level === 1 || level === 2)) {
    return parts.map((id) => {
      const levels = TYPES[id]!;
      return level === 1 ? levels.slice(0, FIRST_LEVELS[substage]).flat() : levels.at(-1)!;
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
function drawRound(groups: readonly (readonly PartType[])[], seed: number): PlannedQuestion[] {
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
    if (
      // two parts of a review may ask the same thing ("Ache o Dó" and "Toque o Ré")
      longestRun(questions.map(questionType)) <= MAX_TYPE_RUN &&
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
  return drawRound(groups, seed).map((r) => r.question);
}

/**
 * 10 questions drawn from several parts (Treino livre): each part gets the same share, and its
 * types are mixed as in a trail round. The same parts and seed always give the same round.
 */
export function drawMixedRound(parts: readonly PartLevel[], seed: number): PlannedQuestion[] {
  if (parts.length === 0) throw new Error('A mixed round needs at least one part');
  const groups = parts.map((part) => groupsOf(part).flatMap((types) => types.map((type) => ({ ...type, part }))));
  // one part alone: one group per type, as on the trail
  return drawRound(groups.length === 1 ? groups[0]!.map((type) => [type]) : groups, seed);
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
      return q.kind;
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
  if (!hasOptions(q)) return undefined;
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
      if (q.ask === 'compare' || q.ask === 'compareClefs') return undefined;
      if (q.ask === 'whichClef') return toScientificPitch(noteInClef(q, q.options[q.correctIndex] as Clef));
      return toScientificPitch(q.notes[q.options[q.correctIndex] === 'note2' ? 1 : 0]!);
    }
    case 'place':
      return toScientificPitch(noteAtStep(q.targets[0]!, q.clefSign ?? 'treble'));
    // three notes
    case 'pairs':
    case 'listen':
      return undefined;
  }
}
