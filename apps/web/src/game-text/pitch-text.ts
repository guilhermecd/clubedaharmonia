/**
 * T7 · Tom e semitom: the words of its questions, options, drawings and feedback (sheet
 * `docs/trilha/T7-tom-e-semitom/FICHA.md`). Names are Dó-Ré-Mi with the sign after them ("Lá♭",
 * "Si♮"); octaves are never shown as numbers.
 */
import type {
  FindPrompt,
  ListenOption,
  ListenQuestion,
  NoteName,
  PitchOption,
  PitchVisual,
  PublicNotePairsQuestion,
  PublicPathSequenceQuestion,
  PublicPitchQuestion,
} from '@clube/games';
import { pairNotes } from '@clube/games';
import {
  type PitchedNote,
  type PrintedSign,
  distanceClass,
  semitoneKind,
  semitonesBetween,
  signOfAccidental,
} from '@clube/theory';
import type { TFunction } from 'i18next';
import { noteName, pitchName, spelledName } from './note-name';
import {
  isKeysigPitch,
  keysigOptionText,
  keysigPitchFeedbackLine,
  keysigPitchText,
  keysigVisualLabel,
} from './keysig-text';
import {
  isMinorPitch,
  minorClaimText,
  minorOptionText,
  minorPitchFeedbackLine,
  minorPitchText,
  scalesLabel,
} from './minor-scale-text';
import {
  isScalePitch,
  pathInScale,
  scaleOptionText,
  scalePitchFeedbackLine,
  scalePitchText,
  scaleVisualLabel,
} from './scale-text';

/** "Lá": the name of a letter (not from `keyboard-text`, which imports this module). */
const letterName = (letter: NoteName['letter']) => noteName({ letter, accidental: 0 });

type Translate = (key: string, values?: Record<string, unknown>) => string;
const tr = (t: TFunction) => t as unknown as Translate;
type Result = 'correct' | 'partial' | 'wrong';

// the names with their sign live with `noteName`, so the texts of T8 use them without this module
export { pitchName, spelledName };

/** The natural of a note's letter, with its bequadro ("Si♮"). */
export const naturalName = (p: PitchedNote): string => spelledName({ letter: p.note.letter, sign: 'natural' });

/** "Lá bemol": a name said in full, for screen readers. */
export const spokenName = (t: TFunction, name: NoteName): string =>
  tr(t)(`pitch.spoken.${name.sign}`, { name: letterName(name.letter) });

/** "tom ↑", "semitom ↓": one step of a path. */
export const stepText = (t: TFunction, step: number, spoken = false): string =>
  tr(t)(`pitch.${spoken ? 'stepsSpoken' : 'steps'}.${step > 0 ? 'up' : 'down'}_${Math.abs(step)}`);

/** "tom ↑, semitom ↓". */
export const stepsText = (t: TFunction, steps: readonly number[], spoken = false): string =>
  steps.map((s) => stepText(t, s, spoken)).join(', ');

/** The two names of a pair, "Lá – Si♭". */
export const pairText = (pair: readonly PitchedNote[]): string => pairNotes(pair).map(pitchName).join(' – ');

// ---- the `pitch` questions (Relâmpago and Ache o erro of T7)

