/**
 * T10.1 to T10.6 · reading an interval: how it is presented, its number, its distance and its class
 * (sheet `docs/trilha/T10-intervalos/FICHA.md`; IN02, IN05–IN07, IN09–IN11, IN13, IN15–IN20, IN23,
 * IN25–IN29, IN31, IN32, IN34, IN36–IN40, IN42). What is written or played is in `t10-build.ts`,
 * the ear in `t10-listen.ts`.
 */
import {
  arrivalOf,
  classOf,
  classSemitones,
  type IntervalClass,
  isPerfectNumber,
  type PitchedNote,
  SIMPLE_CLASSES,
  writtenDirection,
} from '@clube/theory';
import { evenly, half, one, pickNew, placed } from '../drawing';
import { keysView } from '../keyboard/windows';
import { MAJOR_SCALES, type ScaleId, scaleName, scaleRun } from '../scale/scales';
import type { FamilyDraw } from '../v2/rounds';
import { classKey, type IntervalClaim, type IntervalOption, type IntervalVisual } from './questions';
import {
  ALTERED_QUALITIES,
  anyName,
  byName,
  card,
  classes,
  classOfPair,
  classQuestion,
  cls,
  drawPair,
  ENHARMONIC_GROUPS,
  family,
  findPair,
  lightning,
  namesOrStaff,
  namesVisual,
  natural,
  NATURAL_QUALITIES,
  nextClass,
  type NoteRule,
  type Pair,
  pairName,
  PERFECT_CLASSES,
  rowAround,
  spot,
  staffVisual,
  usual,
  valuesAt,
} from './t10-common';

const word = (value: Extract<IntervalOption, { kind: 'word' }>['value']): IntervalOption => ({ kind: 'word', value });

/** The classes two natural notes make. */
const NATURAL_PAIR_CLASSES = classes(
  ...['1J', '2m', '2M', '3m', '3M', '4J', '4A', '5d', '5J', '6m', '6M', '7m', '7M', '8J'],
);
const byNumber = (pool: readonly IntervalClass[], number: number) => pool.filter((c) => c.number === number);

/** A pair of a number, its class drawn among the ones of the pool. */
const pairOfNumber = (
  { state }: FamilyDraw,
  number: number,
  pool: readonly IntervalClass[],
  notes: NoteRule,
  accept?: (pair: Pair) => boolean,
): Pair => drawPair(state, { interval: one(state, byNumber(pool, number)), notes, ...(accept ? { accept } : {}) });

// ---- T10.1

/** IN02: two notes on the staff, one after the other or in the same instant (0 ST only in a row). */
export const IN02 = family(
  'IN02',
  'lightning',
  (input) => {
    const together = input.want === 1;
    const pool = together ? NATURAL_PAIR_CLASSES.filter((c) => c.number > 1) : NATURAL_PAIR_CLASSES;
    const pair = drawPair(input.state, {
      interval: nextClass(input.state, 'IN02', pool),
      notes: natural,
      ...(together ? { direction: 'up' as const } : {}),
    });
    return lightning(input, 'presentation', [word('melodic'), word('harmonic')], input.want, {
      visual: staffVisual(pair, together),
    });
  },
  2,
  true,
);

/** IN05: the movement of two written notes: up, down or the same height. */
export const IN05 = family(
  'IN05',
  'lightning',
  (input) => {
    const moves = ['rises', 'falls', 'stays'] as const;
    const right = moves[input.want]!;
    const interval = right === 'stays' ? cls('1J') : nextClass(input.state, 'T10.1.N2', NATURAL_PAIR_CLASSES.slice(1));
    const pair = drawPair(input.state, { interval, notes: natural, direction: right === 'falls' ? 'down' : 'up' });
    return lightning(input, 'movement', moves.map(word), input.want, { visual: staffVisual(pair) });
  },
  3,
  true,
);

/** IN06: the direction in time belongs to a melodic interval; two notes together have none. */
export const IN06 = family(
  'IN06',
  'lightning',
  (input) => {
    const ways = ['ascending', 'descending', 'noDirection'] as const;
    const right = ways[input.want]!;
    const pair = drawPair(input.state, {
      interval: nextClass(input.state, 'T10.1.N2', NATURAL_PAIR_CLASSES.slice(1)),
      notes: natural,
      direction: right === 'descending' ? 'down' : 'up',
    });
    return lightning(input, 'timeDirection', ways.map(word), input.want, {
      visual: staffVisual(pair, right === 'noDirection'),
    });
  },
  3,
  true,
);

