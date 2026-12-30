import { type Clef, figureOfUnits, noteAtStep, toScientificPitch, whiteKeyNote } from '@clube/theory';
import { optionKey } from '../listen/questions';
import { noteInClef } from '../staff/staff-notes';
import type { TrailGame } from '../trail/types';
import type { QuestionEvidence } from '../v2/rounds';
import { answerValues, stableText } from '../v2/signature';
import type { RhythmOption, RhythmQuestion, RhythmSpotQuestion } from '../rhythm/questions';
import type { MeterOption } from '../rhythm/meter-questions';
import { type IntervalOption, intervalOptionKey } from '../interval/questions';
import type { PitchOption } from '../pitch/questions';
import { chordOptionKey } from '../chord/questions';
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
export function gameOf(question: Pick<TrailQuestion, 'kind'> & { readonly spot?: boolean }): TrailGame {
  const { kind } = question;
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
    // T5: Relâmpago, Ache o erro, Pares and Monte a sequência about durations
    case 'rhythm':
      return 'lightning';
    case 'rhythmSpot':
      return 'spot';
    case 'rhythmPairs':
      return 'pairs';
    case 'rhythmSequence':
      return 'sequence';
    // T6: Relâmpago, or Ache o erro with four cards (E1, L3, L6)
    case 'meter':
      return question.spot ? 'spot' : 'lightning';
    // T7: Relâmpago or Ache o erro, Pares of names, Monte a sequência of a path
    case 'pitch':
    case 'noteInterval':
    case 'chord':
      return question.spot ? 'spot' : 'lightning';
    case 'notePairs':
      return 'pairs';
    // T7 and T8: Monte a sequência of a path, of names and of steps
    case 'pathSequence':
    case 'scaleSequence':
      return 'sequence';
    // T9: a key signature written on the staff, Pares of key signatures
    case 'keySignature':
      return 'place';
    case 'keyPairs':
      return 'pairs';
    default:
      return kind;
  }
}

/** True when the options are notes to look at, not words. */
const drawnOptions = (q: OptionQuestion): q is Extract<OptionQuestion, { kind: 'spot' | 'sameNote' | 'rhythmSpot' }> =>
  q.kind === 'spot' || q.kind === 'sameNote' || q.kind === 'rhythmSpot';

/** True for a question answered with yes or no ("Dá" and "Não dá" too). */
export function isYesNo(q: TrailQuestion): boolean {
  // T5 has no yes-or-no question (maxYesNo 0)
  if (!hasOptions(q) || drawnOptions(q)) return false;
  if (
    q.kind === 'rhythm' ||
    q.kind === 'meter' ||
    q.kind === 'pitch' ||
    q.kind === 'noteInterval' ||
    q.kind === 'chord'
  )
    return false;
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
    // T5: what is asked, and for the spot cards what is written on them
    case 'rhythm':
      return `rhythm:${q.prompt.type}`;
    case 'rhythmSpot':
      return `rhythmSpot:${q.options[0]!.type}`;
    case 'rhythmPairs':
    case 'fill':
    case 'rhythmSequence':
      return q.kind;
    // T6: what is asked
    case 'meter':
      return `meter:${q.ask}`;
    // T7: what is asked; Pares of names and Monte a sequência of a path
    case 'pitch':
      return `pitch:${q.ask}`;
    case 'noteInterval':
      return `noteInterval:${q.ask}`;
    case 'chord':
      return `chord:${q.ask}`;
    case 'notePairs':
    case 'pathSequence':
      return q.kind;
    // T8: what is built (names in order, steps, a spelling, a melody)
    case 'scaleSequence':
      return `scaleSequence:${q.ask}`;
    case 'place':
      return `place:${q.prompt.type}`;
    // T9: what is written or linked
    case 'keySignature':
    case 'keyPairs':
      return `${q.kind}:${q.ask}`;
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

/**
 * The right answer, to keep it from repeating; undefined when the answer is a key or a place.
 * Cards and pairs count by what they are, never by their places (Fase 11.1): the same scale built
 * from a shuffled bank is the same answer.
 */
export function rightAnswerKey(q: TrailQuestion): string | undefined {
  if (q.kind === 'sequence') return q.answer.join('-');
  if (q.kind === 'keySequence') return q.targets.join('-');
  // T9: the key signature written
  if (q.kind === 'keySignature') return q.answer.map((s) => `${s.sign}${s.step}`).join('-') || 'empty';
  // cards and pairs (a melody has many right ones: undefined)
  const values = answerValues(q);
  if (values) return stableText(values);
  if (q.kind === 'scaleSequence') return undefined;
  // any right way of filling: no answer to repeat
  if (q.kind === 'fill') return undefined;
  if (!hasOptions(q)) return undefined;
  // T1 v2.0 (X2): the two together
  if (q.kind === 'listen' && q.correctSet) return q.correctSet.join('-');
  if (drawnOptions(q)) return `option${q.correctIndex}`;
  // T5: a drawn figure changes place: what repeats is the button; a name or a value repeats itself
  if (q.kind === 'rhythm') return rhythmAnswerKey(q.options[q.correctIndex]!, q.correctIndex);
  if (q.kind === 'meter') return meterAnswerKey(q.options[q.correctIndex]!, q.correctIndex);
  if (q.kind === 'pitch') return pitchAnswerKey(q.options[q.correctIndex]!, q.correctIndex);
  if (q.kind === 'noteInterval') return intervalAnswerKey(q.options[q.correctIndex]!, q.correctIndex);
  if (q.kind === 'chord') return chordOptionKey(q.options[q.correctIndex]!) ?? `option${q.correctIndex}`;
  const option = q.options[q.correctIndex]!;
  if (typeof option === 'string') return option;
  // a drawing changes place: what repeats is the button
  if (['contour', 'names', 'staff', 'run'].includes(option.kind)) return `option${q.correctIndex}`;
  // T6: a drawn diagram or bar changes place; a time signature repeats itself
  if (option.kind === 'pulses' || option.kind === 'score') return `option${q.correctIndex}`;
  if (option.kind === 'meter' || option.kind === 'symbol' || option.kind === 'attacks') return optionKey(option);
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
      // T7: a key reached from another, or the pitch of a name: the key is what repeats
      if (p.type === 'move' || p.type === 'spelled' || p.type === 'cancel' || p.type === 'measure') {
        return `key:${q.targets[0]}`;
      }
      // T10: the arrival of an interval
      if (p.type === 'semitones' || p.type === 'interval' || p.type === 'heard' || p.type === 'scaleDegree') {
        return `key:${q.targets[0]}`;
      }
      // T7.10 and T8: several keys; T8 (EM60): any key of a stretch
      if (p.type === 'path' || p.type === 'scalePath' || p.type === 'inScale') return undefined;
      // T12: the keys of a chord
      if (p.type === 'chord' || p.type === 'heardChord') return undefined;
      // T9: the pitch a note under a key signature sounds; a row, several
      if (p.type === 'keyStaff') return q.targets.length === 1 ? `key:${q.targets[0]}` : undefined;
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
      // T12: two notes
      if (q.prompt.type === 'chord') return undefined;
      return toScientificPitch(noteAtStep(q.targets[0]!, q.clefSign ?? 'treble'));
    // T5: the figure asked about, the duration being the subject
    case 'rhythm':
    case 'rhythmSpot':
      return figureAsked(q);
    // several notes
    case 'rhythmPairs':
    case 'fill':
    case 'rhythmSequence':
    case 'meter':
    case 'pitch':
    case 'noteInterval':
    case 'chord':
    case 'notePairs':
    case 'pathSequence':
    case 'scaleSequence':
    case 'pairs':
    case 'sequence':
    case 'keySequence':
    case 'listen':
    case 'statement':
      return undefined;
  }
}

