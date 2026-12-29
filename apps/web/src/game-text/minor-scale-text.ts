/**
 * T11 · Escalas menores: the words of its questions, options and feedback (sheet
 * `docs/trilha/T11-escalas-menores/FICHA.md`). A scale is always told by its tonic, its form and,
 * when it changes the notes, its direction. Raising a degree is never "pôr um sustenido" (it may be a
 * ♮), and no text gives a scale a feeling.
 *
 * Imports only `note-name` and `scale-name`: `pitch-text`, `scale-text` and `listen-subjects` use it.
 */
import type {
  FindPrompt,
  KeyCard,
  ListenOption,
  ListenPrompt,
  ListenQuestion,
  NoteName,
  PitchClaim,
  PitchOption,
  PitchVisual,
  PlacePrompt,
  PublicPitchQuestion,
  PublicScaleSequenceQuestion,
} from '@clube/games';
import {
  type Note,
  type PitchedNote,
  type ScaleMode,
  degreeNoteOf,
  minorKeySignature,
  relativeMajorOf,
  relativeMinorOf,
  signOfAccidental,
} from '@clube/theory';
import type { TFunction } from 'i18next';
import { noteName, pitchName, spelledName } from './note-name';
import { noteOfName, scaleName, scaleNames } from './scale-name';

type Translate = (key: string, values?: Record<string, unknown>) => string;
const tr = (t: TFunction) => t as unknown as Translate;
type Way = 'up' | 'down';

const isMinor = (mode: ScaleMode | undefined): boolean => mode !== undefined && mode !== 'major';
const nameOfNote = (n: Note): NoteName => ({ letter: n.letter, sign: signOfAccidental(n.accidental) ?? 'none' });
const wayWord = (t: TFunction, way: Way): string => tr(t)(`scale.ways.${way}`);
const semitones = (t: TFunction, count: number): string => tr(t)('interval.semitones', { count });
const runText = (notes: readonly PitchedNote[]): string => notes.map(pitchName).join(' ');

/** "Ré menor melódica clássica, subindo": the way is told only where it changes the notes. */
export const scaleWay = (t: TFunction, tonic: NoteName, mode: ScaleMode, way: Way | undefined): string =>
  way === undefined
    ? scaleName(t, tonic, mode)
    : tr(t)('minor.options.scaleWay', { scale: scaleName(t, tonic, mode), way: wayWord(t, way) });

/** What raises, or not, the 6 and the 7 of a form going one way. */
export function formRule(t: TFunction, mode: ScaleMode | undefined, way: Way): string {
  const f = tr(t);
  if (mode === 'harmonic') return f('minor.feedback.harmonic');
  if (mode === 'melodic') return f(way === 'up' ? 'minor.feedback.melodicUp' : 'minor.feedback.melodicDown');
  return f('minor.feedback.natural');
}

// ---- the `pitch` questions

/** The asks that are only about minor scales or about how two scales are related. */
const MINOR_ASKS = [
  'degreeChange',
  'stepBetween',
  'relativeMinor',
  'relativeMajor',
  'scaleRelation',
  'wrongKeyOfScale',
  'raisedDegree',
  'raisedDegrees',
  'breaksForm',
  'whichForm',
  'melodicNote',
  'wrongWriting',
  'notInScale',
  'variesInMotif',
  'degreeGroup',
  'segmentDown',
] as const satisfies readonly PublicPitchQuestion['ask'][];
const ASKS = new Set<PublicPitchQuestion['ask']>(MINOR_ASKS);

/** True for a question told in minor scales: its own asks, or a shared one with a minor `mode`. */
export const isMinorPitch = (q: Pick<PublicPitchQuestion, 'ask' | 'mode'>): boolean =>
  ASKS.has(q.ask) || isMinor(q.mode);

