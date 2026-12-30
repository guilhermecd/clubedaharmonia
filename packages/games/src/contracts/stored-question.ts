/**
 * The check of a question read back from the database. Rounds keep their questions (with the
 * answers) as JSON, and a Revisão item keeps the question it came from for weeks: a question
 * stored by an older version may not have today's shape. Read back, a question goes through
 * `parseTrailQuestion` before it is graded, shown or turned public; one that does not fit is
 * reported, never guessed at, and the record stays as it is.
 *
 * Imported from `@clube/games/stored` (only the API), so the app does not carry zod.
 */
import {
  CHORD_MARKS,
  FIGURES,
  INTERVAL_QUALITIES,
  LETTERS,
  METER_BEATS,
  METER_UNITS,
  PRINTED_SIGNS,
  SCALE_MODES,
  TRIAD_PARTS,
  TRIAD_QUALITIES,
} from '@clube/theory';
import { z } from 'zod';
import {
  KEY_ANSWERS,
  KEY_ASKS,
  MOVES,
  SOUND_SEQUENCE_ASKS,
  STAFF_ANSWERS,
  STAFF_TEXT_ASKS,
  type StaffAnswer,
  type TrailAnswer,
  type TrailQuestion,
  isCurrentQuestion,
} from '../keyboard/questions';
import type { PlannedQuestion } from '../keyboard/rounds';
import { ARROW_WAYS, INSTRUMENTS, LISTEN_PROMPTS, NOISES, SYNTH_WAVES, TEXT_ANSWERS } from '../listen/questions';
import { FIGURE_TRAITS, RHYTHM_CARDS, RHYTHM_WORDS } from '../rhythm/questions';
import { METER_ASKS, METER_WORDS } from '../rhythm/meter-questions';
import { MODALITIES } from '../v2/rounds';
import { PITCH_ASKS, PITCH_WORDS } from '../pitch/questions';
import { MOTIF_ORDERS, SCALE_SEQUENCE_ASKS } from '../scale/questions';
import { INTERVAL_ASKS, INTERVAL_WORDS } from '../interval/questions';
import { CHORD_ASKS, CHORD_FACTS, CHORD_WORDS, SYMBOL_CONTEXTS } from '../chord/questions';
import { KEY_FUNCTIONS, KEY_PAIRS_ASKS, KEY_SIGNATURE_ASKS } from '../keysig/questions';

const optional = <T extends z.ZodType>(schema: T) => schema.exactOptional();
const int = z.number().int();
const letter = z.enum(LETTERS);
const clef = z.enum(['treble', 'bass']);
const upDown = z.enum(['up', 'down']);
// `STAFF_ANSWERS` is built from the parts of the type (its test checks it is the whole type)
const staffAnswer = z.enum(STAFF_ANSWERS as readonly [StaffAnswer, ...StaffAnswer[]]);

const note = z.object({
  letter,
  accidental: z.union([z.literal(-2), z.literal(-1), z.literal(0), z.literal(1), z.literal(2)]),
});
const pitched = z.object({ note, octave: int });
// T7: the sign printed before a note
const printedSign = z.enum(PRINTED_SIGNS);

// T9: a sign of a key signature as drawn, and a staff with its header and isolated notes
const keySignSymbol = z.object({ sign: z.enum(['sharp', 'flat']), step: int });
const keyStaff = z.object({
  clef,
  signs: z.array(keySignSymbol),
  notes: z.array(z.lazy(() => writtenNote)),
  time: optional(z.lazy(() => timeSignature)),
  marked: optional(int),
  numbered: optional(z.boolean()),
  regions: optional(z.object({ clef: optional(int), key: optional(int), time: optional(int), local: optional(int) })),
});

const keyboardView = z.object({
  first: pitched,
  whiteKeys: int,
  labels: z.boolean(),
  lit: z.array(int),
  minimap: optional(z.boolean()),
  reference: optional(int),
});

const soundEvent = z.object({
  at: z.number(),
  duration: z.number(),
  gain: z.number(),
  pitch: optional(z.string()),
  instrument: optional(z.enum(INSTRUMENTS)),
  noise: optional(z.enum(NOISES)),
  synth: optional(z.enum(SYNTH_WAVES)),
  levelDb: optional(z.number()),
  endLevelDb: optional(z.number()),
});
const sound = z.object({ events: z.array(soundEvent), length: optional(z.number()) });

// T10
const intervalClass = z.object({ number: int, quality: z.enum(INTERVAL_QUALITIES) });
// T11: the mode of a scale (absent: major)
const scaleMode = z.enum(SCALE_MODES);

// T12: a chord symbol as written, a triad by its name, what is told of a chord heard
const chordSymbol = z.object({
  root: z.lazy(() => noteName),
  mark: z.enum(CHORD_MARKS),
  bass: optional(z.lazy(() => noteName)),
});
const triadQuality = z.enum(TRIAD_QUALITIES);
const triadPart = z.enum(TRIAD_PARTS);
const inversion = z.union([z.literal(0), z.literal(1), z.literal(2)]);
const symbolContext = z.enum(SYMBOL_CONTEXTS);
const namedTriad = z.object({ root: z.lazy(() => noteName), quality: triadQuality });
const heardChord = z.object({
  root: z.lazy(() => noteName),
  quality: optional(triadQuality),
  inversion: optional(inversion),
  bar: optional(int),
});

