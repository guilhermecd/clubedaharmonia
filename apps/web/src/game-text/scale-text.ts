/**
 * T8 · Escala maior: the words of its questions, drawings and feedback (sheet
 * `docs/trilha/T8-escala-maior/FICHA.md`). Names are Dó-Ré-Mi with the sign after them ("Fá♯");
 * octaves are never shown as numbers; a step is "T" (tom) or "ST" (semitom). The words never call
 * a scale happy or sad: the questions are about its names, steps, degrees and sound.
 *
 * Imports no text that imports it: `pitch-text` uses this module for the drawings and options of T8.
 */
import type {
  FindPrompt,
  ListenQuestion,
  NoteName,
  PitchOption,
  PitchVisual,
  PlacePrompt,
  PublicPitchQuestion,
  PublicScaleSequenceQuestion,
  ScaleItem,
} from '@clube/games';
import { type PitchedNote, type PrintedSign, type ScaleMode, type WrittenNote, pathStepsRight } from '@clube/theory';
import type { TFunction } from 'i18next';
import { isKeysigSequence, keysigSequenceText } from './keysig-text';
import { minorPlaceReason, minorPlaceTitle, minorSequenceRule, minorSequenceTitle } from './minor-scale-text';
import { pitchName, spelledName } from './note-name';
import { scaleName, scaleNames } from './scale-name';
import { chordSequenceText, isChordSequence } from './chord-text';
import { isIntervalSequence, intervalSequenceFeedback, intervalSequenceText } from './interval-text';

type Translate = (key: string, values?: Record<string, unknown>) => string;
const tr = (t: TFunction) => t as unknown as Translate;
type Result = 'correct' | 'partial' | 'wrong';

// the names of the scales live apart, so the texts this module imports use them too
export { scaleName, scaleNames };

/** "Dó Ré Mi": names in a row; an empty place is "_". */
export const runNames = (notes: readonly (PitchedNote | null)[]): string =>
  notes.map((n) => (n ? pitchName(n) : '_')).join(' ');

/** The key of a step's word: 1 a semitone, 2 a tone. */
export const stepKey = (step: number): 'semitone' | 'tone' => (step === 1 ? 'semitone' : 'tone');

/** "T T ST": steps written short (1 a semitone, 2 a tone); an empty place is "_". */
export const stepsShort = (t: TFunction, steps: readonly (number | null)[]): string =>
  steps.map((s) => (s === null ? '_' : tr(t)(`scale.step.${stepKey(s)}`))).join(' ');

/** "tom, tom, semitom": steps said in full, for screen readers. */
const stepsSpoken = (t: TFunction, steps: readonly (number | null)[]): string =>
  steps.map((s) => (s === null ? tr(t)('scale.labels.gap') : tr(t)(`scale.stepSpoken.${stepKey(s)}`))).join(', ');

/** A written note's name ("Fá♯"). */
const writtenName = (n: WrittenNote): string => spelledName({ letter: n.letter, sign: n.sign });

// ---- drawings and options of `pitch` questions (used by `pitch-text`)

/** What a T8 drawing shows, for screen readers (never the answer: an empty place is said empty). */
export function scaleVisualLabel(
  t: TFunction,
  v: Extract<PitchVisual, { type: 'run' | 'steps' | 'staffRun' }>,
): string {
  const f = tr(t);
  switch (v.type) {
    case 'run':
      return f('scale.labels.run', {
        names: v.notes.map((n) => (n ? pitchName(n) : f('scale.labels.gap'))).join(', '),
      });
    case 'steps':
      return f('scale.labels.steps', { steps: stepsSpoken(t, v.steps) });
    case 'staffRun':
      return f('scale.labels.staffRun', {
        clef: f(`scale.labels.${v.clef === 'bass' ? 'fa' : 'sol'}`),
        notes: v.notes
          .map((n, i) =>
            n === null
              ? f('scale.labels.gap')
              : i === v.marked
                ? f('scale.labels.marked', { name: writtenName(n) })
                : writtenName(n),
          )
          .join(', '),
      });
  }
}

