/**
 * T11.1 to T11.3 (sheet `docs/trilha/T11-escalas-menores/FICHA.md`):
 *
 * - T11.1, a terça que muda: EMN02 the minor third by name, EMN03 on the keyboard, EMN04 what changes
 *   from the major to the natural minor of the same tonic (two of four ask the quality of the interval
 *   from the tonic);
 * - T11.2, a menor natural: EMN05 tone or semitone between two degrees, EMN06 the steps built, EMN07
 *   the names built, EMN08 the keys, EMN09 the stretch that breaks the scale, EMN48 the way down;
 * - T11.3, relativas e homônimas: EMN10 and EMN11 the relative of a scale, EMN12 three pairs, EMN13
 *   how two scales are related.
 *
 * EMN01 (by ear) is in `t11-listen.ts`.
 */
import { intervalOf, midiOf, minorSteps, type PitchedNote, type ScaleMode, simpleSpellings } from '@clube/theory';
import { evenly, insertedAt, nextTurn, one, placed } from '../drawing';
import type { IntervalOption, IntervalQuestion } from '../interval/questions';
import type { FindQuestion } from '../keyboard/questions';
import { keysOfView, windowAround } from '../keyboard/windows';
import { keyboardFor } from '../keysig/staff';
import type { KeyPairsQuestion } from '../keysig/questions';
import { isWhiteAltered, nameOf } from '../pitch/names';
import { pair, pitchQuestion, spotQuestion } from '../pitch/pitch-question';
import type { NamedScale, PitchOption, PitchWord } from '../pitch/questions';
import { shuffle } from '../random';
import type { FamilyDraw } from '../v2/rounds';
import { lowMinorTonic, MINOR_SCALES, type MinorId, minorName, relativeOf, runOn } from './minor-scales';
import type { ScaleItem } from './questions';
import { bankItem, scaleSequence, SPELLING_BANK } from './scale-sequence';
import { MAJOR_SCALES, scaleName, scaleRun } from './scales';
import { family, tonicFor, type Tonics, wayFor } from './t11-common';

const nameOption = (p: PitchedNote): PitchOption => ({ kind: 'name', name: nameOf(p) });

// ---- T11.1

/** EMN02: "Qual é o grau 3 de Ré menor?": the minor third, the major one, the second and the fourth. */
export const EMN02 = (tonics: Tonics) =>
  family(
    'EMN02',
    'lightning',
    (input) => {
      const tonic = tonicFor(input, 'EMN02', tonics);
      const minor = runOn(tonic, 'natural');
      const wrong = [runOn(tonic, 'major')[2]!, minor[1]!, minor[3]!];
      const options = placed(input.state, input.want, minor[2]!, wrong).map(nameOption);
      return pitchQuestion(input.state, 'noteOfDegree', undefined, options, input.want, {
        scale: minorName(tonic),
        mode: 'minor',
        degree: 3,
      });
    },
    4,
  );

/** EMN03: from the lit tonic, the key a minor third above; its exact key, nothing partial. */
export const EMN03 = (tonics: Tonics) =>
  family('EMN03', 'find', (input): FindQuestion => {
    const tonic = tonicFor(input, 'EMN03', tonics);
    const from = lowMinorTonic(tonic, evenly(input.state, 'EMN03:register', ['treble', 'bass'] as const));
    const target = midiOf(from) + 3;
    return {
      kind: 'find',
      index: input.state.index,
      keyboard: { ...keyboardFor(input.state, [midiOf(from), target]), lit: [midiOf(from)] },
      prompt: { type: 'interval', from, interval: { number: 3, quality: 'minor' }, direction: 'up' },
      taps: 1,
      targets: [target],
      confirm: true,
    };
  });

/** The degrees a natural minor has a semitone lower than the major of the same tonic. */
const CHANGED = [3, 6, 7] as const;
type Variant = 'quality' | 'change' | 'note';

