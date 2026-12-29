/**
 * T11.4 and T11.7 (sheet `docs/trilha/T11-escalas-menores/FICHA.md`): the minor scales under their
 * key signature, the relative major's, and the signs their forms need on the staff.
 *
 * - T11.4, armaduras das menores: EMN14 the signs of a scale, EMN15 the scale of a key signature,
 *   EMN16 the key signature written, EMN17 the wrong one among four;
 * - T11.7, leia e escreva: EMN31 the name of a written note, EMN32 a degree written, EMN33 the staff
 *   with a mistake, EMN34 a sign that holds, is replaced or ends with its bar, EMN35 the key of a note.
 *
 * The signs printed are never chosen by hand: `engraveBars` writes a pitch under a key signature.
 */
import {
  type Clef,
  minimalSign,
  minorKeySignature,
  type Note,
  type PitchedNote,
  type PrintedSign,
  simpleSpellings,
  midiOf,
  staffPosition,
  diatonicShift,
} from '@clube/theory';
import { evenly, insertedAt, one } from '../drawing';
import type { FindQuestion, PlaceQuestion } from '../keyboard/questions';
import type { KeySignatureQuestion } from '../keysig/questions';
import { engraveBars, scoreOf } from '../keysig/score';
import { keyboardFor, keyStaff, writtenAt } from '../keysig/staff';
import { keyNames, signsOf } from '../keysig/signatures';
import { isWhiteAltered } from '../pitch/names';
import { nameOptions } from '../pitch/name-options';
import { pitchQuestion, spotQuestion } from '../pitch/pitch-question';
import type { PitchOption, PitchWord } from '../pitch/questions';
import { shuffle } from '../random';
import type { MeterScore } from '../rhythm/meter-questions';
import type { Family, FamilyDraw } from '../v2/rounds';
import { MINOR_SCALES, type MinorId, minorName, minorTonic, relativeOf, runOn, upperStretch } from './minor-scales';
import type { ScaleId } from './scales';
import { clefFor, family, leastUsed, tonicFor, type Tonics } from './t11-common';
import { semitoneOff } from './t11-structure';

/** The key signature of a minor scale, by its names. */
const keyOf = (tonic: MinorId): Note[] => minorKeySignature(minorTonic(tonic));

/** Three other tonics of the five, shuffled: every one has a key signature of its own. */
const threeOthers = (input: FamilyDraw, tonic: MinorId) =>
  shuffle(
    input.state.random,
    MINOR_SCALES.filter((t) => t !== tonic),
  ).slice(0, 3);

// ---- T11.4

/** The names of a key signature as notes in a row (the octave never shown). */
const signNames = (tonic: MinorId): PitchedNote[] => keyOf(tonic).map((note) => ({ note, octave: 4 }));

/** EMN14: "Que sinais tem a armadura de Ré menor?": four lists of signs, one of them maybe empty. */
export const EMN14 = (tonics: Tonics) =>
  family(
    'EMN14',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN14', tonics);
      const options = insertedAt(want, tonic, threeOthers(input, tonic));
      return pitchQuestion(
        state,
        'keyOfScale',
        undefined,
        options.map((t) => ({ kind: 'run', notes: signNames(t) })),
        want,
        { scale: minorName(tonic), mode: 'minor' },
      );
    },
    4,
  );

/** EMN15: the minor scale of a key signature, on a clef or by the names of its signs. */
export const EMN15 = (tonics: Tonics) =>
  family(
    'EMN15',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN15', tonics);
      const shown = evenly(state, 'EMN15:shown', ['treble', 'bass', 'names'] as const);
      // no sign is only seen on a staff: an empty list would say nothing
      const clef = shown !== 'names' ? shown : tonic === 'A' ? clefFor(input, 'EMN15') : undefined;
      return pitchQuestion(
        state,
        'scaleOfKey',
        clef ? { type: 'keyStaff', ...keyStaff(clef, relativeOf(tonic)) } : { type: 'run', notes: signNames(tonic) },
        insertedAt(want, tonic, threeOthers(input, tonic)).map((t) => ({
          kind: 'scale',
          tonic: minorName(t),
          mode: 'minor',
        })),
        want,
        { mode: 'minor' },
      );
    },
    4,
  );