/** The words of a T8 option: names, steps, a degree, where the semitones are or a scale. */
export function scaleOptionText(
  t: TFunction,
  option: Extract<PitchOption, { kind: 'run' | 'steps' | 'degree' | 'semitones' | 'scale' }>,
): string {
  const f = tr(t);
  switch (option.kind) {
    case 'run':
      // T11: a key signature told by its signs may have none
      return option.notes.length === 0 ? f('minor.options.noSigns') : runNames(option.notes);
    case 'steps':
      return stepsShort(t, option.steps);
    case 'degree':
      return f('scale.degree', { degree: option.value });
    case 'semitones': {
      const [first, second] = option.at;
      return f('scale.semitones', { first, firstNext: first! + 1, second, secondNext: second! + 1 });
    }
    case 'scale':
      return scaleName(t, option.tonic, option.mode);
  }
}

// ---- the `pitch` questions of T8 (Relâmpago and Ache o erro)

/** The asks of T8: their texts are under `scale.asks`. */
const SCALE_ASKS = new Set<PublicPitchQuestion['ask']>([
  'scaleOrder',
  'whichDirection',
  'breaksOrder',
  'missingInScale',
  'majorFormula',
  'whereSemitones',
  'wrongStep',
  'completesPattern',
  'degreeOfNote',
  'noteOfDegree',
  'whichTonic',
  'whichScaleName',
  'tonicDegrees',
  'upperTonicDegree',
  'spellDegree',
  'breaksScale',
  'stepsDown',
  'nextInScale',
  'degreeOfWritten',
  'spellGap',
  'wrongPitchWritten',
  'wrongSpelling',
  'fixMarked',
  'inScale',
  'outsideScale',
  'melodyInScale',
  'validNext',
]);

/** True for a `pitch` question of T8. */
export const isScalePitch = (q: Pick<PublicPitchQuestion, 'ask'>): boolean => SCALE_ASKS.has(q.ask);

/** Asks whose text changes with the way (`_up`, `_down`). */
const BY_WAY = new Set<PublicPitchQuestion['ask']>(['scaleOrder', 'breaksOrder', 'nextInScale', 'validNext']);

/** Title and help line of a T8 `pitch` question. */
export function scalePitchText(t: TFunction, q: PublicPitchQuestion): { title: string; hint?: string } {
  const f = tr(t);
  const key = BY_WAY.has(q.ask) ? `${q.ask}_${q.direction ?? 'up'}` : q.ask;
  const title = f(`scale.asks.${key}`, {
    scale: q.scale ? scaleName(t, q.scale) : '',
    note: q.note ? pitchName(q.note) : '',
    degree: q.degree,
  });
  const v = q.visual;
  const hint =
    v?.type === 'staffRun' || v?.type === 'staff'
      ? f('scale.hints.staff')
      : v?.type === 'run'
        ? f(q.ask === 'degreeOfNote' || q.ask === 'noteOfDegree' ? 'scale.hints.degrees' : 'scale.hints.run')
        : q.options.some((o) => o.kind === 'steps')
          ? f('scale.hints.steps')
          : undefined;
  return hint ? { title, hint } : { title };
}

/** The words of the right option of a T8 question, when it has words (a name, a degree, a word…). */
function answerWords(t: TFunction, option: PitchOption): string {
  switch (option.kind) {
    case 'name':
      return option.register
        ? tr(t)(`pitch.register.${option.register}`, { name: spelledName(option.name) })
        : spelledName(option.name);
    case 'word':
      return tr(t)(`pitch.words.${option.value}`);
    case 'run':
    case 'steps':
    case 'degree':
    case 'semitones':
    case 'scale':
      return scaleOptionText(t, option);
    case 'pair':
    case 'keys':
    case 'card':
    case 'key':
    case 'marks':
    case 'degreeChange':
    case 'noteStep':
      return '';
  }
}