// ---- T10.2

const numbers = (values: readonly number[]): IntervalOption[] => values.map((value) => ({ kind: 'number', value }));

/** IN07: the number of a natural pair, from 1 to 4, by names or on the staff. */
export const IN07 = family(
  'IN07',
  'lightning',
  (input) => {
    const pair = pairOfNumber(input, input.want + 1, NATURAL_PAIR_CLASSES, natural);
    return lightning(input, 'number', numbers([1, 2, 3, 4]), input.want, { visual: namesOrStaff(input.state, pair) });
  },
  4,
  true,
);

/** IN09: which of four pairs, one of each number from 1 to 4, is the one asked for. */
export const IN09 = family(
  'IN09',
  'lightning',
  (input) => {
    const number = evenly(input.state, 'T10:IN09', [1, 2, 3, 4]);
    const pairOption = (n: number): IntervalOption => ({
      kind: 'pair',
      pair: byName(pairOfNumber(input, n, NATURAL_PAIR_CLASSES, natural)),
    });
    const options = placed(
      input.state,
      input.want,
      pairOption(number),
      [1, 2, 3, 4].filter((n) => n !== number).map(pairOption),
    );
    return lightning(input, 'whichNumber', options, input.want, { number });
  },
  4,
);

/** IN10: the number on the staff, from 1 to 8, with and without signs. */
export const IN10 = family(
  'IN10',
  'lightning',
  (input) => {
    const right = pickNew(input.state, valuesAt(input.want, 1, 8), (n) => `IN10:${n}`);
    const signs = half(input.state, 'T10:IN10:signs');
    const pair = pairOfNumber(input, right, signs ? NATURAL_QUALITIES : NATURAL_PAIR_CLASSES, signs ? usual : natural);
    return lightning(input, 'number', numbers(rowAround(right, input.want)), input.want, {
      visual: staffVisual(pair),
    });
  },
  4,
);

/** `count` different numbers from 2 to 8, for the cards of an Ache o erro. */
const cardNumbers = ({ state }: FamilyDraw, count: number): number[] =>
  Array.from({ length: count }, () => evenly(state, `T10:cards:${state.index}`, [2, 3, 4, 5, 6, 7, 8]));

/** IN11: four counts of names, one of them one name short or one too many. */
export const IN11 = family(
  'IN11',
  'spot',
  (input) => {
    const made = cardNumbers(input, 4).map((number, i) => {
      const pair = pairOfNumber(input, number, NATURAL_QUALITIES, usual);
      const off = number === 8 || (number > 2 && input.state.random() < 0.5) ? -1 : 1;
      return card({ type: 'number', value: i === 0 ? number + off : number }, namesVisual(pair));
    });
    return spot(input, 'wrongNumber', made[0]!, made.slice(1));
  },
  4,
);

// ---- T10.3

/** IN13: semitones between two keys, 0 (the same key) to 12, both ways. */
export const IN13 = family(
  'IN13',
  'lightning',
  (input) => {
    const { state, want } = input;
    const value = pickNew(state, valuesAt(want, 0, 12), (v) => `IN13:${v}`);
    const from = one(
      state,
      Array.from({ length: 17 }, (_, i) => 52 + i),
    );
    const to = from + (half(state, 'T10:IN13:way') ? value : -value);
    return lightning(
      input,
      'semitones',
      rowAround(value, want).map((v) => ({ kind: 'semitones', value: v })),
      want,
      { visual: { type: 'keys', keyboard: keysView(state, [from, to]), from, to } },
    );
  },
  4,
);

/** IN15: a distance in semitones said in tones and semitones. */
export const IN15 = family(
  'IN15',
  'lightning',
  (input) => {
    const { state, want } = input;
    const value = pickNew(state, valuesAt(want, 1, 12), (v) => `IN15:${v}`);
    return lightning(
      input,
      'inTones',
      rowAround(value, want).map((v) => ({ kind: 'tones', value: v })),
      want,
      { visual: { type: 'semitones', value } },
    );
  },
  4,
);