const findPrompt = z.union([
  z.object({ type: z.literal('group'), size: z.union([z.literal(2), z.literal(3)]) }),
  z.object({
    type: z.literal('neighbor'),
    side: z.enum(['left', 'right']),
    size: z.union([z.literal(2), z.literal(3)]),
  }),
  z.object({ type: z.literal('inside'), size: z.literal(3), gap: z.union([z.literal(1), z.literal(2)]) }),
  z.object({ type: z.literal('inside'), size: z.literal(2) }),
  z.object({ type: z.literal('step'), letter, direction: upDown }),
  z.object({ type: z.literal('between'), low: letter, high: letter }),
  z.object({ type: z.literal('note'), letter }),
  z.object({ type: z.literal('allNotes'), letter }),
  z.object({ type: z.literal('octave'), letter, direction: upDown, nearest: optional(z.literal(true)) }),
  z.object({ type: z.literal('staff'), note: pitched, clefSign: optional(clef) }),
  z.object({ type: z.literal('staffPair'), notes: z.array(pitched), direction: upDown, clefSign: optional(clef) }),
  // T7
  z.object({
    type: z.literal('move'),
    distance: z.union([z.literal(1), z.literal(2)]),
    direction: upDown,
    from: optional(pitched),
  }),
  z.object({ type: z.literal('spelled'), note: pitched }),
  z.object({ type: z.literal('cancel'), note: pitched }),
  z.object({
    type: z.literal('path'),
    steps: z.array(int),
    scale: optional(z.lazy(() => noteName)),
    mode: optional(scaleMode),
  }),
  z.object({ type: z.literal('measure'), score: z.lazy(() => meterScore) }),
  // T8
  z.object({
    type: z.literal('scalePath'),
    scale: z.lazy(() => noteName),
    mode: optional(scaleMode),
    direction: upDown,
  }),
  z.object({ type: z.literal('inScale'), scale: z.lazy(() => noteName), direction: upDown, limit: pitched }),
  // T9
  z.object({ type: z.literal('keyStaff'), staff: keyStaff }),
  // T10
  z.object({ type: z.literal('semitones'), from: pitched, value: int, direction: upDown }),
  z.object({ type: z.literal('interval'), from: pitched, interval: intervalClass, direction: optional(upDown) }),
  z.object({ type: z.literal('heard'), from: pitched, sound }),
  // T11
  z.object({ type: z.literal('scaleDegree'), scale: z.lazy(() => noteName), mode: scaleMode, degree: int }),
  // T12
  z.object({
    type: z.literal('chord'),
    symbol: chordSymbol,
    from: pitched,
    anyOctave: optional(z.boolean()),
    context: optional(symbolContext),
  }),
  z.object({ type: z.literal('heardChord'), from: pitched, sound }),
]);

const nameStimulus = z.union([
  z.object({ type: z.literal('key'), keyboard: keyboardView }),
  z.object({ type: z.enum(['after', 'before']), letter, inOrder: optional(z.literal(true)) }),
  z.object({ type: z.literal('between'), low: letter, high: letter, direction: optional(upDown) }),
  z.object({ type: z.literal('gap'), sequence: z.array(letter.nullable()), direction: optional(upDown) }),
]);

const placePrompt = z.union([
  z.object({
    type: z.literal('note'),
    letter,
    side: optional(z.enum(['above', 'below'])),
    register: optional(z.enum(['lower', 'higher', 'middleC'])),
  }),
  z.object({ type: z.literal('key'), keyboard: keyboardView }),
  z.object({ type: z.literal('step'), direction: upDown, reference: pitched }),
  z.object({ type: z.literal('otherClef'), reference: pitched }),
  // T7
  z.object({ type: z.literal('spelled'), letter, sign: printedSign }),
  // T8
  z.object({
    type: z.literal('scaleDegree'),
    scale: z.lazy(() => noteName),
    degree: int,
    mode: optional(scaleMode),
    direction: optional(upDown),
  }),
  z.object({
    type: z.literal('fixWritten'),
    scale: z.lazy(() => noteName),
    degree: int,
    written: z.lazy(() => writtenNote),
  }),
  // T9
  z.object({ type: z.literal('row'), names: z.array(z.lazy(() => noteName)) }),
  // T10
  z.object({
    type: z.literal('interval'),
    from: pitched,
    interval: intervalClass,
    direction: optional(upDown),
    scale: optional(z.lazy(() => noteName)),
  }),
  z.object({ type: z.literal('number'), from: pitched, number: int, direction: upDown }),
  z.object({ type: z.literal('change'), from: pitched, to: pitched, interval: intervalClass }),
  z.object({ type: z.literal('invert'), kept: pitched, moved: pitched, direction: upDown }),
  // T12
  z.object({ type: z.literal('chord'), symbol: chordSymbol }),
]);