const titleKey = (q: PublicPitchQuestion): string => {
  switch (q.ask) {
    case 'whichForm':
      return `minor.asks.whichForm_${q.direction ?? 'up'}`;
    case 'inScale':
    case 'notInScale':
      return `minor.asks.${q.ask}${q.direction ? 'Way' : ''}`;
    case 'scaleOfKey':
      return q.visual?.type === 'run' ? 'minor.asks.scaleOfSigns' : 'minor.asks.scaleOfKey';
    case 'soundsHere':
      return 'pitch.asks.soundsHere';
    // shared with the major scale: the same sentence with the name of the minor one
    case 'noteOfDegree':
      return 'scale.asks.noteOfDegree';
    default:
      return `minor.asks.${q.ask}`;
  }
};

/** Title and help line. */
export function minorPitchText(t: TFunction, q: PublicPitchQuestion): { title: string; hint?: string } {
  const f = tr(t);
  const title = f(titleKey(q), {
    scale: q.scale ? scaleName(t, q.scale, q.mode) : '',
    major: q.scale ? scaleName(t, q.scale, 'major') : '',
    natural: q.scale ? scaleName(t, q.scale, 'natural') : '',
    way: q.direction ? wayWord(t, q.direction) : '',
    degree: q.degree,
    toDegree: q.toDegree,
  });
  const hint = hintOf(q);
  return hint ? { title, hint: f(hint) } : { title };
}

function hintOf(q: PublicPitchQuestion): string | undefined {
  switch (q.ask) {
    case 'soundsHere':
      return 'minor.hints.ownSign';
    case 'degreeChange':
      return 'minor.hints.names';
    case 'breaksScale':
      return 'minor.hints.degrees';
    case 'relativeMinor':
    case 'relativeMajor':
    case 'scaleRelation':
      return 'minor.hints.relatives';
    case 'raisedDegree':
    case 'raisedDegrees':
      return 'minor.hints.raised';
    case 'breaksForm':
      return 'minor.hints.scale';
    case 'wrongWriting':
      return 'minor.hints.staff';
    case 'stepsDown':
      return 'scale.hints.steps';
    case 'noteOfDegree':
      return q.visual?.type === 'scales' ? 'minor.hints.names' : 'scale.hints.degrees';
    case 'variesInMotif':
      return 'scale.hints.run';
    default:
      return undefined;
  }
}

/** What an option of a minor question says: a change of a degree, a note with its distance. */
export function minorOptionText(
  t: TFunction,
  option: Extract<PitchOption, { kind: 'degreeChange' | 'noteStep' }>,
): string {
  const f = tr(t);
  return option.kind === 'degreeChange'
    ? f(`minor.options.change_${option.semitones}`, { degree: option.degree })
    : f('minor.options.step', { note: spelledName(option.name), semitones: semitones(t, option.semitones) });
}

/** What a card says of its drawing: a scale (and its way), or the degrees shown. */
export function minorClaimText(t: TFunction, claim: Extract<PitchClaim, { type: 'scale' | 'degrees' }>): string {
  return claim.type === 'scale'
    ? scaleWay(t, claim.tonic, claim.mode, claim.direction)
    : tr(t)('minor.options.degrees', { from: claim.from, to: claim.to });
}

/** Two scales to compare, for screen readers. */
export function scalesLabel(t: TFunction, v: Extract<PitchVisual, { type: 'scales' }>): string {
  const f = tr(t);
  const scales = v.scales.map((s) =>
    s.notes
      ? f('minor.labels.scaleNotes', { scale: scaleName(t, s.tonic, s.mode), names: s.notes.map(pitchName).join(', ') })
      : scaleName(t, s.tonic, s.mode),
  );
  return f('minor.labels.scales', { scales: scales.join('; ') });
}

const relativeMajorName = (t: TFunction, minor: NoteName) =>
  scaleName(t, nameOfNote(relativeMajorOf(noteOfName(minor))), 'major');
const relativeMinorName = (t: TFunction, major: NoteName) =>
  scaleName(t, nameOfNote(relativeMinorOf(noteOfName(major))), 'minor');

/** "Ré menor usa a armadura da relativa, Fá maior. Sinais: Si♭." */
export function minorKeyLine(t: TFunction, tonic: NoteName): string {
  const f = tr(t);
  const signs = minorKeySignature(noteOfName(tonic)).map(noteName);
  const names = signs.length > 0 ? f('minor.feedback.signs', { names: signs.join(', ') }) : f('minor.feedback.noSigns');
  return `${f('minor.feedback.sameKey', { minor: scaleName(t, tonic, 'minor'), major: relativeMajorName(t, tonic) })} ${names}`;
}