/** Two pairs from the same note, going the same way: a first one and the arrivals that suit. */
function comparePairs(
  input: FamilyDraw,
  firsts: readonly IntervalClass[],
  seconds: (first: IntervalClass) => readonly IntervalClass[],
  notes: NoteRule = usual,
): IntervalVisual {
  const { state } = input;
  for (let tries = 0; tries < 60; tries++) {
    const interval = nextClass(state, `compare:${input.want}`, firsts);
    const first = findPair(state, { interval, notes });
    if (!first) continue;
    const direction = writtenDirection(first.from, first.to) ?? 'up';
    const arrivals = seconds(interval)
      .map((c) => arrivalOf(first.from, c, direction))
      .filter((n): n is PitchedNote => n !== undefined && notes(n));
    if (arrivals.length === 0) continue;
    const second = { ...first, to: one(state, arrivals) };
    const pairs = [byName(first), byName(second)];
    return { type: 'pairs', pairs: half(state, 'T10:compare:order') ? pairs : [pairs[1]!, pairs[0]!] };
  }
  throw new Error('T10: no two pairs to compare');
}

const upTo12 = SIMPLE_CLASSES;
/** The classes whose number is another but the distance is close: what a hurried count confuses. */
const nearButOther = (c: IntervalClass) =>
  upTo12.filter((o) => o.number !== c.number && Math.abs(o.number - c.number) === 1);
const sameNumberAs = (c: IntervalClass) => upTo12.filter((o) => o.number === c.number && classKey(o) !== classKey(c));

/** IN16: the same number (the letter stays, the sign changes) or not. */
export const IN16 = family(
  'IN16',
  'lightning',
  (input) =>
    lightning(input, 'compareNumber', [word('sameNumber'), word('otherNumber')], input.want, {
      visual: comparePairs(input, NATURAL_QUALITIES, (c) =>
        input.want === 0
          ? sameNumberAs(c)
          : nearButOther(c).filter((o) => Math.abs(classSemitones(o) - classSemitones(c)) <= 2),
      ),
    }),
  2,
  true,
);

/** Another spelling of the same distance: the classes of one distance and another number. */
const otherSpellings = (c: IntervalClass) =>
  upTo12.filter((o) => o.number !== c.number && classSemitones(o) === classSemitones(c));

/** IN17: the same distance written in two ways, or two distances. */
export const IN17 = family(
  'IN17',
  'lightning',
  (input) =>
    lightning(input, 'compareDistance', [word('sameDistance'), word('otherDistance')], input.want, {
      visual: comparePairs(input, NATURAL_QUALITIES, (c) =>
        input.want === 0
          ? otherSpellings(c)
          : [...nearButOther(c), ...sameNumberAs(c)].filter((o) => {
              const gap = Math.abs(classSemitones(o) - classSemitones(c));
              return gap === 1 || gap === 2;
            }),
      ),
    }),
  2,
  true,
);

/** IN18: the number and the distance of a pair, apart from its quality. */
export const IN18 = family(
  'IN18',
  'lightning',
  (input) => {
    const { state, want } = input;
    const right = nextClass(
      state,
      'IN18',
      NATURAL_QUALITIES.filter((c) => c.number > 1 && c.number < 8),
    );
    const pair = drawPair(state, { interval: right });
    const s = classSemitones(right);
    const n = right.number;
    const size = (number: number, semitones: number): IntervalOption => ({ kind: 'size', number, semitones });
    const aside = half(state, 'T10:IN18:number') ? 1 : -1;
    const wide = half(state, 'T10:IN18:distance') ? 1 : -1;
    const wrong = [size(n + aside, s), size(n, s + wide), size(n + aside, s + wide)];
    return lightning(input, 'numberAndDistance', placed(state, want, size(n, s), wrong), want, {
      visual: namesOrStaff(state, pair),
    });
  },
  4,
);

// ---- T10.4 and T10.5

/** "Qual é este intervalo?" with the four classes of a level always in the same order. */
const classifyFixed = (id: string, pool: readonly IntervalClass[], notes: NoteRule = usual) =>
  family(
    id,
    'lightning',
    (input) => {
      const pair = drawPair(input.state, { interval: pool[input.want]!, notes });
      return lightning(
        input,
        'class',
        pool.map((interval) => ({ kind: 'class', interval })),
        input.want,
        { visual: namesOrStaff(input.state, pair) },
      );
    },
    4,
    true,
  );

/** "Qual par é uma …?": one pair of each class of a level, the one asked for at its place. */
const whichPair = (id: string, pool: readonly IntervalClass[]) =>
  family(
    id,
    'lightning',
    (input) => {
      const { state, want } = input;
      const asked = nextClass(state, id, pool);
      const option = (interval: IntervalClass): IntervalOption => ({
        kind: 'pair',
        pair: byName(drawPair(state, { interval })),
      });
      const others = pool.filter((c) => classKey(c) !== classKey(asked)).map(option);
      return lightning(input, 'whichClass', placed(state, want, option(asked), others), want, { interval: asked });
    },
    4,
  );