/** The tonic of a run of names (its first note), as a name. */
const tonicOfRun = (v: PitchVisual | undefined): NoteName | undefined => {
  const first = v?.type === 'run' ? v.notes.find((n) => n !== null) : undefined;
  return first ? { letter: first.note.letter, sign: signOf(first.note.accidental) } : undefined;
};
const signOf = (accidental: number): PrintedSign => (accidental > 0 ? 'sharp' : accidental < 0 ? 'flat' : 'none');

/** The line of the feedback of a T8 `pitch` question: what is right, and why. */
export function scalePitchFeedbackLine(t: TFunction, q: PublicPitchQuestion, rightIndex: number): string {
  const f = tr(t);
  const right = q.options[rightIndex]!;
  const answer = answerWords(t, right);
  const number = rightIndex + 1;
  const scale = q.scale ? scaleName(t, q.scale) : '';
  const way = q.direction ?? 'up';
  const names = q.scale ? scaleNames(q.scale, way) : '';
  switch (q.ask) {
    case 'scaleOrder':
      return f(`scale.feedback.direction_${way}`, { names: answer });
    case 'whichDirection': {
      const goes = right.kind === 'word' && right.value === 'down' ? 'down' : 'up';
      return f(`scale.feedback.direction_${goes}`, { names: q.visual?.type === 'run' ? runNames(q.visual.notes) : '' });
    }
    case 'breaksOrder':
    case 'breaksScale':
    case 'outsideScale':
    case 'wrongPitchWritten':
      return `${f('scale.feedback.card', { number })} ${f('scale.feedback.scale', { scale, names: scaleNames(q.scale!) })}`;
    case 'wrongSpelling':
      return `${f('scale.feedback.card', { number })} ${f('scale.feedback.spelling', { names: scaleNames(q.scale!) })}`;
    case 'missingInScale':
    case 'completesPattern':
    case 'spellGap':
    case 'fixMarked':
      return q.scale ? f('scale.feedback.scale', { scale, names: scaleNames(q.scale) }) : f('scale.feedback.formulaUp');
    case 'majorFormula':
      return f('scale.feedback.formulaUp');
    case 'stepsDown':
      return f('scale.feedback.formulaDown');
    case 'whereSemitones':
      return `${f('scale.feedback.semitones')} ${f('scale.feedback.formulaUp')}`;
    case 'wrongStep':
      return `${f('scale.feedback.card', { number })} ${f('scale.feedback.formulaUp')}`;
    case 'degreeOfNote':
      return f('scale.feedback.degreeOf', { scale, note: pitchName(q.note!), degree: degreeIn(right) });
    case 'noteOfDegree':
    case 'spellDegree':
      return f('scale.feedback.spelled', { scale, degree: q.degree, note: answer });
    case 'whichTonic':
    case 'whichScaleName': {
      const tonic = tonicOfRun(q.visual);
      return tonic ? f('scale.feedback.tonic', { note: spelledName(tonic), scale: scaleName(t, tonic) }) : answer;
    }
    case 'tonicDegrees':
    case 'upperTonicDegree':
      return f('scale.feedback.tonicTwice', { note: pitchName(q.note!) });
    case 'nextInScale':
      return f('scale.feedback.next', {
        note: pitchName(q.note!),
        way: f(`scale.ways.${way}`),
        answer,
      });
    case 'validNext':
      return f('scale.feedback.validNext', { answer, scale, way: f(`scale.goes.${way}`), note: pitchName(q.note!) });
    case 'degreeOfWritten': {
      const written = q.visual?.type === 'staff' ? q.visual.notes[0] : undefined;
      return written
        ? f('scale.feedback.written', { note: spelledName(written), scale, degree: degreeIn(right) })
        : answer;
    }
    case 'inScale':
      return f('scale.feedback.inScale', { note: answer, scale, names });
    case 'melodyInScale':
      return f('scale.feedback.melody', { number, scale });
    default:
      return answer;
  }
}