/** EMN04, "qual intervalo da tônica ao grau 3, 6 ou 7": the qualities of the sheet for each degree. */
function quality(input: FamilyDraw, tonic: MinorId, degree: 3 | 6 | 7): IntervalQuestion {
  const notes = runOn(tonic, 'natural');
  const numbers = degree === 7 ? [6, 7] : [3, 6];
  const classes = numbers.flatMap((number) =>
    (['major', 'minor'] as const).map((q): IntervalOption => ({ kind: 'class', interval: { number, quality: q } })),
  );
  const right = intervalOf(notes[0]!, notes[degree - 1]!)!;
  const isRight = (o: IntervalOption) =>
    o.kind === 'class' && o.interval.number === right.number && o.interval.quality === right.quality;
  return {
    kind: 'noteInterval',
    index: input.state.index,
    ask: 'fromTonic',
    visual: { type: 'scale', tonic: minorName(tonic), mode: 'natural', notes, from: 0, to: degree - 1 },
    options: placed(
      input.state,
      input.want,
      classes.find(isRight)!,
      classes.filter((o) => !isRight(o)),
    ),
    correctIndex: input.want,
    degree,
  };
}

/**
 * EMN04: the major and the natural minor of one tonic, both whole. Of the four of a round, two ask the
 * quality of the interval from the tonic, one which degree changes and how much, one the note of a
 * degree in the minor. In a review, one of the variants by how many times the round was played.
 */
export const EMN04 = (tonics: Tonics, review = false) =>
  family(
    'EMN04',
    'lightning',
    (input) => {
      const { state, want } = input;
      const variant: Variant = review
        ? input.round % 2 === 0
          ? 'quality'
          : 'change'
        : evenly(state, 'EMN04:variant', ['quality', 'quality', 'change', 'note'] as const);
      const tonic = tonicFor(input, 'EMN04', tonics);
      const degree = evenly(state, `EMN04:degree:${variant}`, CHANGED);
      if (variant === 'quality') return quality(input, tonic, degree);
      const scales = (['major', 'natural'] as const).map((mode): NamedScale => ({
        tonic: minorName(tonic),
        mode,
        notes: runOn(tonic, mode),
      }));
      const more = { scale: minorName(tonic), mode: 'natural' as const };
      if (variant === 'note') {
        const [major, minor] = scales.map((s) => s.notes!);
        const wrong = [major![degree - 1]!, minor![degree - 2]!, minor![degree]!];
        const options = placed(state, want, minor![degree - 1]!, wrong).map(nameOption);
        return pitchQuestion(state, 'noteOfDegree', { type: 'scales', scales }, options, want, { ...more, degree });
      }
      // one true sentence: a degree that changes, a semitone down
      const change = (d: number, semitones: number): PitchOption => ({ kind: 'degreeChange', degree: d, semitones });
      const same = shuffle(state.random, [2, 4, 5]);
      const wrong = [change(same[0]!, -1), change(same[1]!, -1), one(state, [change(degree, -2), change(degree, 1)])];
      const options = placed(state, want, change(degree, -1), wrong);
      return pitchQuestion(state, 'degreeChange', { type: 'scales', scales }, options, want, more);
    },
    4,
  );

// ---- T11.2

const STEP_WORDS: readonly PitchWord[] = ['semitone', 'tone'];
const ST: ScaleItem = { kind: 'step', value: 1 };
const T: ScaleItem = { kind: 'step', value: 2 };

/** EMN05: two degrees in a row of the natural minor, by their names: "Tom ou semitom?". */
export const EMN05 = (tonics: Tonics) =>
  family(
    'EMN05',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN05', tonics);
      const run = runOn(tonic, 'natural');
      const steps = minorSteps('natural');
      const degree = evenly(
        state,
        `EMN05:${want}`,
        [1, 2, 3, 4, 5, 6, 7].filter((d) => steps[d - 1] === want + 1),
      );
      return pitchQuestion(
        state,
        'stepBetween',
        { type: 'names', pair: pair(run[degree - 1]!, run[degree]!) },
        STEP_WORDS.map((value) => ({ kind: 'word', value })),
        want,
        { scale: minorName(tonic), mode: 'natural', degree, toDegree: degree + 1 },
      );
    },
    2,
  );