export const IN19 = classifyFixed('IN19', PERFECT_CLASSES);
export const IN20 = whichPair('IN20', PERFECT_CLASSES);

/** IN23: a pair of number 1, 4, 5 or 8 is perfect, or it is not (its name comes only in T10.6). */
export const IN23 = family(
  'IN23',
  'lightning',
  (input) => {
    const { state, want } = input;
    const perfect = half(state, 'T10:IN23');
    const number = evenly(state, `T10:IN23:${perfect}`, [4, 5, 4, 5, 1, 8]);
    const pool = SIMPLE_CLASSES.filter((c) => c.number === number && (c.quality === 'perfect') === perfect);
    const pair = drawPair(state, { interval: one(state, pool) });
    const justo = (n: number): IntervalOption => ({ kind: 'class', interval: { number: n, quality: 'perfect' } });
    const not: IntervalOption = { kind: 'notPerfect', number };
    const others = PERFECT_CLASSES.filter((c) => c.number !== number).map((c) => justo(c.number));
    // two of the other perfect classes, so the options stay four
    others.splice(Math.floor(state.random() * others.length), 1);
    const right = perfect ? justo(number) : not;
    return lightning(
      input,
      'perfectOrNot',
      placed(state, want, right, [perfect ? not : justo(number), ...others]),
      want,
      { visual: staffVisual(pair) },
    );
  },
  4,
);

const SMALL = classes('2m', '2M', '3m', '3M');
const LARGE = classes('6m', '6M', '7m', '7M');
export const IN25 = classifyFixed('IN25', SMALL);
export const IN26 = whichPair('IN26', SMALL);
export const IN28 = classifyFixed('IN28', LARGE);

const classCard = (pair: Pair, interval: IntervalClass = classOfPair(pair)) =>
  card({ type: 'class', interval }, namesVisual(pair));

/** The other quality of the same number (major for minor). */
const swapped = ({ number, quality }: IntervalClass): IntervalClass => ({
  number,
  quality: quality === 'major' ? 'minor' : 'major',
});

/** IN27: four seconds and thirds with their names, one major called minor or the other way. */
export const IN27 = family(
  'IN27',
  'spot',
  (input) => {
    const { state } = input;
    const wrong = nextClass(state, 'IN27', SMALL);
    const others = SMALL.filter((c) => classKey(c) !== classKey(wrong));
    const pair = drawPair(state, { interval: wrong });
    return spot(
      input,
      'wrongClass',
      classCard(pair, swapped(wrong)),
      others.map((interval) => classCard(drawPair(state, { interval }))),
    );
  },
  4,
);

/** The scale of a family, and two of its places: the interval goes from one to the other. */
export interface ScaleRelation {
  readonly id: ScaleId;
  readonly from: number;
  readonly to: number;
  readonly interval: IntervalClass;
}

/** Every relation between two places (0 to 7) of the five scales. */
const RELATIONS: readonly ScaleRelation[] = MAJOR_SCALES.flatMap((id) => {
  const run = scaleRun(id);
  return run.flatMap((a, from) =>
    run.flatMap((b, to) => (from === to ? [] : [{ id, from, to, interval: classOfPair({ from: a, to: b }) }])),
  );
});
const relationKey = (r: ScaleRelation) => `relation:${r.id}:${r.from}:${r.to}`;

const scaleVisual = ({ id, from, to }: ScaleRelation): IntervalVisual => ({
  type: 'scale',
  tonic: scaleName(id),
  notes: scaleRun(id),
  from,
  to,
});

/** A relation new in the round, the scales, the ways and the classes in turn. */
function relation(input: FamilyDraw, key: string, accept: (r: ScaleRelation) => boolean): ScaleRelation {
  const { state } = input;
  const up = half(state, `T10:${key}:way`);
  const id = evenly(state, 'T10:scale', MAJOR_SCALES);
  const fits = (r: ScaleRelation) => accept(r) && up === r.to > r.from;
  const all = RELATIONS.filter(fits);
  const here = all.filter((r) => r.id === id);
  return pickNew(state, here.length > 0 ? here : all, relationKey);
}

/** The tonic a relation leaves from: the low one going up, the high one going down. */
const leavesTonic = (r: ScaleRelation) => (r.to > r.from ? r.from === 0 : r.from === 7);