/** The degrees `from` to `to` of a scale going one way, by their names ("Lá Si Dó♯ Ré"). */
function stretchNames(tonic: NoteName, mode: ScaleMode, way: Way, from: number, to: number): string {
  const step = to < from ? -1 : 1;
  return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) =>
    noteName(degreeNoteOf(noteOfName(tonic), mode, from + i * step, way)),
  ).join(' ');
}

/** The line of the feedback: what is right, and why. `answer`, the words of the right option. */
export function minorPitchFeedbackLine(
  t: TFunction,
  q: PublicPitchQuestion,
  answer: string,
  rightIndex: number,
): string {
  const f = tr(t);
  const fb = (key: string, values?: Record<string, unknown>) => f(`minor.feedback.${key}`, values);
  const mode = q.mode ?? 'natural';
  const way = q.direction ?? 'up';
  const right = q.options[rightIndex]!;
  const card = fb('card', { number: rightIndex + 1 });
  const scale = q.scale ? scaleName(t, q.scale, mode) : '';
  /** The whole scale by its names; its way is told where it matters. */
  const names = () =>
    q.scale
      ? q.direction
        ? fb('namesWay', { scale, way: wayWord(t, way), names: scaleNames(q.scale, way, mode) })
        : fb('names', { scale, names: scaleNames(q.scale, way, mode) })
      : '';
  switch (q.ask) {
    case 'soundsHere':
      return fb('ownSign', { note: answer });
    case 'noteOfDegree':
      return q.degree === 3
        ? fb('third', { scale, note: answer })
        : `${fb('degree', { degree: q.degree, scale, note: answer })} ${fb('changed')}`;
    case 'degreeChange':
      return fb('changed');
    case 'stepBetween': {
      const [first, second] = q.visual?.type === 'names' ? q.visual.pair.map(pitchName) : [];
      const tone = right.kind === 'word' && right.value === 'tone';
      return `${fb(tone ? 'tone' : 'semitone', { first, second })} ${fb('natural')}`;
    }
    case 'breaksScale':
      return `${card} ${names()}`;
    case 'stepsDown':
      return fb('stepsDown');
    case 'segmentDown':
      return names();
    case 'relativeMinor':
      return fb('relativeMinor', {
        major: scaleName(t, q.scale!, 'major'),
        minor: relativeMinorName(t, q.scale!),
      });
    case 'relativeMajor':
      return fb('relativeMajor', { minor: scale, major: relativeMajorName(t, q.scale!) });
    case 'scaleRelation': {
      const relation = right.kind === 'word' ? right.value : 'relative';
      const minor = q.visual?.type === 'scales' ? q.visual.scales.find((s) => s.mode !== 'major') : undefined;
      return fb(relation, {
        minor: minor ? scaleName(t, minor.tonic, 'minor') : '',
        major: minor ? relativeMajorName(t, minor.tonic) : '',
      });
    }
    case 'keyOfScale':
      return minorKeyLine(t, q.scale!);
    case 'scaleOfKey':
      return right.kind === 'scale' ? minorKeyLine(t, right.tonic) : '';
    case 'wrongKeyOfScale':
      return right.kind === 'card' && right.claim.type === 'scale'
        ? `${card} ${minorKeyLine(t, right.claim.tonic)}`
        : card;
    case 'raisedDegree':
      return `${fb('raised', { degree: q.degree, note: answer })} ${formRule(t, mode, way)}`;
    case 'raisedDegrees':
      return `${formRule(t, mode, way)} ${names()}`;
    case 'whichForm': {
      const form = right.kind === 'word' ? right.value : undefined;
      if (form === 'formNaturalOrMelodic') return fb('sameDown');
      return form === 'formHarmonic'
        ? fb('harmonic')
        : form === 'formMelodic'
          ? fb('melodicUp')
          : fb('heardForm_natural');
    }
    case 'breaksForm': {
      if (right.kind !== 'card' || right.claim.type !== 'scale') return card;
      const { tonic, mode: form, direction = 'up' } = right.claim;
      const [from, to] = direction === 'up' ? [5, 8] : [8, 5];
      const stretch = fb('stretch', {
        scale: scaleName(t, tonic, form),
        way: wayWord(t, direction),
        from,
        to,
        names: stretchNames(tonic, form, direction, from!, to!),
      });
      return `${card} ${stretch}`;
    }
    case 'melodicNote':
      return right.kind === 'noteStep'
        ? `${formRule(t, mode, way)} ${fb('melodicNote', {
            degree: q.degree,
            toDegree: q.toDegree,
            note: spelledName(right.name),
            semitones: semitones(t, right.semitones),
          })}`
        : '';
    case 'wrongWriting':
      return `${card} ${names()}`;
    case 'inScale':
    case 'notInScale':
      return `${names()} ${fb('model')}`;
    case 'variesInMotif':
      return fb(right.kind === 'word' && right.value === 'noDegree' ? 'variesNone' : 'varies');
    case 'degreeGroup':
      return fb('group', { names: answer });
    default:
      return answer;
  }
}