// T5: durations
const figure = z.enum(FIGURES);
const rhythmGroup = z.object({ figure, rest: z.boolean(), count: int, dotted: optional(z.boolean()) });
const rhythmSymbol = z.object({ figure, rest: z.boolean(), dotted: optional(z.boolean()) });

// T6: the bar
const literals = <T extends number>(values: readonly T[]) =>
  z.union(values.map((v) => z.literal(v)) as unknown as [z.ZodLiteral<T>, z.ZodLiteral<T>, ...z.ZodLiteral<T>[]]);
const timeSignature = z.object({ beats: literals(METER_BEATS), unit: literals(METER_UNITS) });
const meterSign = z.enum(['numbers', 'common', 'cut']);
const meterNote = z.object({
  figure,
  rest: z.boolean(),
  dotted: optional(z.boolean()),
  tie: optional(z.boolean()),
  pitch: optional(pitched),
  sign: optional(printedSign),
  above: optional(z.array(pitched)),
});
const meterScore = z.object({
  time: optional(timeSignature),
  sign: optional(meterSign),
  clef: optional(clef),
  notes: z.array(meterNote),
  bars: z.array(int),
  end: z.enum(['final', 'none']),
  beams: optional(z.array(z.array(int))),
  pair: optional(int),
  gap: optional(int),
  markedBar: optional(z.union([int, z.literal('end')])),
  slots: optional(z.array(int)),
  fullRest: optional(z.boolean()),
  marked: optional(int),
  // T9
  key: optional(z.array(keySignSymbol)),
  labels: optional(z.array(z.lazy(() => noteName).nullable())),
});
const pulseDiagram = z.object({
  marks: z.array(z.enum(['strong', 'medium', 'weak', 'plain'])),
  group: optional(int),
  bars: optional(z.boolean()),
  numbers: optional(z.boolean()),
  slots: optional(z.array(int)),
});
const meterVisual = z.discriminatedUnion('type', [
  z.object({ type: z.literal('score'), score: meterScore }),
  z.object({ type: z.literal('pulses'), diagram: pulseDiagram }),
  z.object({ type: z.literal('meter'), time: timeSignature, sign: optional(meterSign) }),
]);
const meterOption = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('word'), value: z.enum(METER_WORDS) }),
  z.object({ kind: z.literal('count'), value: int }),
  z.object({ kind: z.literal('units'), value: int }),
  z.object({ kind: z.literal('meter'), time: timeSignature }),
  z.object({ kind: z.literal('symbol'), symbol: rhythmSymbol }),
  z.object({ kind: z.literal('score'), score: meterScore }),
  z.object({ kind: z.literal('pulses'), diagram: pulseDiagram }),
  z.object({ kind: z.literal('slot'), value: int }),
]);
const stem = z.object({ direction: upDown, side: z.enum(['left', 'right']) });

const listenOption = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('text'), value: z.enum(TEXT_ANSWERS) }),
  z.object({ kind: z.literal('arrow'), value: z.enum(ARROW_WAYS) }),
  z.object({ kind: z.literal('instrument'), value: z.enum(INSTRUMENTS) }),
  z.object({ kind: z.literal('contour'), value: z.array(z.number()) }),
  z.object({ kind: z.literal('bars'), value: z.array(z.number()) }),
  z.object({ kind: z.literal('names'), value: z.array(letter) }),
  z.object({ kind: z.literal('staff'), value: z.array(pitched), clefSign: optional(clef) }),
  z.object({ kind: z.literal('key'), value: int }),
  z.object({ kind: z.literal('beats'), value: int }),
  z.object({ kind: z.literal('figure'), value: figure }),
  z.object({ kind: z.literal('rhythm'), value: z.array(rhythmGroup) }),
  // T6
  z.object({ kind: z.literal('number'), value: int }),
  z.object({ kind: z.literal('pulses'), value: pulseDiagram }),
  z.object({ kind: z.literal('meter'), value: timeSignature }),
  z.object({ kind: z.literal('score'), value: meterScore }),
  // T7
  z.object({ kind: z.literal('leap'), value: z.enum(['short', 'long']), direction: upDown }),
  // T8
  z.object({ kind: z.literal('steps'), value: z.array(int) }),
  z.object({ kind: z.literal('keys'), value: keyboardView }),
  // T9
  z.object({ kind: z.literal('keyStaff'), value: keyStaff }),
  z.object({ kind: z.literal('keySignature'), value: keyStaff }),
  // T10
  z.object({ kind: z.literal('semitones'), value: int }),
  z.object({ kind: z.literal('timeline'), value: z.enum(['sequence', 'together']) }),
  // T11
  z.object({ kind: z.literal('run'), value: z.array(pitched) }),
  // T12
  z.object({ kind: z.literal('attacks'), value: z.array(int), together: z.boolean() }),
  z.object({ kind: z.literal('thirds'), value: z.array(int) }),
  z.object({ kind: z.literal('symbol'), value: chordSymbol }),
]);