/** The degree (1 to 8) at a place of the scale. */
const degreeAt = (place: number) => place + 1;

/** IN29: from the tonic to a degree of a scale shown: sixths and sevenths. */
export const IN29 = family(
  'IN29',
  'lightning',
  (input) => {
    const r = relation(input, 'IN29', (x) => leavesTonic(x) && [6, 7].includes(x.interval.number));
    return classQuestion(input, 'fromTonic', r.interval, LARGE, { visual: scaleVisual(r), degree: degreeAt(r.to) });
  },
  4,
);

/** IN31: any perfect, major or minor interval, by names or on the staff. */
export const IN31 = family(
  'IN31',
  'lightning',
  (input) => {
    const right = nextClass(input.state, 'IN31', NATURAL_QUALITIES);
    const pair = drawPair(input.state, { interval: right });
    return classQuestion(input, 'class', right, NATURAL_QUALITIES, { visual: namesOrStaff(input.state, pair) });
  },
  4,
);

/** IN32: one card names a family that does not exist for its number ("2ª justa", "5ª maior"). */
export const IN32 = family(
  'IN32',
  'spot',
  (input) => {
    const { state } = input;
    const [first, ...rest] = cardNumbers(input, 4);
    const pick1 = (n: number) => one(state, byNumber(NATURAL_QUALITIES, n));
    const right = pick1(first!);
    const invalid: IntervalClass = {
      number: right.number,
      quality: isPerfectNumber(right.number) ? one(state, ['major', 'minor'] as const) : 'perfect',
    };
    return spot(
      input,
      'wrongFamily',
      classCard(drawPair(state, { interval: right }), invalid),
      rest.map((n) => classCard(drawPair(state, { interval: pick1(n) }))),
    );
  },
  4,
);

// ---- T10.6

/** IN34 (names of white keys without a sign and of black keys) and IN40 (Mi♯, Fá♭, Si♯ and Dó♭ too). */
const altered = (id: string, notes: NoteRule) =>
  family(
    id,
    'lightning',
    (input) => {
      const { state } = input;
      for (let tries = 0; tries < 40; tries++) {
        const right = nextClass(state, id, ALTERED_QUALITIES);
        const pair = findPair(state, { interval: right, notes });
        if (pair) {
          return classQuestion(input, 'class', right, SIMPLE_CLASSES, { visual: namesOrStaff(state, pair) });
        }
      }
      throw new Error(`${id}: no pair`);
    },
    4,
  );
export const IN34 = altered('IN34', usual);
export const IN40 = altered('IN40', anyName);

/** The class one semitone wider or narrower with the same number. */
export const widened = (c: IntervalClass, by: number): IntervalClass | undefined => {
  const semitones = classSemitones(c) + by;
  return semitones < 0 || semitones > 12 ? undefined : classOf(c.number, semitones);
};

/** IN36: the arrival moves one semitone and keeps its name: which class does it become? */
export const IN36 = family(
  'IN36',
  'lightning',
  (input) => {
    const { state } = input;
    for (let tries = 0; tries < 60; tries++) {
      const pair = findPair(state, { interval: nextClass(state, 'IN36', NATURAL_QUALITIES), memory: 'change' });
      if (!pair) continue;
      const semitones = half(state, 'T10:IN36:way') ? 1 : -1;
      const accidental = pair.to.note.accidental + semitones;
      const wider = (writtenDirection(pair.from, pair.to) ?? 'up') === 'up' ? semitones : -semitones;
      const right = widened(classOfPair(pair), wider);
      // the change is the subject only when it leaves the major, minor and perfect classes
      if (!right || Math.abs(accidental) > 1 || !ALTERED_QUALITIES.some((c) => classKey(c) === classKey(right)))
        continue;
      return classQuestion(input, 'changedClass', right, SIMPLE_CLASSES, {
        visual: { type: 'change', pair: byName(pair), semitones },
      });
    }
    throw new Error('IN36: no change fits');
  },
  4,
);