/** Title and help line of a `pitch` question. */
export function pitchQuestionText(t: TFunction, q: PublicPitchQuestion): { title: string; hint?: string } {
  // T8, T9 and T11: their own texts (scales, degrees, steps; key signatures; minor scales)
  if (isMinorPitch(q)) return minorPitchText(t, q);
  if (isKeysigPitch(q)) return keysigPitchText(t, q);
  if (isScalePitch(q)) return scalePitchText(t, q);
  const f = tr(t);
  const note = q.note ? pitchName(q.note) : '';
  const natural = q.note ? letterName(q.note.note.letter) : '';
  // A1 and A4 say the sign in words ("o sustenido", "o bemol")
  const sign = q.sign
    ? f(`pitch.signs.${q.sign}`)
    : q.note
      ? f(`pitch.signs.${signOfAccidental(q.note.note.accidental) ?? 'none'}`)
      : '';
  const title = f(`pitch.asks.${q.ask}`, {
    note: q.ask === 'signRaises' || q.ask === 'signLowers' || q.ask === 'whatSignDoes' ? natural : note,
    natural: q.ask === 'cancelMove' ? naturalName(q.note!) : natural,
    sign,
  });
  const v = q.visual;
  const hint =
    v?.type === 'measure'
      ? f('pitch.hints.bar')
      : v?.type === 'staff'
        ? f('pitch.hints.staff')
        : v?.type === 'path'
          ? f('pitch.hints.path')
          : v?.type === 'keys' && v.keyboard.lit.length === 2
            ? f('pitch.hints.keys')
            : v?.type === 'names'
              ? f('pitch.hints.names')
              : undefined;
  return hint ? { title, hint } : { title };
}

/** The words of an option; a drawn option says what it shows (screen readers) with its number. */
export function pitchOptionText(
  t: TFunction,
  option: PitchOption,
  index: number,
  ask?: PublicPitchQuestion['ask'],
): string {
  const f = tr(t);
  switch (option.kind) {
    case 'word':
      return f(`pitch.words.${option.value}`);
    case 'name':
      return option.register
        ? f(`pitch.register.${option.register}`, { name: spelledName(option.name) })
        : spelledName(option.name);
    case 'pair':
      return pairText(option.pair);
    case 'keys':
      return `${f('pitch.labels.card', { number: index + 1 })}: ${keysLabel(t, option.keyboard.lit, option.names)}`;
    case 'card':
      return `${f('pitch.labels.card', { number: index + 1 })}: ${visualLabel(t, option.visual)}${claimText(t, option)}`;
    // T8
    case 'run':
    case 'steps':
    case 'degree':
    case 'semitones':
    case 'scale':
      return scaleOptionText(t, option);
    // T9
    case 'key':
    case 'marks':
      return keysigOptionText(t, option, index, ask);
    // T11
    case 'degreeChange':
    case 'noteStep':
      return minorOptionText(t, option);
  }
}

/** What an Ache o erro card says, after what it shows (", Semitom"). */
function claimText(t: TFunction, option: Extract<PitchOption, { kind: 'card' }>): string {
  const words = claimWords(t, option);
  return words && `, ${words}`;
}

/** The words of a claim alone, under a card. */
export function claimWords(t: TFunction, option: Extract<PitchOption, { kind: 'card' }>): string {
  const { claim } = option;
  switch (claim.type) {
    case 'none':
      return '';
    case 'name':
      return spelledName(claim.name);
    case 'word':
      return tr(t)(`pitch.words.${claim.value}`);
    case 'scale':
    case 'degrees':
      return minorClaimText(t, claim);
  }
}

/** A keyboard with keys lit, said without telling the answer. */
function keysLabel(t: TFunction, lit: readonly number[], names?: readonly PitchedNote[]): string {
  const f = tr(t);
  if (names) {
    const [first, second] = pairNotes(names);
    return f('pitch.labels.keysNamed', { first: pitchName(first), second: pitchName(second) });
  }
  return lit.length === 1 ? f('pitch.labels.key') : f('pitch.labels.keys', { count: lit.length });
}

