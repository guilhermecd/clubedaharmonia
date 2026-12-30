/**
 * T11.5 and T11.6 (sheet `docs/trilha/T11-escalas-menores/FICHA.md`): the forms of a minor scale.
 *
 * - T11.5, a menor harmônica: EMN18 the raised degree 7, EMN19 the stretch 5–8 built, EMN20 the
 *   interval and the distance of 6–7 and 7–8, EMN21 the whole scale, EMN22 the stretch that is not
 *   harmonic;
 * - T11.6, a menor melódica clássica: EMN24 the raised 6 and 7, EMN25 the stretch 5–8 built, EMN26 the
 *   form of a pair 6/7, EMN27 the whole scale one way, EMN28 the stretch that breaks the classical
 *   form, EMN29 the way there and back, EMN30 the note of a degree and its distance to the next one.
 *
 * Going down, the natural and the classical melodic have the same notes: they are never two answers.
 * EMN23 (by ear) is in `t11-listen.ts`.
 */
import { type Clef, midiOf, type PitchedNote, simpleSpellings } from '@clube/theory';
import { evenly, leastUsed, one, placed } from '../drawing';
import type { IntervalOption, IntervalQuestion } from '../interval/questions';
import { signsOf } from '../keysig/signatures';
import { nameOf } from '../pitch/names';
import { pair, pitchQuestion, spotQuestion } from '../pitch/pitch-question';
import type { PitchOption, PitchVisual, PitchWord } from '../pitch/questions';
import { shuffle } from '../random';
import type { FamilyDraw } from '../v2/rounds';
import { MINOR_SCALES, type MinorId, minorName, relativeOf, runOn, upperStretch } from './minor-scales';
import { bankItem, scaleSequence, SPELLING_BANK } from './scale-sequence';
import { family, tonicFor, type Tonics, wayFor } from './t11-common';
import { spellWhole } from './t11-structure';

const nameOption = (p: PitchedNote): PitchOption => ({ kind: 'name', name: nameOf(p) });
const written = (p: PitchedNote) => ({ letter: p.note.letter, octave: p.octave, sign: 'none' as const });

/** The upper half of a natural minor on a staff with its key signature: no sign of its own. */
const naturalOnStaff = (tonic: MinorId, clef: Clef) => ({
  clef,
  signs: signsOf(relativeOf(tonic), clef),
  notes: upperStretch(tonic, 'natural', 'up', clef).map(written),
});

// ---- T11.5

/** How the natural minor is shown, in turn: its names up or down, or its upper half on a clef. */
const SHOWN = ['up', 'treble', 'down', 'bass'] as const;

/** EMN18: the natural minor is given: "Qual é o grau 7 elevado?", the same letter a semitone higher. */
export const EMN18 = (tonics: Tonics) =>
  family(
    'EMN18',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN18', tonics);
      const shown = evenly(state, 'EMN18:shown', SHOWN);
      const visual: PitchVisual =
        shown === 'up' || shown === 'down'
          ? { type: 'run', notes: runOn(tonic, 'natural', shown) }
          : { type: 'keyStaff', ...naturalOnStaff(tonic, shown) };
      const natural = runOn(tonic, 'natural')[6]!;
      const raised = runOn(tonic, 'harmonic')[6]!;
      // not raised, another name of the sound, the degree beside it raised
      const respelled = simpleSpellings(midiOf(raised)).find((p) => p.note.letter !== raised.note.letter)!;
      const sixth = runOn(tonic, 'melodic')[5]!;
      const options = placed(state, want, raised, [natural, respelled, sixth]).map(nameOption);
      return pitchQuestion(state, 'raisedDegree', visual, options, want, {
        scale: minorName(tonic),
        mode: 'harmonic',
        degree: 7,
      });
    },
    4,
  );

/** The degrees 5 to 8 of a form, the first note given and the other three spelled (EMN19, EMN25). */
const buildStretch = (
  id: string,
  mode: 'harmonic' | 'melodic',
  tonics: Tonics,
  ways: readonly ('up' | 'down')[],
  shown?: readonly ('none' | Clef)[],
) =>
  family(id, 'sequence', (input) => {
    const { state } = input;
    const tonic = tonicFor(input, id, tonics);
    const direction = wayFor(input, id, ways);
    const [first, ...rest] = upperStretch(tonic, mode, direction);
    const rights = rest.map(bankItem);
    const model = shown ? evenly(state, `${id}:shown`, shown) : 'none';
    return scaleSequence(
      state,
      {
        ask: 'completeSegment',
        scale: minorName(tonic),
        mode,
        direction,
        slots: [{ kind: 'name', note: first! }, ...rights.map(() => null)],
        bank: SPELLING_BANK,
        reusable: true,
        spelling: true,
        ...(model === 'none' ? {} : { keyStaff: naturalOnStaff(tonic, model) }),
      },
      rights,
    );
  });

/** EMN19: 5–6–7–8 of the harmonic (going down, 8–7–6–5). */
export const EMN19 = (tonics: Tonics, ways: readonly ('up' | 'down')[]) =>
  buildStretch('EMN19', 'harmonic', tonics, ways);