/** IN37: the class of a spelling that shares its distance with another (the other is an option). */
export const IN37 = family(
  'IN37',
  'lightning',
  (input) => {
    const { state, want } = input;
    const group = evenly(state, 'T10:IN37', ENHARMONIC_GROUPS);
    const which = half(state, 'T10:IN37:which') ? 0 : 1;
    const right = group[which]!;
    const twin = group[1 - which]!;
    const pair = drawPair(state, { interval: right });
    const near = SIMPLE_CLASSES.filter(
      (c) => ![classKey(right), classKey(twin)].includes(classKey(c)) && Math.abs(c.number - right.number) <= 1,
    ).sort(
      (a, b) =>
        Math.abs(classSemitones(a) - classSemitones(right)) - Math.abs(classSemitones(b) - classSemitones(right)),
    );
    const wrong = [twin, ...near.slice(0, 2)];
    return lightning(
      input,
      'class',
      placed(state, want, right, wrong).map((interval) => ({ kind: 'class', interval })),
      want,
      { visual: namesOrStaff(state, pair) },
    );
  },
  4,
);

/** IN38: two arrivals from the same note: one key with two names, or two keys. */
export const IN38 = family(
  'IN38',
  'lightning',
  (input) => {
    const all = ENHARMONIC_GROUPS.flat();
    return lightning(input, 'compareSound', [word('sameSound'), word('otherSound')], input.want, {
      visual: comparePairs(input, all, (c) =>
        input.want === 0
          ? ENHARMONIC_GROUPS.filter((g) => g.some((x) => classKey(x) === classKey(c)))
              .flat()
              .filter((x) => classKey(x) !== classKey(c))
          : nearButOther(c).filter((o) => Math.abs(classSemitones(o) - classSemitones(c)) === 1),
      ),
    });
  },
  2,
  true,
);

/**
 * IN39: what a heard distance cannot prove: the spelling. One card says it does; another says, right,
 * that the same distance may be one, so the word "ouvidos" alone never gives the answer away.
 */
export const IN39 = family(
  'IN39',
  'spot',
  (input) => {
    const { state } = input;
    const said = pickNew(state, ENHARMONIC_GROUPS.flat(), (c) => `IN39:${classKey(c)}`);
    const heard = (interval: IntervalClass, proves: boolean): IntervalClaim => ({
      type: 'heard',
      semitones: classSemitones(interval),
      interval,
      proves,
    });
    const other = one(
      state,
      ENHARMONIC_GROUPS.flat().filter((c) => classSemitones(c) !== classSemitones(said)),
    );
    const [a, b] = ENHARMONIC_GROUPS.find((g) => g.some((c) => classKey(c) === classKey(said)))!;
    return spot(input, 'wrongInference', card(heard(said, true)), [
      card(heard(other, false)),
      classCard(drawPair(state, { interval: a })),
      classCard(drawPair(state, { interval: b })),
    ]);
  },
  4,
);

/** IN42: four spellings with their classes, one called by the class of its twin of the same sound. */
export const IN42 = family(
  'IN42',
  'spot',
  (input) => {
    const { state } = input;
    for (let tries = 0; tries < 60; tries++) {
      const right = nextClass(state, 'IN42', ALTERED_QUALITIES);
      const twins = otherSpellings(right);
      const pair = findPair(state, { interval: right, notes: anyName });
      if (!pair || twins.length === 0) continue;
      const others: Pair[] = [];
      for (let more = 0; more < 40 && others.length < 3; more++) {
        const next = findPair(state, { interval: one(state, SIMPLE_CLASSES.slice(1)) });
        if (next && !others.some((o) => pairName(o) === pairName(next))) others.push(next);
      }
      if (others.length < 3) continue;
      return spot(
        input,
        'wrongClass',
        classCard(pair, one(state, twins)),
        others.map((o) => classCard(o)),
      );
    }
    throw new Error('IN42: no cards');
  },
  4,
);

// ---- T10.10, between the notes of a scale shown

/** IN73: two notes of a scale shown, both inside it. */
export const IN73 = family(
  'IN73',
  'lightning',
  (input) => {
    const r = relation(input, 'IN73', (x) => !leavesTonic(x) && x.interval.number < 8);
    return classQuestion(input, 'inScale', r.interval, SIMPLE_CLASSES, { visual: scaleVisual(r) });
  },
  4,
);

/** IN74: from the tonic to any degree of a scale shown. */
export const IN74 = family(
  'IN74',
  'lightning',
  (input) => {
    const r = relation(input, 'IN74', leavesTonic);
    return classQuestion(input, 'fromTonic', r.interval, NATURAL_QUALITIES, {
      visual: scaleVisual(r),
      degree: degreeAt(r.to),
    });
  },
  4,
);

/** The relations IN75 writes (`t10-build.ts`): from a degree to another, both on the scale. */
export const scaleRelation = relation;