/** What a drawing shows, for screen readers (never the answer). */
export function visualLabel(t: TFunction, v: PitchVisual): string {
  const f = tr(t);
  switch (v.type) {
    case 'keys':
      return keysLabel(t, v.keyboard.lit, v.names);
    case 'names':
      return pairText(v.pair);
    case 'staff':
      return f('pitch.labels.staff', {
        clef: f(`pitch.labels.${v.clef === 'bass' ? 'fa' : 'sol'}`),
        notes: v.notes.map((n) => spokenName(t, n)).join(', '),
      });
    case 'measure':
      return f('pitch.labels.measure', {
        time: v.score.time ? `${v.score.time.beats}/${v.score.time.unit}` : '',
        clef: f(`pitch.labels.${v.score.clef === 'bass' ? 'fa' : 'sol'}`),
      });
    case 'path':
      return f('pitch.labels.path', { start: pitchName(v.start), steps: stepsText(t, v.steps, true) });
    // T8
    case 'run':
    case 'steps':
    case 'staffRun':
      return scaleVisualLabel(t, v);
    // T9
    case 'keyStaff':
    case 'keyPair':
      return keysigVisualLabel(t, v);
    // T11
    case 'scales':
      return scalesLabel(t, v);
  }
}

/** The class of a pair said with its names ("Mi e Fá são vizinhas: um semitom."). */
function classLine(t: TFunction, pair: readonly PitchedNote[]): string {
  const [a, b] = pairNotes(pair);
  const size = Math.abs(semitonesBetween(a, b));
  const cls = distanceClass(size);
  return tr(t)(`pitch.feedback.${cls}`, { first: pitchName(a), second: pitchName(b), count: size });
}

/** The pair a question or its right option is about, if it has one. */
function pairOf(q: PublicPitchQuestion, rightIndex: number): readonly PitchedNote[] | undefined {
  const right = q.options[rightIndex];
  if (right?.kind === 'pair') return right.pair;
  if (right?.kind === 'keys' && right.names) return right.names;
  if (q.visual?.type === 'names') return q.visual.pair;
  if (q.visual?.type === 'keys' && q.visual.names) return q.visual.names;
  return undefined;
}