/** EMN06: the steps of the natural minor going up, three of the seven to fill from a bank of T and ST. */
export const EMN06 = (tonics: Tonics) =>
  family('EMN06', 'sequence', (input) => {
    const { state } = input;
    const tonic = tonicFor(input, 'EMN06', tonics);
    const items = minorSteps('natural').map((s) => (s === 1 ? ST : T));
    // one of the semitones at least, never the places of the last question
    const semitone = evenly(state, 'EMN06:semitone', [1, 4]);
    const others = shuffle(
      state.random,
      [0, 1, 2, 3, 4, 5, 6].filter((i) => i !== semitone),
    ).slice(0, 2);
    const empty = new Set([semitone, ...others]);
    return scaleSequence(
      state,
      {
        ask: 'buildSteps',
        scale: minorName(tonic),
        mode: 'natural',
        direction: 'up',
        slots: items.map((item, i) => (empty.has(i) ? null : item)),
        bank: [ST, T],
        reusable: true,
      },
      items.filter((_, i) => empty.has(i)),
    );
  });

/** The names of a whole scale built from its first note, each with its sign (EMN07, EMN21, EMN27). */
export const spellWhole = (id: string, mode: ScaleMode, scaleOf: (input: FamilyDraw) => [MinorId, 'up' | 'down']) =>
  family(id, 'sequence', (input) => {
    const [tonic, direction] = scaleOf(input);
    const [first, ...rest] = runOn(tonic, mode, direction);
    const rights = rest.map(bankItem);
    return scaleSequence(
      input.state,
      {
        ask: 'spellScale',
        scale: minorName(tonic),
        mode,
        direction,
        slots: [{ kind: 'name', note: first! }, ...rights.map(() => null)],
        bank: SPELLING_BANK,
        reusable: true,
        spelling: true,
      },
      rights,
    );
  });

/** EMN07 of T11.2.N2: Lá, Mi and Si going up. */
export const EMN07 = (tonics: Tonics) =>
  spellWhole('EMN07', 'natural', (input) => [tonicFor(input, 'EMN07', tonics), 'up']);

/** EMN07 of T11.2.N3: Ré going up, Sol going up and one of the five going down, in any order. */
export const EMN07_FLATS = spellWhole('EMN07', 'natural', (input) => {
  const which = evenly(input.state, 'EMN07:which', ['D', 'G', 'down'] as const);
  // the tonic going down goes round the five from round to round
  if (which === 'down') return [MINOR_SCALES[(input.round * 2) % 5]!, 'down'];
  return [which, 'up'];
});

/** A Caminho das notas from a lit key, on a keyboard with margins (`windowAround`). */
function pathOn(input: FamilyDraw, keys: readonly number[], prompt: FindQuestion['prompt']): FindQuestion {
  const view = windowAround(input.state, keys);
  if (keys.some((k) => !keysOfView(view).includes(k))) throw new Error('the path leaves its keyboard');
  return {
    kind: 'find',
    index: input.state.index,
    keyboard: { ...view, lit: [keys[0]!] },
    prompt,
    taps: keys.length - 1,
    targets: keys.slice(1),
  };
}

/**
 * EMN08: three steps of the natural minor told and played from a lit key; with `whole`, one of the
 * three of a round is the whole scale, its steps not told.
 */
export const EMN08 = (tonics: Tonics, whole = false) =>
  family('EMN08', 'find', (input) => {
    const { state } = input;
    const tonic = tonicFor(input, 'EMN08', tonics);
    const keys = runOn(tonic, 'natural').map(midiOf);
    const scale = { scale: minorName(tonic), mode: 'natural' as const };
    if (whole && evenly(state, 'EMN08:shape', ['whole', 'steps', 'steps']) === 'whole') {
      return pathOn(input, keys, { type: 'scalePath', ...scale, direction: 'up' });
    }
    const from = evenly(state, 'EMN08:from', [0, 1, 2, 3, 4]);
    const part = keys.slice(from, from + 4);
    const steps = part.slice(1).map((k, i) => k - part[i]!);
    return pathOn(input, part, { type: 'path', steps, ...scale });
  });

/** The degree each place of a run of eight shows, in the order read. */
export const degreesOf = (direction: 'up' | 'down') =>
  direction === 'up' ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];

/** The same letter a semitone away, spelled with one sign at most and never Mi♯, Fá♭, Si♯ nor Dó♭. */
export const semitoneOff = (n: PitchedNote): PitchedNote[] =>
  ([-1, 0, 1] as const)
    .filter((a) => Math.abs(a - n.note.accidental) === 1)
    .map((accidental) => ({ ...n, note: { ...n.note, accidental } }))
    .filter((p) => !isWhiteAltered(p));