// T7
// a pair is an array of exactly two (Swagger has no tuples)
const pitchPair = z.array(pitched).length(2);
const noteName = z.object({ letter, sign: printedSign });
const writtenNote = z.object({
  letter,
  octave: int,
  sign: printedSign,
  tiedFromPrevious: optional(z.boolean()),
});
const pitchVisual = z.discriminatedUnion('type', [
  z.object({ type: z.literal('keys'), keyboard: keyboardView, names: optional(pitchPair) }),
  z.object({ type: z.literal('names'), pair: pitchPair }),
  z.object({ type: z.literal('staff'), clef, notes: z.array(writtenNote) }),
  z.object({ type: z.literal('measure'), score: meterScore }),
  z.object({ type: z.literal('path'), start: pitched, steps: z.array(int), names: z.array(pitched.nullable()) }),
  // T8
  z.object({ type: z.literal('run'), notes: z.array(pitched.nullable()) }),
  z.object({ type: z.literal('steps'), steps: z.array(int.nullable()) }),
  z.object({ type: z.literal('staffRun'), clef, notes: z.array(writtenNote.nullable()), marked: optional(int) }),
  // T9
  keyStaff.extend({ type: z.literal('keyStaff') }),
  z.object({ type: z.literal('keyPair'), clef, note: writtenNote, keys: z.array(z.array(keySignSymbol)) }),
  // T11
  z.object({
    type: z.literal('scales'),
    scales: z.array(z.object({ tonic: noteName, mode: scaleMode, notes: optional(z.array(pitched)) })),
  }),
]);
const pitchClaim = z.discriminatedUnion('type', [
  z.object({ type: z.literal('name'), name: noteName }),
  z.object({ type: z.literal('word'), value: z.enum(PITCH_WORDS) }),
  // T11
  z.object({ type: z.literal('scale'), tonic: noteName, mode: scaleMode, direction: optional(upDown) }),
  z.object({ type: z.literal('degrees'), from: int, to: int }),
  z.object({ type: z.literal('none') }),
]);
const pitchOption = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('word'), value: z.enum(PITCH_WORDS) }),
  z.object({ kind: z.literal('name'), name: noteName, register: optional(z.enum(['above', 'below'])) }),
  z.object({ kind: z.literal('keys'), keyboard: keyboardView, names: optional(pitchPair), from: optional(int) }),
  z.object({ kind: z.literal('pair'), pair: pitchPair }),
  z.object({ kind: z.literal('card'), visual: pitchVisual, claim: pitchClaim }),
  // T8
  z.object({ kind: z.literal('run'), notes: z.array(pitched) }),
  z.object({ kind: z.literal('steps'), steps: z.array(int) }),
  z.object({ kind: z.literal('degree'), value: int }),
  z.object({ kind: z.literal('semitones'), at: z.array(int) }),
  z.object({ kind: z.literal('scale'), tonic: noteName, mode: optional(scaleMode) }),
  // T11
  z.object({ kind: z.literal('degreeChange'), degree: int, semitones: int }),
  z.object({ kind: z.literal('noteStep'), name: noteName, semitones: int }),
  // T9
  z.object({ kind: z.literal('key'), clef, signs: z.array(keySignSymbol) }),
  z.object({ kind: z.literal('marks'), values: z.array(int) }),
]);

// T9
const keyCard = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('key'), clef, signs: z.array(keySignSymbol) }),
  z.object({ kind: z.literal('count'), value: int }),
  z.object({ kind: z.literal('scale'), tonic: noteName, mode: optional(scaleMode) }),
  z.object({ kind: z.literal('mark'), value: int }),
  z.object({ kind: z.literal('function'), value: z.enum(KEY_FUNCTIONS) }),
  // T10
  z.object({ kind: z.literal('interval'), interval: intervalClass }),
  z.object({ kind: z.literal('semitones'), value: int }),
  // T12
  z.object({ kind: z.literal('name'), name: noteName }),
  z.object({ kind: z.literal('letter'), name: noteName }),
  z.object({ kind: z.literal('symbol'), symbol: chordSymbol }),
]);