/** The line of the feedback of a `pitch` question: what is right, and why. */
export function pitchFeedbackLine(t: TFunction, q: PublicPitchQuestion, rightIndex: number): string {
  const f = tr(t);
  const right = q.options[rightIndex]!;
  if (isMinorPitch(q)) return minorPitchFeedbackLine(t, q, pitchOptionText(t, right, rightIndex, q.ask), rightIndex);
  // T9: what a key signature does to the notes (its words for every ask it has)
  if (isKeysigPitch(q)) return keysigPitchFeedbackLine(t, q, pitchOptionText(t, right, rightIndex, q.ask), rightIndex);
  const answer = pitchOptionText(t, right, rightIndex);
  const pair = pairOf(q, rightIndex);
  const card = f('pitch.feedback.card', { number: rightIndex + 1 });
  switch (q.ask) {
    case 'largerKeys':
      return f('pitch.feedback.larger', { number: rightIndex + 1 });
    case 'smallerKeys':
      return f('pitch.feedback.smaller', { number: rightIndex + 1 });
    case 'distance':
    case 'distanceClass': {
      if (pair) return classLine(t, pair);
      const lit = q.visual?.type === 'keys' ? q.visual.keyboard.lit : [];
      return Math.abs(lit[1]! - lit[0]!) === 1 ? f('pitch.feedback.keysSemitone') : f('pitch.feedback.keysTone');
    }
    case 'whichPairTone':
    case 'whichPairSemitone':
    case 'whichPairSame':
    case 'whichPairMore':
    case 'whichMoveTone':
    case 'whichMoveSemitone':
      return pair ? `${card} ${classLine(t, pair)}` : card;
    case 'signRaises':
    case 'signLowers':
    case 'whatSignDoes': {
      const raises = q.ask === 'signRaises' || (q.ask === 'whatSignDoes' && q.sign === 'sharp');
      return f(raises ? 'pitch.feedback.raises' : 'pitch.feedback.lowers');
    }
    case 'soundsVsNatural':
      return f('pitch.feedback.soundsVsNatural', {
        note: pitchName(q.note!),
        natural: letterName(q.note!.note.letter),
        way: f(q.note!.note.accidental > 0 ? 'pitch.feedback.wayHigher' : 'pitch.feedback.wayLower'),
      });
    case 'cancelSign':
      return f('pitch.feedback.natural');
    case 'cancelMove':
      return f('pitch.feedback.cancelMove', {
        sign: f(`pitch.signs.${signOfAccidental(q.note!.note.accidental) ?? 'none'}`),
        natural: letterName(q.note!.note.letter),
        way: f(q.note!.note.accidental < 0 ? 'pitch.feedback.wayUp' : 'pitch.feedback.wayDown'),
      });
    case 'sameSoundAs':
      return f('pitch.feedback.sameKey', { first: pitchName(q.note!), second: answer });
    case 'nameWithFlat':
    case 'nameWithSharp':
      return f('pitch.feedback.answer', { answer });
    case 'writtenNote':
      return f('pitch.feedback.written', { note: answer });
    case 'soundsHere':
      return `${f('pitch.feedback.sounds', { note: answer })} ${f('pitch.hints.bar')}`;
    case 'semitoneKind':
      return pair ? f(`pitch.feedback.${semitoneKind(...pairNotes(pair))}`) : f('pitch.feedback.answer', { answer });
    case 'whichChromatic':
    case 'whichDiatonic':
      return `${card} ${f(q.ask === 'whichChromatic' ? 'pitch.feedback.chromatic' : 'pitch.feedback.diatonic')}`;
    case 'missingNote':
      return f('pitch.feedback.missing', { note: answer });
    case 'wrongPath':
      return f('pitch.feedback.wrongStep', { number: rightIndex + 1 });
    case 'wrongName':
    case 'wrongSounding':
    case 'wrongClass':
      return card;
    // T8: its own lines (`scale-text`)
    case 'scaleOrder':
    case 'whichDirection':
    case 'breaksOrder':
    case 'missingInScale':
    case 'majorFormula':
    case 'whereSemitones':
    case 'wrongStep':
    case 'completesPattern':
    case 'degreeOfNote':
    case 'noteOfDegree':
    case 'whichTonic':
    case 'whichScaleName':
    case 'tonicDegrees':
    case 'upperTonicDegree':
    case 'spellDegree':
    case 'breaksScale':
    case 'stepsDown':
    case 'nextInScale':
    case 'degreeOfWritten':
    case 'spellGap':
    case 'wrongPitchWritten':
    case 'wrongSpelling':
    case 'fixMarked':
    case 'inScale':
    case 'outsideScale':
    case 'melodyInScale':
    case 'validNext':
      return scalePitchFeedbackLine(t, q, rightIndex);
    // T9 (answered above)
    case 'whereKey':
    case 'whereChange':
    case 'keyAffects':
    case 'affectedNotes':
    case 'whichSharps':
    case 'whichFlats':
    case 'signPlace':
    case 'sameKeyOtherClef':
    case 'orderGap':
    case 'wrongKey':
    case 'scaleAlterations':
    case 'keyOfScale':
    case 'scaleOfKey':
    case 'stepsOfRun':
    case 'breaksMajor':
    case 'sameOrDifferent':
    case 'signToWrite':
    case 'wrongContext':
      return keysigPitchFeedbackLine(t, q, answer, rightIndex);
    // T11 (answered above)
    case 'degreeChange':
    case 'stepBetween':
    case 'relativeMinor':
    case 'relativeMajor':
    case 'scaleRelation':
    case 'wrongKeyOfScale':
    case 'raisedDegree':
    case 'raisedDegrees':
    case 'breaksForm':
    case 'whichForm':
    case 'melodicNote':
    case 'wrongWriting':
    case 'notInScale':
    case 'variesInMotif':
    case 'degreeGroup':
    case 'segmentDown':
      return minorPitchFeedbackLine(t, q, answer, rightIndex);
  }
}

// ---- Ache no instrumento of T7 (prompts `move`, `spelled`, `cancel`, `path`, `measure`)