/** EMN16: the key signature of a minor scale written on a clef (how many signs is never told). */
export const EMN16 = (tonics: Tonics) =>
  family('EMN16', 'place', (input): KeySignatureQuestion => {
    const tonic = tonicFor(input, 'EMN16', tonics);
    const clef = clefFor(input, 'EMN16');
    return {
      kind: 'keySignature',
      index: input.state.index,
      ask: 'build',
      clef,
      scale: minorName(tonic),
      mode: 'minor',
      answer: signsOf(relativeOf(tonic), clef),
    };
  });

/** The key signatures of a mistake about a scale: a sign missing, one too many, or the wrong one (two signs at most). */
const WRONG_KEYS: Readonly<Record<MinorId, readonly ScaleId[]>> = {
  A: ['G', 'F'],
  E: ['C', 'D', 'F'],
  B: ['G', 'C', 'Bb'],
  D: ['C', 'Bb', 'G'],
  G: ['F', 'C', 'D'],
};

/** EMN17: four cards, a minor scale and its key signature on each; one has another key signature. */
export const EMN17 = (tonics: Tonics) =>
  family(
    'EMN17',
    'spot',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN17', tonics);
      const clef = clefFor(input, 'EMN17');
      const card = (t: MinorId, key: ScaleId): PitchOption => ({
        kind: 'card',
        visual: { type: 'keyStaff', ...keyStaff(clef, key) },
        claim: { type: 'scale', tonic: minorName(t), mode: 'minor' },
      });
      return spotQuestion(
        state,
        'wrongKeyOfScale',
        want,
        card(tonic, one(state, WRONG_KEYS[tonic])),
        threeOthers(input, tonic).map((t) => card(t, relativeOf(t))),
      );
    },
    4,
  );

// ---- T11.7

/** The forms whose 6 or 7 has a sign of its own, and the ones that keep the key signature. */
const WRITTEN_FORMS = ['harmonic', 'melodic', 'natural', 'melodic'] as const;

/** One bar of four quarter notes: the degrees 5 to 8 of a form, one way, the 6 or the 7 outlined. */
function markedBar(input: FamilyDraw, id: string, tonic: MinorId, clef: Clef): MeterScore {
  const { state } = input;
  const form = evenly(state, `${id}:form`, WRITTEN_FORMS);
  const direction = evenly(state, `${id}:way`, ['up', 'down'] as const);
  const degree = evenly(state, `${id}:degree`, [6, 7]);
  const bar = upperStretch(tonic, form, direction, clef);
  const marked = direction === 'up' ? degree - 5 : 8 - degree;
  const key = relativeOf(tonic);
  return scoreOf(clef, key, 4, engraveBars([bar.map((note) => ({ note }))], keyNames(key), clef), { marked });
}

/** The pitch of the note outlined in a bar of `markedBar`. */
function soundOfMarked(score: MeterScore, key: readonly Note[]): PitchedNote {
  // no note comes twice in its bar: its own sign, or the key signature
  const { pitch, sign } = score.notes[score.marked!]!;
  const accidental =
    sign === 'none' || sign === undefined
      ? (key.find((n) => n.letter === pitch!.note.letter)?.accidental ?? 0)
      : sign === 'sharp'
        ? 1
        : sign === 'flat'
          ? -1
          : 0;
  return { ...pitch!, note: { letter: pitch!.note.letter, accidental } };
}