// ---- Ache no instrumento, Ponha na pauta and Monte a sequência

export type DegreeFindPrompt = Extract<FindPrompt, { type: 'scaleDegree' }>;

/** "Toque o grau 3 de Mi menor": the upper tonic has no number of its own. */
export const degreeFindText = (t: TFunction, p: DegreeFindPrompt): { title: string } => ({
  title: tr(t)(p.degree === 8 ? 'minor.find.upperTonic' : 'minor.find.scaleDegree', {
    degree: p.degree,
    scale: scaleName(t, p.scale, p.mode),
  }),
});

export function degreeFindFeedback(
  t: TFunction,
  p: DegreeFindPrompt,
  result: 'correct' | 'partial' | 'wrong',
): { title: string; line: string } {
  const f = tr(t);
  const note = noteName(degreeNoteOf(noteOfName(p.scale), p.mode, p.degree));
  const is = f(p.degree === 8 ? 'minor.feedback.upperTonic' : 'minor.feedback.keyIs', { degree: p.degree, note });
  return { title: f(`scale.feedback.${result}`), line: `${is} ${f('minor.feedback.sameInForms')}` };
}

type DegreePlacePrompt = Extract<PlacePrompt, { type: 'scaleDegree' }>;

/** "Escreva o grau 6 de Ré menor melódica clássica, descendo." */
export const minorPlaceTitle = (t: TFunction, p: DegreePlacePrompt): string =>
  tr(t)('minor.write.scaleDegree', {
    degree: p.degree,
    scale: scaleName(t, p.scale, p.mode),
    way: wayWord(t, p.direction ?? 'up'),
  });

/** Why the note has (or not) a sign: it raises the degree, answers one before it, or comes after a bar line. */
export function minorPlaceReason(
  t: TFunction,
  p: DegreePlacePrompt,
  note: string,
  context: { readonly step: number; readonly bar?: boolean } | undefined,
  rightStep: number,
): string {
  const same = context?.step === rightStep;
  const reason = !same ? 'writeRaised' : context?.bar ? 'writeAfterBar' : 'writeRestored';
  return `${tr(t)('minor.feedback.writeNote', { degree: p.degree, note })} ${tr(t)(`minor.feedback.${reason}`)}`;
}

/** What each empty place of a motif may hold: "3 ou 5" (8 is the tonic again). */
export const motifDegrees = (t: TFunction, places: readonly (readonly number[])[]): string[] =>
  places.map((degrees) => [...degrees].sort((a, b) => a - b).join(tr(t)('minor.sequence.or')));

type MinorSequence = Pick<PublicScaleSequenceQuestion, 'ask' | 'scale' | 'mode' | 'direction' | 'motif'>;