/** T7 prompts of Ache no instrumento. */
export type PitchFindPrompt = Extract<FindPrompt, { type: 'move' | 'spelled' | 'cancel' | 'path' | 'measure' }>;
export const isPitchFind = (p: FindPrompt): p is PitchFindPrompt =>
  p.type === 'move' || p.type === 'spelled' || p.type === 'cancel' || p.type === 'path' || p.type === 'measure';

/** Title and help line; `lit` the keys lit by the question (a spelled note with its natural lit). */
export function pitchFindText(
  t: TFunction,
  p: PitchFindPrompt,
  lit: readonly number[],
): { title: string; hint?: string } {
  const f = tr(t);
  switch (p.type) {
    case 'move': {
      const way = p.direction === 'up' ? 'Up' : 'Down';
      return p.from
        ? {
            title: f(`pitch.find.moveFrom${way}_${p.distance}`, { from: pitchName(p.from) }),
            hint: f('pitch.hints.keys'),
          }
        : { title: f(`pitch.find.move${way}_${p.distance}`), hint: f('pitch.hints.keys') };
    }
    case 'spelled':
      return lit.length > 0
        ? { title: f('pitch.find.spelledFrom', { natural: letterName(p.note.note.letter), note: pitchName(p.note) }) }
        : { title: f('pitch.find.spelled', { note: pitchName(p.note) }) };
    case 'cancel':
      return { title: f('pitch.find.cancel', { note: pitchName(p.note), natural: naturalName(p.note) }) };
    case 'path':
      return {
        // T8 (EM26, EM33): the same steps, in a scale told as context
        title: p.scale
          ? pathInScale(t, p.scale, stepsText(t, p.steps), p.mode)
          : f('pitch.find.path', { steps: stepsText(t, p.steps) }),
        hint: f('pitch.find.pathHint'),
      };
    case 'measure':
      return { title: f('pitch.find.measure'), hint: f('pitch.hints.bar') };
  }
}

/** The feedback of a T7 Ache no instrumento. */
export function pitchFindFeedback(
  t: TFunction,
  p: PitchFindPrompt,
  result: Result,
  tapped: readonly number[],
  start: number | undefined,
  correctKeys: readonly number[] = [],
): { title: string; line: string } {
  const f = tr(t);
  const title = f(`pitch.feedback.${result}`);
  switch (p.type) {
    case 'move':
      return {
        title,
        line: f('pitch.feedback.move', { step: stepText(t, (p.direction === 'up' ? 1 : -1) * p.distance) }),
      };
    case 'spelled':
      return { title, line: f('pitch.feedback.spelled', { note: pitchName(p.note) }) };
    case 'cancel':
      return {
        title,
        line: `${f('pitch.feedback.natural')} ${f('pitch.feedback.spelled', { note: naturalName(p.note) })}`,
      };
    case 'measure':
      return { title, line: f('pitch.hints.bar') };
    case 'path': {
      if (result === 'correct') return { title, line: f('pitch.feedback.pathRight') };
      // each step from the key tapped before (the first from the lit key): an early mistake never hides
      // the steps measured right after it (FICHA, Caminho das notas)
      const from = [start ?? 0, ...tapped];
      const stepRight = p.steps.map((s, i) => tapped[i] !== undefined && tapped[i]! - from[i]! === s);
      const right = stepRight.filter(Boolean).length;
      const first = stepRight.indexOf(false);
      const lines = [f('pitch.feedback.pathSteps', { right, total: p.steps.length })];
      if (first >= 0)
        lines.push(f('pitch.feedback.pathFirstWrong', { number: first + 1, step: stepText(t, p.steps[first]!) }));
      // a step measured right from a key already off the path: the mistake carried on
      if (stepRight.some((ok, i) => ok && correctKeys[i] !== undefined && tapped[i] !== correctKeys[i]))
        lines.push(f('pitch.feedback.pathCarried'));
      return { title, line: lines.join(' ') };
    }
  }
}

// ---- Pares and Monte a sequência of T7