/**
 * T6: the key of the right option (see `rightAnswerKey`): a value, a word or a time signature
 * repeats itself; a drawn card, diagram or place changes place, so what repeats is the button.
 */
function meterAnswerKey(option: MeterOption, place: number): string {
  switch (option.kind) {
    case 'word':
    case 'count':
    case 'units':
      return `${option.kind}:${option.value}`;
    case 'meter':
      return `meter:${option.time.beats}/${option.time.unit}`;
    case 'symbol':
      return `symbol:${option.symbol.figure}:${option.symbol.rest}:${option.symbol.dotted ?? false}`;
    default:
      return `option${place}`;
  }
}

/**
 * T7: the key of the right option (see `rightAnswerKey`): a word or a name repeats itself; a card
 * (keys, a pair, an Ache o erro card) changes place, so what repeats is the button.
 */
function pitchAnswerKey(option: PitchOption, place: number): string {
  if (option.kind === 'word') return `word:${option.value}`;
  if (option.kind === 'name') return `name:${option.name.letter}:${option.name.sign}:${option.register ?? ''}`;
  if (option.kind === 'scale' && option.mode) return `scale:${option.tonic.letter}:${option.tonic.sign}:${option.mode}`;
  return `option${place}`;
}

/** T10: a class, a number, a distance or a word repeats itself; a pair or a card changes place. */
const intervalAnswerKey = (option: IntervalOption, place: number): string =>
  option.kind === 'pair' || option.kind === 'card' ? `option${place}` : intervalOptionKey(option);

/** T5: the key of the right option of a Relâmpago about durations (see `rightAnswerKey`). */
function rhythmAnswerKey(option: RhythmOption, place: number): string {
  if (option.kind === 'symbol') return `option${place}`;
  if (option.kind === 'name') return `${option.rest ? 'rest' : 'figure'}:${option.figure}`;
  return `${option.kind}:${option.value}`;
}

/**
 * T5: the figure a question is about, so the same figure does not come 3 times in a row
 * (`maxConsecutiveSameFigure` 2): the one shown or asked for, or the right one among those drawn.
 */
function figureAsked(q: RhythmQuestion | RhythmSpotQuestion): string | undefined {
  if (q.kind === 'rhythmSpot') {
    const card = q.options[q.correctIndex]!;
    return card.type === 'stem' ? undefined : `${'rest' in card && card.rest ? 'rest' : 'figure'}:${card.figure}`;
  }
  const p = q.prompt;
  switch (p.type) {
    case 'name':
    case 'value':
      return `${p.shown.rest ? 'rest' : 'figure'}:${p.shown.figure}`;
    case 'symbol':
      return `${p.rest ? 'rest' : 'figure'}:${p.figure}`;
    case 'ratio':
      return `figure:${p.big}:${p.small}`;
    case 'doubleHalf':
      return `figure:${p.figure}`;
    case 'valueSymbol':
      return `${p.rest ? 'rest' : 'figure'}:${figureOfUnits(p.units)}`;
    case 'compare':
    case 'trait': {
      const right = q.options[q.correctIndex]!;
      return right.kind === 'symbol' ? `${right.rest ? 'rest' : 'figure'}:${right.figure}` : undefined;
    }
    // stems, groups and sums are about no one figure
    default:
      return undefined;
  }
}