/** EMN31: the name of a note under a key signature: in a bar of the scale, or alone with its sign. */
export const EMN31 = (tonics: Tonics) =>
  family(
    'EMN31',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN31', tonics);
      const clef = clefFor(input, 'EMN31');
      const key = relativeOf(tonic);
      if (evenly(state, 'EMN31:shape', ['bar', 'note'] as const) === 'bar') {
        const score = markedBar(input, 'EMN31', tonic, clef);
        const right = soundOfMarked(score, keyNames(key));
        return pitchQuestion(state, 'soundsHere', { type: 'measure', score }, nameOptions(input, right), want);
      }
      const right = one(state, upperStretch(tonic, 'melodic', 'up', clef).slice(1, 3));
      const note = writtenAt(staffPosition(right, clef).step, clef, minimalSign(right, keyNames(key)));
      return pitchQuestion(
        state,
        'soundsHere',
        { type: 'keyStaff', ...keyStaff(clef, key, [note]) },
        nameOptions(input, right),
        want,
        // one note with its own sign: the words speak of the sign, not only of the key signature
        { scale: minorName(tonic), mode: 'melodic' },
      );
    },
    4,
  );

/** EMN35: the key of the note outlined in a bar of the scale; the exact one, nothing partial. */
export const EMN35 = (tonics: Tonics) =>
  family('EMN35', 'find', (input): FindQuestion => {
    const tonic = tonicFor(input, 'EMN35', tonics);
    const clef = clefFor(input, 'EMN35');
    const score = markedBar(input, 'EMN35', tonic, clef);
    const target = midiOf(soundOfMarked(score, keyNames(relativeOf(tonic))));
    return {
      kind: 'find',
      index: input.state.index,
      // the same place with another sign is on the keyboard too
      keyboard: keyboardFor(input.state, [target - 1, target, target + 1]),
      prompt: { type: 'measure', score },
      taps: 1,
      targets: [target],
      confirm: true,
    };
  });

/** What a degree to write needs: a ♯ or a ♮ that raises it, a sign back after that one, or none after a bar line. */
const WRITING_SHAPES = ['raisedSharp', 'raisedNatural', 'restored', 'afterBar'] as const;
type WritingShape = (typeof WRITING_SHAPES)[number];

/** The tonics whose raised 6 has a ♮: their key signature has it flat. */
const FLAT_KEYS: Tonics = ['D', 'G'];

/**
 * EMN32: a degree of a form written on a staff with a key signature, its place and its sign. A note
 * before it is already written: the tonic below, or the same degree raised (in the same bar, or before
 * a bar line).
 */
export const EMN32 = (tonics: Tonics) =>
  family('EMN32', 'place', (input): PlaceQuestion => {
    const { state } = input;
    const flats = tonics.filter((t) => FLAT_KEYS.includes(t));
    const shapes = WRITING_SHAPES.filter((s) => flats.length > 0 || (s !== 'raisedNatural' && s !== 'restored'));
    // alone in a review, another one each time
    const shape: WritingShape =
      tonics.length === 1 ? shapes[input.round % shapes.length]! : evenly(state, 'EMN32:shape', shapes);
    const inFlats = shape === 'raisedNatural' || shape === 'restored';
    const tonic = tonicFor(input, 'EMN32', inFlats ? flats : tonics);
    const clef = clefFor(input, 'EMN32');
    const raised = shape === 'raisedSharp' || shape === 'raisedNatural';
    const mode = shape === 'raisedSharp' ? one(state, ['harmonic', 'melodic'] as const) : 'melodic';
    const direction = raised ? 'up' : 'down';
    const degree = inFlats ? 6 : shape === 'raisedSharp' ? 7 : one(state, [6, 7]);
    const at = (way: 'up' | 'down') => {
      const run = runOn(tonic, mode, way, clef);
      return way === 'up' ? run[degree - 1]! : run[8 - degree]!;
    };
    const target = at(direction);
    const names = keyNames(relativeOf(tonic));
    const stepOf = (p: PitchedNote) => staffPosition(p, clef).step;
    const low = stepOf(runOn(tonic, 'natural', 'up', clef)[0]!);
    const before = raised
      ? { step: low, sign: 'none' as PrintedSign }
      : {
          step: stepOf(target),
          sign: minimalSign(at('up'), names),
          ...(shape === 'afterBar' ? { bar: true } : {}),
        };
    const held = shape === 'restored' ? at('up').note.accidental : undefined;
    const step = stepOf(target);
    return {
      kind: 'place',
      index: state.index,
      clefSign: clef,
      prompt: { type: 'scaleDegree', scale: minorName(tonic), degree, mode, direction },
      start: one(
        state,
        Array.from({ length: 8 }, (_, i) => low + i).filter((s) => s !== step),
      ),
      minStep: low,
      maxStep: low + 7,
      targets: [step],
      signs: true,
      context: before,
      key: signsOf(relativeOf(tonic), clef),
      targetSign: minimalSign(target, names, held),
    };
  });

