import { type Clef, noteAtStep, toScientificPitch, whiteKeyNote } from '@clube/theory';
import { optionKey } from '../listen/questions';
import { noteInClef } from '../staff/staff-notes';
import type { TrailGame } from '../trail/types';
import type { QuestionEvidence } from '../v2/rounds';
import { type OptionQuestion, type TrailQuestion, hasOptions } from './questions';

/** A part at a level. */
export interface PartLevel {
  readonly substage: string;
  readonly level: number;
}

/** A question and the part and level it came from. */
export interface PlannedQuestion extends PartLevel {
  readonly question: TrailQuestion;
  /** What the question is evidence of: its objective, family and competencies. */
  readonly evidence?: QuestionEvidence;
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

/** The game of a question: the one the student sees at the top of the round. */
export function gameOf({ kind }: Pick<TrailQuestion, 'kind'>): TrailGame {
  switch (kind) {
    case 'name':
    case 'keyChoice':
    case 'staff':
    case 'staffText':
    case 'sameNote':
      return 'lightning';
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

/** True when the options are notes to look at, not words. */
const drawnOptions = (q: OptionQuestion): q is Extract<OptionQuestion, { kind: 'spot' | 'sameNote' }> =>
  q.kind === 'spot' || q.kind === 'sameNote';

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