// T10
const intervalVisual = z.discriminatedUnion('type', [
  z.object({ type: z.literal('names'), pair: pitchPair }),
  z.object({ type: z.literal('staff'), clef, pair: pitchPair, together: optional(z.boolean()) }),
  z.object({ type: z.literal('pairs'), pairs: z.array(pitchPair).length(2) }),
  z.object({ type: z.literal('keys'), keyboard: keyboardView, from: int, to: int }),
  z.object({
    type: z.literal('scale'),
    tonic: noteName,
    mode: optional(scaleMode),
    notes: z.array(pitched),
    from: int,
    to: int,
  }),
  z.object({ type: z.literal('measure'), score: meterScore }),
  z.object({ type: z.literal('class'), interval: intervalClass }),
  z.object({ type: z.literal('number'), value: int }),
  z.object({ type: z.literal('semitones'), value: int }),
  z.object({ type: z.literal('order'), from: pitched, interval: intervalClass, direction: upDown }),
  z.object({ type: z.literal('change'), pair: pitchPair, semitones: int }),
  z.object({ type: z.literal('respell'), pair: pitchPair, interval: intervalClass }),
]);
const intervalClaim = z.discriminatedUnion('type', [
  z.object({ type: z.literal('number'), value: int }),
  z.object({ type: z.literal('class'), interval: intervalClass }),
  z.object({ type: z.literal('asked'), interval: intervalClass }),
  z.object({ type: z.literal('inversion'), from: intervalClass, to: intervalClass }),
  z.object({ type: z.literal('heard'), semitones: int, interval: intervalClass, proves: z.boolean() }),
]);
const intervalOption = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('word'), value: z.enum(INTERVAL_WORDS) }),
  z.object({ kind: z.literal('number'), value: int }),
  z.object({ kind: z.literal('semitones'), value: int }),
  z.object({ kind: z.literal('tones'), value: int }),
  z.object({ kind: z.literal('size'), number: int, semitones: int }),
  z.object({ kind: z.literal('class'), interval: intervalClass, semitones: optional(int) }),
  z.object({ kind: z.literal('notPerfect'), number: int }),
  z.object({ kind: z.literal('way'), semitones: int, direction: upDown }),
  z.object({ kind: z.literal('name'), name: noteName }),
  z.object({ kind: z.literal('pair'), pair: pitchPair, clef: optional(clef) }),
  z.object({ kind: z.literal('card'), visual: optional(intervalVisual), claim: intervalClaim }),
]);

// T12
const chordVisual = z.discriminatedUnion('type', [
  z.object({ type: z.literal('names'), notes: z.array(pitched), marked: optional(int) }),
  z.object({ type: z.literal('staff'), clef, notes: z.array(pitched), marked: optional(int) }),
  z.object({ type: z.literal('attacks'), heights: z.array(int), together: z.boolean() }),
  z.object({ type: z.literal('symbol'), symbol: chordSymbol }),
  z.object({ type: z.literal('letter'), name: noteName }),
  z.object({ type: z.literal('note'), name: noteName }),
  z.object({ type: z.literal('change'), from: chordSymbol, to: chordSymbol }),
  z.object({
    type: z.literal('scale'),
    tonic: noteName,
    mode: scaleMode,
    notes: z.array(pitched),
    marked: z.array(int),
  }),
  z.object({
    type: z.literal('excerpt'),
    tonic: noteName,
    mode: scaleMode,
    symbols: z.array(chordSymbol),
    marked: int,
  }),
]);
const chordClaim = z.discriminatedUnion('type', [
  z.object({ type: z.literal('symbol'), symbol: chordSymbol }),
  z.object({ type: z.literal('rootIs'), name: noteName }),
  z.object({ type: z.literal('triad'), triad: namedTriad }),
  z.object({ type: z.literal('sameAs'), symbol: chordSymbol }),
]);
const chordOption = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('word'), value: z.enum(CHORD_WORDS) }),
  z.object({ kind: z.literal('name'), name: noteName }),
  z.object({ kind: z.literal('letter'), name: noteName }),
  z.object({ kind: z.literal('symbol'), symbol: chordSymbol }),
  z.object({ kind: z.literal('names'), notes: z.array(pitched) }),
  z.object({ kind: z.literal('staff'), clef, notes: z.array(pitched) }),
  z.object({ kind: z.literal('intervals'), third: intervalClass, fifth: intervalClass }),
  z.object({ kind: z.literal('thirds'), semitones: z.array(int) }),
  z.object({ kind: z.literal('score'), score: meterScore }),
  z.object({
    kind: z.literal('fact'),
    fact: z.enum(CHORD_FACTS),
    name: optional(noteName),
    quality: optional(triadQuality),
  }),
  z.object({ kind: z.literal('card'), visual: chordVisual, claim: chordClaim }),
]);

// T8
const scaleItem = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('name'), note: pitched }),
  z.object({ kind: z.literal('step'), value: int }),
]);

const rhythmOption = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('name'), figure, rest: z.boolean() }),
  z.object({ kind: z.literal('symbol'), figure, rest: z.boolean() }),
  z.object({ kind: z.literal('units'), value: int }),
  z.object({ kind: z.literal('count'), value: int }),
  z.object({ kind: z.literal('word'), value: z.enum(RHYTHM_WORDS) }),
]);

const rhythmPrompt = z.discriminatedUnion('type', [
  z.object({ type: z.literal('name'), shown: rhythmGroup, stem: upDown }),
  z.object({ type: z.literal('symbol'), figure, rest: z.boolean() }),
  z.object({ type: z.literal('trait'), trait: z.enum(FIGURE_TRAITS) }),
  z.object({ type: z.literal('stemDirection'), note: pitched, clefSign: clef, figure }),
  z.object({ type: z.literal('stemSide'), note: pitched, clefSign: clef, figure, direction: upDown }),
  z.object({ type: z.literal('value'), shown: rhythmGroup, stem: upDown }),
  z.object({ type: z.literal('valueSymbol'), units: int, rest: z.boolean() }),
  z.object({ type: z.literal('compare'), which: z.enum(['longer', 'shorter']), rest: z.boolean() }),
  z.object({ type: z.literal('ratio'), big: figure, small: figure }),
  z.object({ type: z.literal('doubleHalf'), relation: z.enum(['double', 'half']), figure }),
  z.object({ type: z.literal('compareGroups'), first: rhythmGroup, second: rhythmGroup }),
  z.object({ type: z.literal('sum'), line: z.array(rhythmGroup) }),
  z.object({ type: z.literal('gap'), line: z.array(rhythmGroup), gapAt: int, units: int, rest: z.boolean() }),
]);