/**
 * EMN19 of T11.5.N1: Lá menor going up is one stretch only, so the three of a round differ by the
 * natural minor beside it: not shown, on the treble staff, on the bass staff.
 */
export const EMN19_FIRST = buildStretch('EMN19', 'harmonic', ['A'], ['up'], ['none', 'treble', 'bass']);

const second = (quality: 'augmented' | 'minor' | 'major', semitones: number): IntervalOption => ({
  kind: 'class',
  interval: { number: 2, quality },
  semitones,
});
const AUGMENTED = second('augmented', 3);
const MINOR = second('minor', 1);
const THIRD: IntervalOption = { kind: 'class', interval: { number: 3, quality: 'minor' }, semitones: 3 };

/** EMN20: the interval and the distance of 6–7 (2ª aumentada, 3) or 7–8 (2ª menor, 1), either way. */
export const EMN20 = (tonics: Tonics, review = false) =>
  family(
    'EMN20',
    'lightning',
    (input): IntervalQuestion => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN20', tonics);
      const low = review ? 6 + (input.round % 2) : evenly(state, 'EMN20:pair', [6, 7]);
      const direction = evenly(state, `EMN20:way:${low}`, ['up', 'down'] as const);
      const right = low === 6 ? AUGMENTED : MINOR;
      const from = direction === 'up' ? low - 1 : 7 - low;
      return {
        kind: 'noteInterval',
        index: state.index,
        ask: 'classAndDistance',
        visual: {
          type: 'scale',
          tonic: minorName(tonic),
          mode: 'harmonic',
          notes: runOn(tonic, 'harmonic', direction),
          from,
          to: from + 1,
        },
        options: placed(state, want, right, [THIRD, second('major', 2), low === 6 ? MINOR : AUGMENTED]),
        correctIndex: want,
        degree: direction === 'up' ? low : low + 1,
        toDegree: direction === 'up' ? low + 1 : low,
      };
    },
    4,
  );

/** EMN21: the harmonic whole, up and down in turn. */
export const EMN21 = (tonics: Tonics) =>
  spellWhole('EMN21', 'harmonic', (input) => [tonicFor(input, 'EMN21', tonics), wayFor(input, 'EMN21')]);

/** A card with a stretch of four notes and the scale (and the way) it says it follows. */
const stretchCard = (
  tonic: MinorId,
  mode: 'harmonic' | 'melodic',
  direction: 'up' | 'down',
  notes: readonly PitchedNote[],
): PitchOption => ({
  kind: 'card',
  visual: { type: 'run', notes },
  claim: { type: 'scale', tonic: minorName(tonic), mode, direction },
});

/** The wrong tonic, and three others to be right beside it. */
function fourTonics(input: FamilyDraw, id: string, tonics: Tonics): readonly [MinorId, readonly MinorId[]] {
  const wrong = tonicFor(input, id, tonics);
  const all = tonics.length >= 4 ? tonics : MINOR_SCALES;
  return [
    wrong,
    shuffle(
      input.state.random,
      all.filter((t) => t !== wrong),
    ).slice(0, 3),
  ];
}

/** EMN22: four stretches 5–8 (or 8–5), three harmonic; one with the natural 7, or the 6 raised too. */
export const EMN22 = (tonics: Tonics) =>
  family(
    'EMN22',
    'spot',
    (input) => {
      const { state, want } = input;
      const [wrong, others] = fourTonics(input, 'EMN22', tonics);
      const direction = wayFor(input, 'EMN22');
      const up = upperStretch(wrong, evenly(state, 'EMN22:wrong', ['natural', 'melodic'] as const));
      return spotQuestion(
        state,
        'breaksForm',
        want,
        stretchCard(wrong, 'harmonic', direction, direction === 'up' ? up : [...up].reverse()),
        others.map((t) => stretchCard(t, 'harmonic', direction, upperStretch(t, 'harmonic', direction))),
      );
    },
    4,
  );

// ---- T11.6

/** EMN24: the natural is given: the spellings of 6 and 7 going up in the classical melodic. */
export const EMN24 = (tonics: Tonics) =>
  family(
    'EMN24',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN24', tonics);
      const natural = runOn(tonic, 'natural');
      const raised = runOn(tonic, 'melodic');
      const pairs = [pair(natural[5]!, natural[6]!), pair(natural[5]!, raised[6]!), pair(raised[5]!, natural[6]!)];
      const options = placed(state, want, pair(raised[5]!, raised[6]!), pairs);
      return pitchQuestion(
        state,
        'raisedDegrees',
        { type: 'run', notes: natural },
        options.map((p) => ({ kind: 'pair', pair: p })),
        want,
        { scale: minorName(tonic), mode: 'melodic', direction: 'up' },
      );
    },
    4,
  );

/** EMN25: 5–6–7–8 of the classical melodic going up. */
export const EMN25 = (tonics: Tonics) => buildStretch('EMN25', 'melodic', tonics, ['up']);