/** The feedback of the Pares of names. */
export function notePairsFeedback(t: TFunction, result: Result, degrees = false): { title: string; line: string } {
  const f = tr(t);
  // T8 (EM20): degrees linked to their names
  const [right, some] = degrees
    ? ['scale.feedback.degreesRight', 'scale.feedback.degreesSome']
    : ['pitch.feedback.pairsRight', 'pitch.feedback.pairsSome'];
  return { title: f(`pitch.feedback.${result}`), line: f(result === 'correct' ? right : some) };
}

/** The feedback of Monte o caminho. */
export function pathSequenceFeedback(
  t: TFunction,
  q: PublicPathSequenceQuestion,
  result: Result,
  order: readonly number[],
  right: readonly number[],
): { title: string; line: string } {
  const f = tr(t);
  const done = right.filter((card, i) => order[i] === card).length;
  return {
    title: f(`pitch.feedback.${result}`),
    line:
      result === 'correct'
        ? f('pitch.feedback.sequenceRight')
        : f('pitch.feedback.sequenceSome', { right: done, total: q.steps.length }),
  };
}

/** The names of a Pares of T7, with what screen readers say. */
export const pairNames = (q: PublicNotePairsQuestion) => ({
  left: q.left.map(pitchName),
  right: q.right.map(pitchName),
});

// ---- Ponha na pauta with signs (P4)

/** "Escreva o Lá♭." */
export const writeSpelledTitle = (t: TFunction, name: NoteName): string =>
  tr(t)('pitch.write.question', { note: spelledName(name) });

/** The feedback of P4: the place and the sign, each said apart. */
export function writeSpelledFeedback(
  t: TFunction,
  asked: NoteName,
  answer: { step: number; sign: PrintedSign },
  right: { step: number; sign: PrintedSign },
  result: Result,
  sameSound: boolean,
): { title: string; line: string } {
  const f = tr(t);
  const title = f(`pitch.feedback.${result}`);
  if (result === 'correct') return { title, line: f('pitch.feedback.writeRight') };
  if (result === 'partial') {
    if (answer.step === right.step)
      return { title, line: f('pitch.feedback.writeSign', { sign: f(`pitch.signs.${right.sign}`) }) };
    if (sameSound) return { title, line: f('pitch.feedback.writeOtherName', { note: spelledName(asked) }) };
    return { title, line: f('pitch.feedback.writeOctave') };
  }
  return { title, line: f('pitch.feedback.writeWrong', { note: spelledName(asked) }) };
}

// ---- Ouça e responda of T7 (`t7…` prompts)

/** Title and help line of a T7 question by ear. */
export function pitchListenText(t: TFunction, q: Pick<ListenQuestion, 'prompt'>): { title: string; hint: string } {
  const f = tr(t);
  return { title: f(`listen.questions.${q.prompt}`), hint: f('pitch.hints.listen') };
}

/** The words of a drawn option of T7 by ear (a short or long way up). */
export function leapLabel(t: TFunction, option: Extract<ListenOption, { kind: 'leap' }>): string {
  return tr(t)(option.value === 'short' ? 'pitch.labels.leapShort' : 'pitch.labels.leapLong');
}

/** The line of the feedback of a T7 question by ear. */
export function pitchListenLine(
  t: TFunction,
  q: Pick<ListenQuestion, 'prompt' | 'options'>,
  rightIndex: number,
): string {
  const f = tr(t);
  const right = q.options[rightIndex]!;
  switch (q.prompt) {
    case 't7WhichLeap':
      return f(
        right.kind === 'leap' && right.value === 'short' ? 'pitch.feedback.leapShort' : 'pitch.feedback.leapLong',
      );
    case 't7ToneOrSemitone':
      return f(right.value === 'tone' ? 'pitch.feedback.heardTone' : 'pitch.feedback.heardSemitone');
    case 't7SameSize':
      return f('pitch.feedback.sameSize', { number: rightIndex + 1 });
    default:
      return f('pitch.feedback.wasSound', { number: rightIndex + 1 });
  }
}