/** Another name of an altered note (Sol♭ for Fá♯): the same sound, not the note of the scale. */
export const otherSpelling = (n: PitchedNote): PitchedNote | undefined =>
  n.note.accidental === 0
    ? undefined
    : simpleSpellings(midiOf(n)).find((p) => p.note.letter !== n.note.letter && !isWhiteAltered(p));

/**
 * EMN09: four stretches of three or four notes of one natural minor, each with its degrees; in one, a
 * note is a semitone off or has another name of its sound.
 */
export const EMN09 = (tonics: Tonics, ways: readonly ('up' | 'down')[]) =>
  family(
    'EMN09',
    'spot',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN09', tonics);
      const direction = wayFor(input, 'EMN09', ways);
      const run = runOn(tonic, 'natural', direction);
      const length = evenly(state, 'EMN09:length', [3, 4]);
      const starts = shuffle(
        state.random,
        Array.from({ length: 9 - length }, (_, i) => i),
      );
      const kind = evenly(state, 'EMN09:kind', ['semitone', 'spelling'] as const);
      const wrongs = starts.flatMap((start) =>
        run.slice(start, start + length).flatMap((n, i) => {
          const wrong = kind === 'spelling' ? otherSpelling(n) : one(state, semitoneOff(n));
          return wrong ? [{ start, at: i, wrong }] : [];
        }),
      );
      // Lá menor has no altered note to spell another way
      const natural = starts.map((start) => ({ start, at: 1, wrong: one(state, semitoneOff(run[start + 1]!)) }));
      const chosen = one(state, wrongs.length > 0 ? wrongs : natural);
      const degrees = degreesOf(direction);
      const card = (start: number, notes: readonly PitchedNote[]): PitchOption => ({
        kind: 'card',
        visual: { type: 'run', notes },
        claim: { type: 'degrees', from: degrees[start]!, to: degrees[start + length - 1]! },
      });
      const cardOf = (start: number) => card(start, run.slice(start, start + length));
      const broken = run.slice(chosen.start, chosen.start + length).map((n, i) => (i === chosen.at ? chosen.wrong : n));
      const right = starts.filter((s) => s !== chosen.start).slice(0, 3);
      return spotQuestion(state, 'breaksScale', want, card(chosen.start, broken), right.map(cardOf), {
        scale: minorName(tonic),
        mode: 'natural',
        direction,
      });
    },
    4,
  );

/**
 * EMN48: the natural minor going down from its upper tonic. Three of four show stretches of four notes
 * and ask for the one with the degrees told; one shows whole patterns of steps.
 */
export const EMN48 = (tonics: Tonics, review = false) =>
  family(
    'EMN48',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN48', tonics);
      const more = { scale: minorName(tonic), mode: 'natural' as const, direction: 'down' as const };
      const kinds = review ? (['notes'] as const) : (['notes', 'notes', 'notes', 'steps'] as const);
      if (evenly(state, 'EMN48:kind', kinds) === 'steps') {
        const down = minorSteps('natural', 'down');
        // the way up, and the two major patterns: T and ST only, the steps told so far
        const wrong = [minorSteps('natural', 'up'), [1, 2, 2, 2, 1, 2, 2], [2, 2, 1, 2, 2, 2, 1]];
        const options = placed(state, want, down, wrong).map((steps): PitchOption => ({ kind: 'steps', steps }));
        return pitchQuestion(state, 'stepsDown', undefined, options, want, more);
      }
      const run = runOn(tonic, 'natural', 'down');
      const from = review ? [0, 2, 4][input.round % 3]! : evenly(state, 'EMN48:from', [0, 1, 2, 3, 4]);
      const right = run.slice(from, from + 4);
      // the same notes going up, the stretch beside it, and one inner note a semitone off
      const beside = from < 4 ? run.slice(from + 1, from + 5) : run.slice(from - 1, from + 3);
      const at = one(state, [1, 2]);
      const off = right.map((n, i) => (i === at ? one(state, semitoneOff(n)) : n));
      const options = placed(state, want, right, [[...right].reverse(), beside, off]);
      return pitchQuestion(
        state,
        'segmentDown',
        undefined,
        options.map((notes) => ({ kind: 'run', notes })),
        want,
        { ...more, degree: 8 - from, toDegree: 5 - from },
      );
    },
    4,
  );