const degreeIn = (option: PitchOption): number | undefined => (option.kind === 'degree' ? option.value : undefined);

// ---- Ache no instrumento of T8 (`scalePath`, `inScale`; a `path` with its scale)

export type ScaleFindPrompt = Extract<FindPrompt, { type: 'scalePath' | 'inScale' }>;
export const isScaleFind = (p: FindPrompt): p is ScaleFindPrompt => p.type === 'scalePath' || p.type === 'inScale';

/** Title and help line; `lit` the keys lit by the question (EM15: a beginning already built). */
export function scaleFindText(
  t: TFunction,
  p: ScaleFindPrompt,
  lit: readonly number[],
): { title: string; hint: string } {
  const f = tr(t);
  const scale = scaleName(t, p.scale, p.type === 'scalePath' ? p.mode : undefined);
  if (p.type === 'inScale')
    return {
      title: f(`scale.find.inScale_${p.direction}`, { scale, limit: pitchName(p.limit) }),
      hint: f('scale.find.inScaleHint'),
    };
  return {
    title: f(`scale.find.${lit.length > 1 ? 'scalePathMore' : 'scalePath'}_${p.direction}`, { scale }),
    hint: f('scale.find.scalePathHint'),
  };
}

/** "Em Sol maior: tom ↑, tom ↑" (EM26, EM33): the steps of T7.10 with their scale. */
export const pathInScale = (t: TFunction, scale: NoteName, steps: string, mode?: ScaleMode): string =>
  tr(t)('scale.find.pathIn', { scale: scaleName(t, scale, mode), steps });

/**
 * The feedback of EM60: any key of the scale in the stretch was right; the green keys show them all.
 * The key tapped is never named: a black key has two names, and the scale decides which.
 */
export function inScaleFeedback(
  t: TFunction,
  p: Extract<ScaleFindPrompt, { type: 'inScale' }>,
  result: Result,
): { title: string; line: string } {
  const f = tr(t);
  const scale = scaleName(t, p.scale);
  return result === 'correct'
    ? { title: f('scale.feedback.correct'), line: f('scale.feedback.inScaleRight', { scale }) }
    : { title: f('scale.feedback.wrong'), line: f('scale.feedback.inScaleWrong', { scale }) };
}

/**
 * The feedback of a T8 Ache no instrumento. A scale built (`scalePath`): each step measured from the
 * key tapped before (the start, the last lit key, first), as in T7.10; its steps are the ones of the
 * right keys, told only now.
 */
export function scaleFindFeedback(
  t: TFunction,
  p: ScaleFindPrompt,
  result: Result,
  tapped: readonly number[],
  start: number | undefined,
  correctKeys: readonly number[],
): { title: string; line: string } {
  if (p.type === 'inScale') return inScaleFeedback(t, p, result);
  const f = tr(t);
  const title = f(`scale.feedback.${result}`);
  const scale = scaleName(t, p.scale, p.mode);
  if (result === 'correct') return { title, line: f('scale.feedback.pathRight', { scale }) };
  const from = start ?? 0;
  const steps = correctKeys.map((key, i) => key - (i === 0 ? from : correctKeys[i - 1]!));
  const right = pathStepsRight(from, steps, tapped);
  const first = right.indexOf(false);
  const lines = [f('pitch.feedback.pathSteps', { right: right.filter(Boolean).length, total: steps.length })];
  if (first >= 0) {
    const step = steps[first]!;
    lines.push(
      f('pitch.feedback.pathFirstWrong', {
        number: first + 1,
        step: f(`pitch.steps.${step > 0 ? 'up' : 'down'}_${Math.abs(step)}`),
      }),
    );
  }
  lines.push(f('scale.feedback.scale', { scale, names: scaleNames(p.scale, p.direction, p.mode) }));
  return { title, line: lines.join(' ') };
}