/** The title of a Monte a sequência whose words are its own in minor; undefined for the shared ones. */
export function minorSequenceTitle(t: TFunction, q: MinorSequence): string | undefined {
  const f = tr(t);
  const scale = q.scale ? scaleName(t, q.scale, q.mode) : '';
  if (q.ask === 'motif')
    return f(q.mode === 'melodic' ? 'minor.sequence.motifWay' : 'minor.sequence.motif', {
      scale,
      way: wayWord(t, q.direction),
    });
  if (q.ask === 'thereAndBack') return f('minor.sequence.thereAndBack', { scale });
  if (q.ask === 'buildSteps' && isMinor(q.mode)) return f('minor.sequence.buildSteps', { scale });
  return undefined;
}

/** The rule a minor sequence is built by, said after the answer. */
export function minorSequenceRule(t: TFunction, q: MinorSequence): string {
  if (q.ask === 'thereAndBack') return tr(t)('minor.feedback.melodicBoth');
  if (q.ask === 'buildSteps') return tr(t)('minor.feedback.steps');
  return formRule(t, q.mode, q.direction);
}

/** "A relativa menor começa no grau 6 da maior: Fá maior e Ré menor; …": what the links of the Pares are. */
export function relativesLine(t: TFunction, left: readonly KeyCard[]): string {
  const list = left
    .flatMap((card) =>
      card.kind === 'scale'
        ? [
            tr(t)('minor.feedback.pair', {
              major: scaleName(t, card.tonic, 'major'),
              minor: relativeMinorName(t, card.tonic),
            }),
          ]
        : [],
    )
    .join('; ');
  return tr(t)('minor.feedback.pairs', { list });
}

// ---- Ouça e responda

/** The prompts about whole scales and their forms by ear. */
const SCALE_PROMPTS = [
  'whichMinorThird',
  'whichLeadingTone',
  'whichMinorScale',
  'whichMajorScale',
  'scaleOfRun',
  'scaleMode',
  'whichHarmonicForm',
  'minorForm',
  'scaleThereAndBack',
  'nearerToTonic',
  'fartherFromTonic',
] as const satisfies readonly ListenPrompt[];
export type ScaleByEarPrompt = (typeof SCALE_PROMPTS)[number];
export const isScaleByEar = (prompt: ListenPrompt): prompt is ScaleByEarPrompt =>
  (SCALE_PROMPTS as readonly ListenPrompt[]).includes(prompt);

type HeardQuestion = Pick<ListenQuestion, 'prompt' | 'options' | 'scale'>;

export function minorListenText(t: TFunction, q: HeardQuestion): { title: string; hint: string } {
  const f = tr(t);
  return {
    title: f(`listen.questions.${q.prompt}`, { scale: q.scale ? scaleName(t, q.scale, 'minor') : '' }),
    hint: f(q.prompt === 'whichMinorThird' ? 'minor.hints.third' : 'minor.hints.listen'),
  };
}

const FORM_OF: Readonly<Record<string, ScaleMode>> = {
  formNatural: 'natural',
  formHarmonic: 'harmonic',
  formMelodic: 'melodic',
};

/** The line of the feedback by ear: distances and degrees, never a feeling. */
export function minorListenLine(t: TFunction, q: HeardQuestion, right: ListenOption): string {
  const f = tr(t);
  const fb = (key: string, values?: Record<string, unknown>) => f(`minor.feedback.${key}`, values);
  const number = q.options.indexOf(right) + 1;
  switch (q.prompt) {
    case 'whichMinorThird':
    case 'whichMinorScale':
      return fb('heardThird', { number });
    case 'whichMajorScale':
      return fb('heardMajorThird', { number });
    case 'whichLeadingTone':
      return fb('heardLeading', { number });
    case 'whichHarmonicForm':
      return fb('heardHarmonic', { number });
    case 'scaleMode':
      return fb(right.value === 'modeMajor' ? 'heardMode_major' : 'heardMode_minor');
    case 'minorForm':
      return fb(`heardForm_${FORM_OF[String(right.value)] ?? 'natural'}`);
    case 'scaleOfRun':
    case 'scaleThereAndBack':
      return right.kind === 'run' ? fb('heardRun', { names: runText(right.value) }) : '';
    case 'nearerToTonic':
      return fb('heardNearer', { number });
    case 'fartherFromTonic':
      return fb('heardFarther', { number });
    default:
      return '';
  }
}