const rhythmSpotCard = z.discriminatedUnion('type', [
  z.object({ type: z.literal('named'), figure, rest: z.boolean(), name: figure }),
  z.object({ type: z.literal('valued'), figure, units: int }),
  z.object({ type: z.literal('stem'), note: pitched, figure, stem }),
]);

const pairCard = z.object({ note: pitched, clefSign: optional(clef) });
const flag = optional(z.boolean());

/** What every Monte a sequência has. */
const sequenceBase = {
  kind: z.literal('sequence'),
  index: int,
  notes: z.array(pitched),
  cards: z.array(letter),
  answer: z.array(letter),
  partialFromOne: flag,
};
/**
 * Monte a sequência in its three shapes, the most specific first. The one on a staff is strict: a
 * record with a given name but no way or no melody is invalid, never read as a staff sequence
 * (that would count the given name).
 */
const sequence = z.union([
  z.object({ ...sequenceBase, given: letter, heard: sound, reusableCards: flag, soundRequired: flag }),
  z.object({ ...sequenceBase, given: letter, direction: upDown }),
  z.strictObject({ ...sequenceBase, clefSign: optional(clef), reusableCards: flag }),
]);

/** Every kind of trail question as it is stored (with its answer). */
const byKind = z.discriminatedUnion('kind', [
  // found by its kind, then read in its shape
  z.looseObject({ kind: z.literal('sequence') }).pipe(sequence),
  z.object({
    kind: z.literal('find'),
    index: int,
    keyboard: keyboardView,
    prompt: findPrompt,
    taps: int,
    targets: z.array(int),
    octaveIsPartial: flag,
    confirm: flag,
    naturalOnly: flag,
    groupArea: flag,
    multiSelect: flag,
    mustHear: flag,
    soundRequired: flag,
  }),
  z.object({
    kind: z.literal('keySequence'),
    index: int,
    clefSign: optional(clef),
    notes: z.array(pitched),
    keyboard: keyboardView,
    targets: z.array(int),
    silentTaps: flag,
  }),
  z.object({
    kind: z.literal('name'),
    index: int,
    stimulus: nameStimulus,
    options: z.array(letter),
    correctIndex: int,
  }),
  z.object({
    kind: z.literal('keyChoice'),
    index: int,
    ask: z.enum(KEY_ASKS),
    keyboard: keyboardView,
    letter: optional(letter),
    options: z.array(z.enum(KEY_ANSWERS)),
    correctIndex: int,
  }),
  z.object({
    kind: z.literal('staff'),
    index: int,
    note: pitched,
    clefSign: optional(clef),
    neighbour: optional(z.enum(['above', 'below'])),
    options: z.array(letter),
    correctIndex: int,
  }),
  z.object({
    kind: z.literal('staffText'),
    index: int,
    ask: z.enum(STAFF_TEXT_ASKS),
    clef: z.boolean(),
    clefSign: optional(clef),
    notes: z.array(pitched),
    place: optional(staffAnswer),
    letter: optional(letter),
    silent: flag,
    keyboard: optional(keyboardView),
    register: optional(z.enum(['lower', 'higher'])),
    options: z.array(staffAnswer),
    correctIndex: int,
  }),
  z.object({
    kind: z.literal('listen'),
    index: int,
    prompt: z.enum(LISTEN_PROMPTS),
    sounds: z.array(sound),
    options: z.array(listenOption),
    correctIndex: int,
    instrument: optional(z.enum(INSTRUMENTS)),
    reference: flag,
    scale: optional(noteName),
    transfer: flag,
    startLetter: optional(letter),
    melodyKeys: optional(z.array(int)),
    written: optional(z.array(pitched)),
    clefSign: optional(clef),
    shown: optional(int),
    mustHear: flag,
    replayAfterAnswer: flag,
    gapNames: optional(z.array(letter.nullable())),
    keyboard: optional(keyboardView),
    soundRequired: flag,
    evenTiming: flag,
    confirm: flag,
    choose: optional(int),
    reviewOf: optional(z.string()),
    correctSet: optional(z.array(int)),
    beats: optional(int),
    rhythm: optional(z.array(rhythmGroup)),
    score: optional(meterScore),
    meter: optional(timeSignature),
    keyStaff: optional(keyStaff),
    semitones: optional(int),
    between: optional(int),
    chord: optional(heardChord),
  }),
  z.object({
    kind: z.literal('spot'),
    index: int,
    clefSign: optional(clef),
    options: z.array(z.object({ note: pitched, letter })),
    correctIndex: int,
  }),
  z.object({
    kind: z.literal('sameNote'),
    index: int,
    clefSign: optional(clef),
    note: pitched,
    options: z.array(pitched),
    correctIndex: int,
  }),
  z.object({
    kind: z.literal('place'),
    index: int,
    clefSign: optional(clef),
    prompt: placePrompt,
    start: int,
    minStep: int,
    maxStep: int,
    targets: z.array(int),
    signs: flag,
    context: optional(z.object({ step: int, sign: printedSign, bar: flag })),
    targetSign: optional(printedSign),
    targetSigns: optional(z.array(printedSign)),
    key: optional(z.array(keySignSymbol)),
    exact: flag,
  }),
  z.object({
    kind: z.literal('pairs'),
    index: int,
    cards: z.array(pairCard),
    names: z.array(letter),
    partners: optional(z.array(pairCard)),
    matches: z.array(int),
  }),
  z.object({
    kind: z.literal('statement'),
    index: int,
    options: z.array(z.string()),
    correctIndex: int,
  }),
  z.object({
    reviewOf: optional(z.string()),
    kind: z.literal('soundSequence'),
    index: int,
    ask: z.enum(SOUND_SEQUENCE_ASKS),
    sounds: z.array(sound),
    arrows: optional(z.array(z.enum(MOVES))),
    places: int,
    answer: z.array(int),
    mustHear: flag,
    soundRequired: flag,
    evenTiming: flag,
  }),
  // T5
  z.object({
    kind: z.literal('rhythm'),
    index: int,
    prompt: rhythmPrompt,
    options: z.array(rhythmOption),
    correctIndex: int,
  }),
  z.object({
    kind: z.literal('rhythmSpot'),
    index: int,
    clefSign: optional(clef),
    options: z.array(rhythmSpotCard),
    correctIndex: int,
  }),
  z.object({
    kind: z.literal('rhythmPairs'),
    index: int,
    cards: z.array(rhythmGroup),
    partners: z.array(rhythmGroup),
    matches: z.array(int),
  }),
  z.object({
    kind: z.literal('fill'),
    index: int,
    units: int,
    pieces: int,
    rests: int,
    bank: z.array(rhythmSymbol),
    time: optional(timeSignature),
    prefix: optional(z.array(rhythmSymbol)),
    dotted: optional(int),
  }),
  z.object({
    kind: z.literal('rhythmSequence'),
    index: int,
    heard: sound,
    places: int,
    cards: z.array(z.enum(RHYTHM_CARDS)),
    answer: z.array(int),
    mustHear: flag,
    soundRequired: flag,
    time: optional(timeSignature),
    partialMinimum: optional(int),
  }),
  // T6
  z.object({
    kind: z.literal('meter'),
    index: int,
    ask: z.enum(METER_ASKS),
    visual: optional(meterVisual),
    options: z.array(meterOption),
    correctIndex: int,
    between: optional(int),
    beats: optional(int),
    figure: optional(figure),
    confirm: flag,
    spot: flag,
  }),
  // T7
  z.object({
    kind: z.literal('pitch'),
    index: int,
    ask: z.enum(PITCH_ASKS),
    visual: optional(pitchVisual),
    options: z.array(pitchOption),
    correctIndex: int,
    note: optional(pitched),
    sign: optional(printedSign),
    spot: flag,
    scale: optional(noteName),
    mode: optional(scaleMode),
    degree: optional(int),
    toDegree: optional(int),
    direction: optional(upDown),
    correctSet: optional(z.array(int)),
  }),
  z.object({
    kind: z.literal('notePairs'),
    index: int,
    left: z.array(pitched),
    right: z.array(pitched),
    degrees: optional(z.array(int)),
    run: optional(z.array(pitched)),
    matches: z.array(int),
  }),
  z.object({
    kind: z.literal('pathSequence'),
    index: int,
    start: pitched,
    steps: z.array(int),
    cards: z.array(pitched),
    answer: z.array(int),
  }),
  // T8
  z.object({
    kind: z.literal('scaleSequence'),
    index: int,
    ask: z.enum(SCALE_SEQUENCE_ASKS),
    scale: optional(noteName),
    mode: optional(scaleMode),
    direction: upDown,
    turnsAt: optional(int),
    motif: optional(z.object({ from: int, places: z.array(z.array(int)), order: z.enum(MOTIF_ORDERS) })),
    slots: z.array(scaleItem.nullable()),
    bank: z.array(scaleItem),
    reusable: z.boolean(),
    spelling: flag,
    staff: optional(z.object({ clef, notes: z.array(writtenNote) })),
    keyStaff: optional(keyStaff),
    score: optional(meterScore),
    pair: optional(pitchPair),
    chord: optional(chordSymbol),
    inversion: optional(inversion),
    filled: optional(z.array(int)),
    partialFromOne: flag,
    answer: z.array(int),
  }),
  // T9
  z.object({
    kind: z.literal('keySignature'),
    index: int,
    ask: z.enum(KEY_SIGNATURE_ASKS),
    clef,
    scale: optional(noteName),
    mode: optional(scaleMode),
    source: optional(z.object({ clef, signs: z.array(keySignSymbol) })),
    given: optional(z.array(keySignSymbol)),
    answer: z.array(keySignSymbol),
  }),
  z.object({
    kind: z.literal('keyPairs'),
    index: int,
    ask: z.enum(KEY_PAIRS_ASKS),
    left: z.array(keyCard),
    right: z.array(keyCard),
    staff: optional(keyStaff),
    context: optional(symbolContext),
    matches: z.array(int),
  }),
  // T10
  z.object({
    kind: z.literal('noteInterval'),
    index: int,
    ask: z.enum(INTERVAL_ASKS),
    visual: optional(intervalVisual),
    options: z.array(intervalOption),
    correctIndex: int,
    number: optional(int),
    interval: optional(intervalClass),
    degree: optional(int),
    toDegree: optional(int),
    spot: flag,
  }),
  // T12
  z.object({
    kind: z.literal('chord'),
    index: int,
    ask: z.enum(CHORD_ASKS),
    visual: optional(chordVisual),
    options: z.array(chordOption),
    correctIndex: int,
    part: optional(triadPart),
    triad: optional(namedTriad),
    inversion: optional(inversion),
    beats: optional(int),
    context: optional(symbolContext),
    spot: flag,
  }),
]);
/** A stored trail question: by its kind, and Monte a sequência by its shape. */
const trailQuestion = byKind;