/** The first degree of a stretch of four and the scale it is of. */
const STARTS = [1, 2, 3, 4, 5] as const;

/**
 * EMN33: four short staves of one form going one way, each saying its degrees; in one, a note has the
 * sign of another form, another name of its sound, or the place beside its own.
 */
export const EMN33 = (tonics: Tonics) =>
  family(
    'EMN33',
    'spot',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN33', tonics);
      const clef = clefFor(input, 'EMN33');
      const mode = evenly(state, 'EMN33:mode', ['harmonic', 'melodic', 'natural'] as const);
      const direction = evenly(state, 'EMN33:way', ['up', 'down'] as const);
      const key = relativeOf(tonic);
      const run = runOn(tonic, mode, direction, clef);
      const mistake = evenly(state, 'EMN33:mistake', ['sign', 'name', 'place'] as const);
      const starts = shuffle(state.random, STARTS);
      const degreeAt = (i: number) => (direction === 'up' ? i + 1 : 8 - i);
      const fits = (p: PitchedNote) => staffPosition(p, clef).step >= -2 && staffPosition(p, clef).step <= 10;
      // the 6 or the 7, where the forms differ: never the first or the last note of the stretch alone
      const at = one(
        state,
        [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => degreeAt(i) === 6 || degreeAt(i) === 7),
      );
      const own = run[at]!;
      const beside = diatonicShift(own, direction === 'up' ? -1 : 1);
      const respelled = simpleSpellings(midiOf(own)).find(
        (p) => p.note.letter !== own.note.letter && !isWhiteAltered(p),
      );
      const offs = semitoneOff(own);
      const wrongNote =
        mistake === 'place'
          ? {
              ...beside,
              note: {
                ...beside.note,
                accidental: keyNames(key).find((n) => n.letter === beside.note.letter)?.accidental ?? 0,
              },
            }
          : mistake === 'name' && respelled && fits(respelled)
            ? respelled
            : (offs.find((p) =>
                runOn(tonic, 'melodic', 'up', clef)
                  .concat(runOn(tonic, 'natural', 'up', clef))
                  .some((n) => midiOf(n) === midiOf(p) && n.note.letter === p.note.letter),
              ) ?? offs[0]!);
      const wrongStart = starts.find((s) => at >= s - 1 && at < s + 3)!;
      const card = (start: number, notes: readonly PitchedNote[]): PitchOption => ({
        kind: 'card',
        visual: {
          type: 'keyStaff',
          ...keyStaff(
            clef,
            key,
            notes.map((n) => writtenAt(staffPosition(n, clef).step, clef, minimalSign(n, keyNames(key)))),
          ),
        },
        claim: { type: 'degrees', from: degreeAt(start - 1), to: degreeAt(start + 2) },
      });
      const stretch = (start: number) => run.slice(start - 1, start + 3);
      return spotQuestion(
        state,
        'wrongWriting',
        want,
        card(
          wrongStart,
          stretch(wrongStart).map((n) => (n === own ? wrongNote : n)),
        ),
        starts
          .filter((s) => s !== wrongStart)
          .slice(0, 3)
          .map((s) => card(s, stretch(s))),
        { scale: minorName(tonic), mode, direction },
      );
    },
    4,
  );