// ---- Ponha na pauta of T8 (EM40, EM46)

export type ScalePlacePrompt = Extract<PlacePrompt, { type: 'scaleDegree' | 'fixWritten' }>;
export const isScalePlace = (p: PlacePrompt): p is ScalePlacePrompt =>
  p.type === 'scaleDegree' || p.type === 'fixWritten';

/** "Escreva o grau 4 de Fá maior." */
export const scalePlaceTitle = (t: TFunction, p: ScalePlacePrompt): string =>
  p.type === 'scaleDegree' && p.mode
    ? minorPlaceTitle(t, p)
    : tr(t)(`scale.write.${p.type}`, { degree: p.degree, scale: scaleName(t, p.scale) });

/** The help line: the tonic already written, or the note to correct. */
export const scalePlaceHint = (t: TFunction, p: ScalePlacePrompt): string =>
  p.type === 'scaleDegree' && p.mode
    ? `${tr(t)('minor.write.hint')} ${tr(t)('minor.write.hintNote')}`
    : tr(t)(p.type === 'scaleDegree' ? 'scale.write.hintDegree' : 'scale.write.hintFix');

/** The feedback of EM40 and EM46: the place and the sign, said apart (the right note after the answer). */
export function scalePlaceFeedback(
  t: TFunction,
  p: ScalePlacePrompt,
  right: NoteName,
  answer: { step: number; sign: PrintedSign },
  rightStep: number,
  result: Result,
  /** T11: the note written before it, which may change the sign it needs. */
  context?: { readonly step: number; readonly bar?: boolean },
): { title: string; line: string } {
  const f = tr(t);
  const title = f(`scale.feedback.${result}`);
  const note = spelledName(right);
  if (p.type === 'scaleDegree' && p.mode) {
    const reason = minorPlaceReason(t, p, note, context, rightStep);
    const placed = answer.step === rightStep && result !== 'correct';
    return { title, line: placed ? `${f('scale.feedback.writeSign', { note })} ${reason}` : reason };
  }
  if (result === 'correct') return { title, line: f('scale.feedback.writeRight', { note }) };
  if (answer.step === rightStep) return { title, line: f('scale.feedback.writeSign', { note }) };
  return { title, line: f('scale.feedback.writeOther', { note, degree: p.degree, scale: scaleName(t, p.scale) }) };
}

// ---- Ouça e responda of T8 (`t8…` prompts)

/** The line of the feedback of a T8 question by ear: what the right answer shows, never a feeling. */
export function scaleListenLine(
  t: TFunction,
  q: Pick<ListenQuestion, 'prompt' | 'options'>,
  rightIndex: number,
): string {
  const f = tr(t);
  const number = rightIndex + 1;
  const right = q.options[rightIndex]!;
  switch (q.prompt) {
    case 't8SameStructure':
    case 't8SameSegment':
      return f('scale.feedback.heardSame', { number });
    case 't8DifferentStructure':
      return f('scale.feedback.heardDifferent', { number });
    case 't8WhichSteps':
      return f('scale.feedback.heardSteps', { number });
    case 't8WhichKeys':
      return f('scale.feedback.heardKeys', { number });
    case 't8WhichStaff':
      return f('scale.feedback.heardStaff', { number });
    case 't8IsMajorUp':
    case 't8IsMajorDown':
      return f(right.value === 'major' ? 'scale.feedback.heardMajor' : 'scale.feedback.heardNotMajor');
    case 't8WhichMajor':
      return f('scale.feedback.heardWhichMajor', { number });
    default:
      return '';
  }
}

/** "T T ST T T T ST": the words of a diagram of steps heard (EM50), for screen readers. */
export const heardStepsLabel = (t: TFunction, steps: readonly number[]): string =>
  tr(t)('scale.labels.steps', { steps: stepsSpoken(t, steps) });

/** A keyboard heard (EM51), for screen readers: how many keys, never which. */
export const heardKeysLabel = (t: TFunction, lit: readonly number[]): string =>
  tr(t)('scale.labels.keys', { count: lit.length });