const FORMS = ['natural', 'harmonic', 'melodic'] as const;
const FORM_WORDS: readonly PitchWord[] = ['formNatural', 'formHarmonic', 'formMelodic'];
const DOWN_WORDS: readonly PitchWord[] = ['formNaturalOrMelodic', 'formHarmonic'];
const words = (values: readonly PitchWord[]): PitchOption[] => values.map((value) => ({ kind: 'word', value }));

/** EMN26: the degrees 6 and 7 of a scale: its form (going down, natural and melodic are one answer). */
export const EMN26 = (tonics: Tonics, ways: readonly ('up' | 'down')[]) =>
  family(
    'EMN26',
    'lightning',
    (input) => {
      const { state } = input;
      const tonic = tonicFor(input, 'EMN26', tonics);
      const direction = wayFor(input, 'EMN26', ways);
      const want = direction === 'up' ? input.want : evenly(state, 'EMN26:down', [0, 1]);
      const run = runOn(tonic, FORMS[want]!, direction);
      const shown = direction === 'up' ? pair(run[5]!, run[6]!) : pair(run[1]!, run[2]!);
      return pitchQuestion(
        state,
        'whichForm',
        { type: 'names', pair: shown },
        words(direction === 'up' ? FORM_WORDS : DOWN_WORDS),
        want,
        { scale: minorName(tonic), mode: 'minor', direction },
      );
    },
    3,
  );

/** EMN27: the classical melodic whole, up and down in turn. */
export const EMN27 = (tonics: Tonics) =>
  spellWhole('EMN27', 'melodic', (input) => [tonicFor(input, 'EMN27', tonics), wayFor(input, 'EMN27')]);

/**
 * EMN28: four stretches of the classical melodic, two up and two down, each card saying its scale and
 * its way; in one, the 6 and 7 are the ones of the other way or of another form.
 */
export const EMN28 = (tonics: Tonics) =>
  family(
    'EMN28',
    'spot',
    (input) => {
      const { state, want } = input;
      const [wrong, others] = fourTonics(input, 'EMN28', tonics);
      const direction = wayFor(input, 'EMN28');
      const other = direction === 'up' ? 'down' : 'up';
      const run =
        direction === 'up'
          ? upperStretch(wrong, evenly(state, 'EMN28:up', ['natural', 'harmonic'] as const))
          : [...upperStretch(wrong, evenly(state, 'EMN28:down', ['harmonic', 'melodic'] as const))].reverse();
      const ways = [direction, other, other] as const;
      return spotQuestion(
        state,
        'breaksForm',
        want,
        stretchCard(wrong, 'melodic', direction, run),
        others.map((t, i) => stretchCard(t, 'melodic', ways[i]!, upperStretch(t, 'melodic', ways[i]!))),
      );
    },
    4,
  );

/** EMN29: 5–6–7–8–7–6–5 of the classical melodic: the 6 and the 7 are other notes on the way back. */
export const EMN29 = (tonics: Tonics) =>
  family('EMN29', 'sequence', (input) => {
    const { state } = input;
    const tonic = tonicFor(input, 'EMN29', tonics);
    const up = upperStretch(tonic, 'melodic', 'up');
    const [first, ...rest] = [...up, ...upperStretch(tonic, 'melodic', 'down').slice(1)];
    const rights = rest.map(bankItem);
    return scaleSequence(
      state,
      {
        ask: 'thereAndBack',
        scale: minorName(tonic),
        mode: 'melodic',
        direction: 'up',
        turnsAt: up.length - 1,
        slots: [{ kind: 'name', note: first! }, ...rights.map(() => null)],
        bank: SPELLING_BANK,
        reusable: true,
        spelling: true,
      },
      rights,
    );
  });

/** The degrees 6 and 7 on each way of 5–8–5, each with the degree before and the one after it. */
const OCCURRENCES = (['up', 'down'] as const).flatMap((direction) =>
  [6, 7].flatMap((degree) => [degree - 1, degree + 1].map((to) => ({ direction, degree, to }))),
);

/** EMN30: a degree of the classical melodic going one way: its note and the distance to a neighbour told. */
export const EMN30 = (tonics: Tonics) =>
  family(
    'EMN30',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN30', tonics);
      // each of the four occurrences (degree and way) once before any comes back
      const at = Number(leastUsed(state, 'EMN30', 'occurrence', [0, 1, 2, 3]));
      const { direction, degree, to } = one(state, OCCURRENCES.slice(at * 2, at * 2 + 2));
      const up = runOn(tonic, 'melodic', direction).sort((a, b) => midiOf(a) - midiOf(b));
      const right = up[degree - 1]!;
      const semitones = Math.abs(midiOf(up[to - 1]!) - midiOf(right));
      const other = runOn(tonic, direction === 'up' ? 'natural' : 'melodic')[degree - 1]!;
      const step = (p: PitchedNote, s: number): PitchOption => ({ kind: 'noteStep', name: nameOf(p), semitones: s });
      const options = placed(state, want, step(right, semitones), [
        step(right, 3 - semitones),
        step(other, semitones),
        step(other, 3 - semitones),
      ]);
      return pitchQuestion(state, 'melodicNote', undefined, options, want, {
        scale: minorName(tonic),
        mode: 'melodic',
        direction,
        degree,
        toDegree: to,
      });
    },
    4,
  );