const evidence = z.object({
  objective: z.string(),
  family: z.string(),
  origin: optional(z.string()),
  competencies: z.array(z.string()),
  modality: optional(z.enum(MODALITIES)),
  preparatory: flag,
});

/** A question of a round as stored with it: the question, its part and level, its evidence. */
export const plannedQuestionSchema = z.object({
  substage: z.string(),
  level: int,
  question: trailQuestion,
  evidence: optional(evidence),
});

/** An answer as stored (the last wrong answer of a Revisão item). */
const trailAnswer = z.union([
  z.object({ optionIndex: int }),
  z.object({ keys: z.array(int) }),
  // T7 (P4): before `{ step }`, which would read it and drop its sign
  z.object({ step: int, sign: printedSign }),
  z.object({ step: int }),
  z.object({ pairs: z.array(int) }),
  z.object({ names: z.array(letter) }),
  z.object({ order: z.array(int) }),
  z.object({ optionIndexes: z.array(int) }),
  // T9
  z.object({ steps: z.array(int) }),
  z.object({ keySigns: z.array(keySignSymbol) }),
  // T12
  z.object({ notes: z.array(z.object({ step: int, sign: printedSign })) }),
]);
export const trailAnswerSchema = trailAnswer;

/** The schema of a stored trail question (exported for the API's own stored shapes). */
export const trailQuestionSchema = trailQuestion;