// ---- Monte a sequência of T8 (`scaleSequence`)

/** The word of an item: a name ("Fá♯") or a step ("T", "ST"). */
export const scaleItemWord = (t: TFunction, item: ScaleItem): string =>
  item.kind === 'name' ? pitchName(item.note) : tr(t)(`scale.step.${stepKey(item.value)}`);

/** Title and help line of a Monte a sequência of T8. */
export function scaleSequenceText(t: TFunction, q: PublicScaleSequenceQuestion): { title: string; hint: string } {
  if (isKeysigSequence(q)) return keysigSequenceText(t, q);
  if (isIntervalSequence(q)) return intervalSequenceText(t, q);
  if (isChordSequence(q)) return chordSequenceText(t, q);
  const f = tr(t);
  const tonic = q.scale ? spelledName(q.scale) : '';
  const title =
    minorSequenceTitle(t, q) ??
    f(`scale.sequence.${q.ask}_${q.direction}`, { scale: q.scale ? scaleName(t, q.scale, q.mode) : '', tonic });
  const hint =
    q.ask === 'melody'
      ? `${f(q.reusable ? 'scale.sequence.hintBank' : 'scale.sequence.hint')} ${f('scale.sequence.hintMelody')}`
      : q.motif
        ? `${f(`minor.sequence.order.${q.motif.order}`)} ${f('scale.sequence.hintSpelling')}`
        : q.spelling
          ? f('scale.sequence.hintSpelling')
          : f(q.reusable ? 'scale.sequence.hintBank' : 'scale.sequence.hint');
  return { title, hint };
}

/** The feedback of a Monte a sequência of T8 (EM61: an example, never the only answer). */
export function scaleSequenceFeedback(
  t: TFunction,
  q: PublicScaleSequenceQuestion,
  result: Result,
  right: number,
  example: readonly string[],
): { title: string; line: string } {
  if (isIntervalSequence(q)) return intervalSequenceFeedback(t, q, result);
  const f = tr(t);
  const title = f(`scale.feedback.${result}`);
  const total = q.slots.filter((s) => s === null).length;
  const scale = q.scale ? scaleName(t, q.scale, q.mode) : '';
  if (q.ask === 'motif') {
    if (result === 'correct') return { title, line: f('minor.feedback.motifRight', { scale }) };
    const places = f('scale.feedback.sequenceSome', { right, total });
    return { title, line: `${places} ${f('minor.feedback.motifExample', { names: example.join(' ') })}` };
  }
  if (q.mode && q.mode !== 'major') {
    const rule = minorSequenceRule(t, q);
    return {
      title,
      line: result === 'correct' ? rule : `${f('scale.feedback.sequenceSome', { right, total })} ${rule}`,
    };
  }
  if (q.ask === 'melody') {
    if (result === 'correct')
      return { title, line: f('scale.feedback.melodyRight', { scale, way: f(`scale.ways.${q.direction}`) }) };
    const places = f('scale.feedback.sequenceSome', { right, total });
    const end = right === total ? ` ${f('scale.feedback.melodyEnd', { way: f(`scale.goes.${q.direction}`) })}` : '';
    return { title, line: `${places}${end} ${f('scale.feedback.melodyExample', { names: example.join(' ') })}` };
  }
  if (result === 'correct') {
    return {
      title,
      line:
        q.scale && q.ask !== 'buildSteps'
          ? f('scale.feedback.scale', { scale, names: scaleNames(q.scale, q.direction) })
          : f('scale.feedback.sequenceRight'),
    };
  }
  const line = f('scale.feedback.sequenceSome', { right, total });
  return {
    title,
    line:
      q.ask === 'buildSteps'
        ? `${line} ${f(q.direction === 'up' ? 'scale.feedback.formulaUp' : 'scale.feedback.formulaDown')}`
        : line,
  };
}