/** The five written cases of the sheet (`contextCases`): degrees of a scale, bar by bar, the last one asked. */
const CONTEXT_CASES = ['S1', 'S2', 'S3', 'S4', 'S5'] as const;
export type ContextCase = (typeof CONTEXT_CASES)[number];

/** A degree of the upper half going up raised (`up`), or as the natural has it (`down`). */
type Step = readonly [degree: number, form: 'up' | 'down'];
const CASES: Readonly<Record<ContextCase, { readonly tonic: MinorId; readonly bars: readonly (readonly Step[])[] }>> = {
  // the ♭ written after a ♮ in the same bar
  S1: {
    tonic: 'D',
    bars: [
      [
        [5, 'up'],
        [6, 'up'],
        [7, 'up'],
        [6, 'down'],
      ],
    ],
  },
  // the ♭ back by the key signature after the bar line
  S2: {
    tonic: 'G',
    bars: [
      [
        [5, 'up'],
        [6, 'up'],
        [7, 'up'],
        [6, 'down'],
      ],
      [[6, 'down']],
    ],
  },
  // a ♯ that holds in its bar
  S3: {
    tonic: 'A',
    bars: [
      [
        [5, 'up'],
        [6, 'up'],
        [7, 'up'],
        [6, 'up'],
      ],
    ],
  },
  // the ♮ to write after a ♯ in the same bar
  S4: {
    tonic: 'B',
    bars: [
      [
        [5, 'up'],
        [6, 'up'],
        [7, 'up'],
        [6, 'down'],
      ],
    ],
  },
  // a ♯ that ends with its bar
  S5: {
    tonic: 'E',
    bars: [
      [
        [5, 'up'],
        [6, 'up'],
        [7, 'up'],
        [8, 'up'],
      ],
      [[7, 'down']],
    ],
  },
};

const SIGN_WORDS: readonly PitchWord[] = ['noSign', 'sharp', 'flat', 'natural'];

/** The tonic of a case, and the case of a tonic. */
const caseOf = (tonic: MinorId): ContextCase => CONTEXT_CASES.find((c) => CASES[c].tonic === tonic)!;

/**
 * EMN34: the last note of a stretch with the 6 and the 7 raised before it: the name it sounds, or (S4)
 * the sign it needs. The case is the level's (`extra`), or the one of the tonic.
 */
export const EMN34 = (tonics: Tonics): Family => ({
  id: 'EMN34',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const chosen = (input.extra as { context?: ContextCase } | undefined)?.context;
    const which = chosen ?? caseOf(tonicFor(input, 'EMN34', tonics));
    const { tonic, bars } = CASES[which];
    if (chosen) leastUsed(state, 'EMN34', 'tonic', [tonic]);
    const clef = clefFor(input, 'EMN34');
    const key = relativeOf(tonic);
    const names = keyNames(key);
    const degree = ([d, form]: Step) => upperStretch(tonic, form === 'up' ? 'melodic' : 'natural', 'up', clef)[d - 5]!;
    const pitches = bars.map((bar) => bar.map(degree));
    const engraved = engraveBars(
      pitches.map((bar) => bar.map((note) => ({ note, ...(bar.length === 1 ? { figure: 'whole' as const } : {}) }))),
      names,
      clef,
    );
    const marked = pitches.flat().length - 1;
    const right = pitches.flat()[marked]!;
    if (which !== 'S4') {
      const score = scoreOf(clef, key, 4, engraved, { marked });
      return pitchQuestion(state, 'soundsHere', { type: 'measure', score }, nameOptions(input, right), want);
    }
    const needed = engraved.flat()[marked]!.sign!;
    const open = engraved.map((bar) => bar.map((e, i) => (i === bar.length - 1 ? { ...e, sign: 'none' as const } : e)));
    const score = scoreOf(clef, key, 4, open, { marked });
    return pitchQuestion(
      state,
      'signToWrite',
      { type: 'measure', score },
      SIGN_WORDS.map((value) => ({ kind: 'word', value })),
      SIGN_WORDS.indexOf(needed as PitchWord),
      { note: right },
    );
  },
});