/** What reading a stored record gives: the value, or why it cannot be used. */
export type Parsed<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly problem: string };

/** The first problem zod found, with its path ("3.question.options.1: Invalid option"). */
export function problemOf(error: z.ZodError): string {
  const first = error.issues[0];
  return first ? `${first.path.join('.') || '(root)'}: ${first.message}` : 'invalid';
}

/**
 * A trail question read back from the database. Fields it does not know are left out (they
 * could be old secrets); a missing or wrong field makes it not usable, with the reason.
 */
export function parseTrailQuestion(value: unknown): Parsed<TrailQuestion> {
  const result = trailQuestion.safeParse(value);
  return result.success ? { ok: true, value: result.data } : { ok: false, problem: problemOf(result.error) };
}

/** The questions of a round read back: all of them, or the first that does not fit. */
export function parsePlannedQuestions(value: unknown): Parsed<PlannedQuestion[]> {
  const result = z.array(plannedQuestionSchema).safeParse(value);
  return result.success ? { ok: true, value: result.data } : { ok: false, problem: problemOf(result.error) };
}

/**
 * What a stored question is today: one the app shows and grades, one of a game or ask that left
 * the app (version 1.0: kept in the history, never offered again), or one that does not fit
 * (reported with its reason, never guessed at).
 */
export type StoredRead =
  | { readonly status: 'current'; readonly question: TrailQuestion }
  | { readonly status: 'retired' }
  | { readonly status: 'invalid'; readonly problem: string };

/** Reads a question kept in the database (a Revisão item, a round). */
export function readStoredQuestion(value: unknown): StoredRead {
  const kind = typeof value === 'object' && value !== null && 'kind' in value ? value.kind : undefined;
  if (typeof kind === 'string' && !isCurrentQuestion(value)) return { status: 'retired' };
  const read = parseTrailQuestion(value);
  return read.ok ? { status: 'current', question: read.value } : { status: 'invalid', problem: read.problem };
}

/** The answer stored with a Revisão item, or why it cannot be used. */
export function parseTrailAnswer(value: unknown): Parsed<TrailAnswer> {
  const result = trailAnswer.safeParse(value);
  return result.success ? { ok: true, value: result.data } : { ok: false, problem: problemOf(result.error) };
}