// ---- T11.3

/** The tonics that are not the example solved on the card of T11.3 (Dó maior and Lá menor). */
const NOT_ON_CARD: Tonics = MINOR_SCALES.filter((t) => t !== 'A');

const minorOption = (id: MinorId): PitchOption => ({ kind: 'scale', tonic: minorName(id), mode: 'minor' });
const majorOption = (id: MinorId): PitchOption => ({ kind: 'scale', tonic: scaleName(relativeOf(id)), mode: 'major' });

/** EMN10: the relative minor of a major scale; the scale's notes shown only with `list`. */
export const EMN10 = (list: boolean, tonics: Tonics = NOT_ON_CARD) =>
  family(
    'EMN10',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN10', tonics);
      const major = relativeOf(tonic);
      const others = shuffle(
        state.random,
        MINOR_SCALES.filter((t) => t !== tonic),
      ).slice(0, 3);
      return pitchQuestion(
        state,
        'relativeMinor',
        list ? { type: 'run', notes: scaleRun(major) } : undefined,
        insertedAt(want, tonic, others).map(minorOption),
        want,
        { scale: scaleName(major), mode: 'major' },
      );
    },
    4,
  );

/** EMN11: the relative major of a minor scale. */
export const EMN11 = (list: boolean, tonics: Tonics = NOT_ON_CARD) =>
  family(
    'EMN11',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN11', tonics);
      const others = shuffle(
        state.random,
        MINOR_SCALES.filter((t) => t !== tonic),
      ).slice(0, 3);
      return pitchQuestion(
        state,
        'relativeMajor',
        list ? { type: 'run', notes: runOn(tonic, 'natural') } : undefined,
        insertedAt(want, tonic, others).map(majorOption),
        want,
        { scale: minorName(tonic), mode: 'natural' },
      );
    },
    4,
  );

/** EMN12 (Pares): three major scales and their relative minors, no key signature shown. */
export const EMN12 = family('EMN12', 'pairs', (input): KeyPairsQuestion => {
  const { state } = input;
  const chosen = [0, 1, 2].reduce<MinorId[]>(
    (got) => [
      ...got,
      tonicFor(
        input,
        'EMN12',
        MINOR_SCALES.filter((t) => !got.includes(t)),
      ),
    ],
    [],
  );
  const left = shuffle(state.random, chosen);
  const right = shuffle(state.random, chosen);
  return {
    kind: 'keyPairs',
    index: state.index,
    ask: 'relatives',
    left: left.map((t) => ({ kind: 'scale', tonic: scaleName(relativeOf(t)), mode: 'major' })),
    right: right.map((t) => ({ kind: 'scale', tonic: minorName(t), mode: 'minor' })),
    matches: left.map((t) => right.indexOf(t)),
  };
});

const RELATIONS: readonly PitchWord[] = ['relative', 'parallel', 'otherRelation'];

/** EMN13: a major and a minor scale by their names: relative, of the same tonic, or neither. */
export const EMN13 = (tonics: Tonics, review = false) =>
  family(
    'EMN13',
    'lightning',
    (input) => {
      const { state } = input;
      const want = review ? input.round % 3 : input.want;
      const tonic = tonicFor(input, 'EMN13', tonics);
      const major = relativeOf(tonic);
      const others = MAJOR_SCALES.filter((s) => s !== major && s !== tonic);
      const majorTonic = want === 0 ? scaleName(major) : want === 1 ? minorName(tonic) : scaleName(one(state, others));
      const scales: NamedScale[] = [
        { tonic: majorTonic, mode: 'major' },
        { tonic: minorName(tonic), mode: 'natural' },
      ];
      return pitchQuestion(
        state,
        'scaleRelation',
        { type: 'scales', scales: nextTurn(state, 'EMN13:order') % 2 === 0 ? scales : [...scales].reverse() },
        RELATIONS.map((value) => ({ kind: 'word', value })),
        want,
      );
    },
    3,
  );
