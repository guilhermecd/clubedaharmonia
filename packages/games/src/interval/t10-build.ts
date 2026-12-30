/**
 * T10 · building an interval: keys tapped, notes written, names counted and pairs linked (IN08, IN12,
 * IN14, IN21, IN22, IN24, IN30, IN33, IN35, IN41, IN43–IN51), and the inversion (T10.8, IN52–IN57)
 * (sheet `docs/trilha/T10-intervalos/FICHA.md`).
 *
 * - On the keyboard the key counts, never a spelling: no partial, a key in the other octave is ✗.
 * - On the staff the place and the sign count (`gradeSpelledPlace`): ✓ both; ~ the place with another
 *   sign, the name in another octave, or another spelling of the same key; ✗ the rest.
 */
import {
  areEnharmonicPitches,
  arrivalOf,
  classSemitones,
  type Clef,
  diatonicShift,
  type IntervalClass,
  type IntervalDirection,
  invertClass,
  isIntervalClass,
  midiOf,
  type PitchedNote,
  writableAndPlayable,
  signOfAccidental,
  SIMPLE_CLASSES,
  simpleSpellings,
  WRITTEN_RANGE,
  writtenDirection,
} from '@clube/theory';
import { evenly, half, one, pickNew, placed } from '../drawing';
import { keysView } from '../keyboard/windows';
import type { FindPrompt, FindQuestion, PlacePrompt, PlaceQuestion } from '../keyboard/questions';
import type { KeyCard, KeyPairsAsk, KeyPairsQuestion } from '../keysig/questions';
import { nameKey, nameOf } from '../pitch/names';
import type { NoteName } from '../pitch/questions';
import { shuffle } from '../random';
import type { ScaleItem, ScaleSequenceQuestion } from '../scale/questions';
import { scaleName, scaleRun } from '../scale/scales';
import type { Family, FamilyDraw } from '../v2/rounds';
import { classKey, type IntervalOption } from './questions';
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
  family,
  findPair,
  lightning,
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
  stepOn,
  usual,
  valuesAt,
} from './t10-common';
import { scaleRelation, widened } from './t10-read';

// ---- counting the names (Monte a sequência)

/** IN08: the names from one note to another, 3 or 4 in all, the first given; a bank with one too many. */
export const IN08 = family('IN08', 'sequence', (input): ScaleSequenceQuestion => {
  const { state } = input;
  const count = evenly(state, 'T10:IN08', [3, 4]);
  const direction = evenly(state, 'T10:IN08:way', ['up', 'down'] as const);
  const step = direction === 'up' ? 1 : -1;
  const pair = drawPair(state, {
    interval: one(state, count === 3 ? classes('3m', '3M') : classes('4J', '4A')),
    notes: natural,
    direction,
  });
  const [from, to] = byName(pair);
  const names = Array.from({ length: count + 1 }, (_, i): ScaleItem => ({
    kind: 'name',
    note: diatonicShift(from, step * i),
  }));
  const rights = names.slice(1, count);
  const bank = shuffle(state.random, names.slice(1));
  return {
    kind: 'scaleSequence',
    index: state.index,
    ask: 'countNames',
    direction,
    slots: [names[0]!, ...rights.map(() => null)],
    bank,
    reusable: false,
    pair: [from, to],
    answer: rights.map((item) => bank.indexOf(item)),
  };
});

// ---- Ache no instrumento

/** The keys the building families use: the sounds of T10 (Dó3 to Sol5). */
const heardRange = (n: PitchedNote) => midiOf(n) >= 48 && midiOf(n) <= 79;

const find = (input: FamilyDraw, from: number, to: number, prompt: FindPrompt): FindQuestion => ({
  kind: 'find',
  index: input.state.index,
  keyboard: keysView(input.state, [from, to], [from]),
  prompt,
  taps: 1,
  targets: [to],
  // chosen in silence, then "Pronto" (sheet: "Escolher e confirmar")
  confirm: true,
});

/** IN14: a number of semitones up or down from a named, lit key. */
export const IN14 = family('IN14', 'find', (input) => {
  const { state } = input;
  const value = pickNew(
    state,
    Array.from({ length: 12 }, (_, i) => i + 1),
    (v) => `IN14:${v}`,
  );
  const direction = evenly(state, 'T10:IN14:way', ['up', 'down'] as const);
  const way = direction === 'up' ? 1 : -1;
  const starts = Array.from({ length: 32 }, (_, i) => 48 + i).filter(
    (m) => m + way * value >= 48 && m + way * value <= 79,
  );
  const start = pickNew(state, starts, (m) => `IN14:from:${m % 12}`);
  const from = one(state, simpleSpellings(start).filter(usual));
  return find(input, start, start + way * value, { type: 'semitones', from, value, direction });
});

/** The class of a building question: two natural qualities for each augmented or diminished one. */
function taughtClass({ state }: FamilyDraw, id: string, without: readonly string[]): IntervalClass {
  const pool = evenly(state, `T10:${id}:kind`, [NATURAL_QUALITIES, NATURAL_QUALITIES, ALTERED_QUALITIES]);
  const out = without.map((t) => classKey(cls(t)));
  const fitting = pool.filter((c) => !out.includes(classKey(c)));
  return nextClass(state, `${id}:${pool === ALTERED_QUALITIES}`, fitting);
}

/** A key a class away from a named, lit key. */
function findInterval(input: FamilyDraw, interval: IntervalClass, direction: IntervalDirection): FindQuestion {
  const pair = drawPair(input.state, {
    interval,
    direction,
    accept: (p) => heardRange(p.from) && heardRange(p.to),
  });
  return find(input, midiOf(pair.from), midiOf(pair.to), {
    type: 'interval',
    from: pair.from,
    interval,
    ...(classKey(interval) === classKey(cls('1J')) ? {} : { direction }),
  });
}

/** IN22: a perfect interval, both ways (the unison: the lit key itself). */
export const IN22 = family('IN22', 'find', (input) =>
  findInterval(
    input,
    nextClass(input.state, 'IN22', PERFECT_CLASSES),
    evenly(input.state, 'T10:IN22:way', ['up', 'down'] as const),
  ),
);

/** IN43 (up) and IN44 (down): any class taught with 1 to 12 semitones. */
const findClass = (id: string, direction: IntervalDirection) =>
  family(id, 'find', (input) => findInterval(input, taughtClass(input, id, ['1J', '2d']), direction));
export const IN43 = findClass('IN43', 'up');
export const IN44 = findClass('IN44', 'down');

/** IN45: what to play for a class: how many semitones and which way. */
export const IN45 = family(
  'IN45',
  'lightning',
  (input) => {
    const { state, want } = input;
    const interval = taughtClass(input, 'IN45', ['1J', '2d']);
    const pair = drawPair(state, { interval });
    const direction = writtenDirection(pair.from, pair.to) ?? 'up';
    const s = classSemitones(interval);
    const way = (semitones: number, to: IntervalDirection): IntervalOption => ({
      kind: 'way',
      semitones,
      direction: to,
    });
    const other = direction === 'up' ? 'down' : 'up';
    // one semitone off to each side (two to the same side at the ends)
    const off = s === 1 ? [2, 3] : s === 12 ? [11, 10] : [s - 1, s + 1];
    const wrong = [way(s, other), ...off.map((v) => way(v, direction))];
    return lightning(input, 'distanceToPlay', placed(state, want, way(s, direction), wrong), want, {
      visual: { type: 'order', from: byName(pair)[0], interval, direction },
    });
  },
  4,
);

// ---- Ponha na pauta

/** The places the note goes to: an octave to each side of the fixed one, on the staff of T10. */
function reach(clef: Clef, fixed: number): { minStep: number; maxStep: number } {
  const low = stepOn(WRITTEN_RANGE[clef].low, clef);
  const high = stepOn(WRITTEN_RANGE[clef].high, clef);
  return { minStep: Math.max(low, fixed - 7), maxStep: Math.min(high, fixed + 7) };
}

/** A note to write from a fixed one, its sign chosen apart; it never starts on the right place. */
function place(
  { state }: FamilyDraw,
  clef: Clef,
  fixed: PitchedNote,
  target: PitchedNote,
  prompt: PlacePrompt,
  start?: number,
): PlaceQuestion {
  const context = stepOn(fixed, clef);
  const right = stepOn(target, clef);
  const { minStep, maxStep } = reach(clef, context);
  const free: number[] = [];
  for (let s = minStep; s <= maxStep; s++) if (s !== right && Math.abs(s - context) <= 4) free.push(s);
  return {
    kind: 'place',
    index: state.index,
    clefSign: clef,
    prompt,
    start: start ?? one(state, free),
    minStep,
    maxStep,
    targets: [right],
    signs: true,
    context: { step: context, sign: signOfAccidental(fixed.note.accidental) },
    targetSign: signOfAccidental(target.note.accidental),
  };
}

/** "A partir do Fá, escreva uma 3ª menor acima". */
function placeInterval(
  input: FamilyDraw,
  interval: IntervalClass,
  direction: IntervalDirection,
  notes: NoteRule = usual,
): PlaceQuestion {
  const pair = drawPair(input.state, { interval, direction, notes });
  return place(input, pair.clef, pair.from, pair.to, {
    type: 'interval',
    from: pair.from,
    interval,
    ...(classKey(interval) === classKey(cls('1J')) ? {} : { direction }),
  });
}

/** IN12: the place of a number, both notes without a sign. */
export const IN12 = family('IN12', 'place', (input) => {
  const { state } = input;
  const number = evenly(state, 'T10:IN12', [2, 3, 4, 5, 6, 7, 8]);
  const direction = evenly(state, 'T10:IN12:way', ['up', 'down'] as const);
  // any class of the number between two natural notes
  const pool = SIMPLE_CLASSES.filter((c) => c.number === number);
  for (let tries = 0; tries < 60; tries++) {
    const pair = findPair(state, { interval: one(state, pool), direction, notes: natural });
    if (pair)
      return place(input, pair.clef, pair.from, pair.to, { type: 'number', from: pair.from, number, direction });
  }
  throw new Error('IN12: no pair');
});

const ways = (input: FamilyDraw, id: string) => evenly(input.state, `T10:${id}:way`, ['up', 'down'] as const);

/** IN24: a perfect interval written, on both clefs. */
export const IN24 = family('IN24', 'place', (input) =>
  placeInterval(input, nextClass(input.state, 'IN24', PERFECT_CLASSES), ways(input, 'IN24')),
);

/** IN33: any perfect, major or minor interval written (the unison came in IN24). */
export const IN33 = family('IN33', 'place', (input) =>
  placeInterval(input, nextClass(input.state, 'IN33', NATURAL_QUALITIES.slice(1)), ways(input, 'IN33')),
);

/** IN41: an augmented or diminished interval written going down; Si♯, Mi♯, Dó♭ and Fá♭ are answers too. */
export const IN41 = family('IN41', 'place', (input) =>
  placeInterval(
    input,
    nextClass(
      input.state,
      'IN41',
      ALTERED_QUALITIES.filter((c) => classKey(c) !== classKey(cls('2d'))),
    ),
    'down',
    anyName,
  ),
);

/** IN46 (up) and IN47 (down): every class taught, the ones of 1 to 12 semitones. */
const placeClass = (id: string, direction: IntervalDirection) =>
  family(id, 'place', (input) => placeInterval(input, taughtClass(input, id, ['1J', '2d']), direction));
export const IN46 = placeClass('IN46', 'up');
export const IN47 = placeClass('IN47', 'down');

/** A pair and the class one semitone away with the same number: only the sign of the arrival changes. */
function change(input: FamilyDraw, id: string, wanted: readonly IntervalClass[]): PlaceQuestion {
  const { state } = input;
  for (let tries = 0; tries < 80; tries++) {
    const interval = nextClass(state, id, wanted);
    const before = [widened(interval, -1), widened(interval, 1)].filter(
      (c): c is IntervalClass => c !== undefined && NATURAL_QUALITIES.some((n) => classKey(n) === classKey(c)),
    );
    if (before.length === 0) continue;
    const pair = findPair(state, { interval: one(state, before) });
    if (!pair) continue;
    const target = arrivalOf(pair.from, interval, writtenDirection(pair.from, pair.to) ?? 'up');
    if (!target || !writableAndPlayable(target, pair.clef)) continue;
    return place(
      input,
      pair.clef,
      pair.from,
      target,
      { type: 'change', from: pair.from, to: pair.to, interval },
      stepOn(pair.to, pair.clef),
    );
  }
  throw new Error(`${id}: no change fits`);
}

/** IN35: a perfect, major or minor interval made augmented or diminished. */
export const IN35 = family('IN35', 'place', (input) => change(input, 'IN35', ALTERED_QUALITIES));
/** IN49: the quality changed, the number kept: among every class. */
export const IN49 = family('IN49', 'place', (input) => change(input, 'IN49', SIMPLE_CLASSES));

/** IN54: one note of the pair moved an octave: the low one up or the high one down. */
export const IN54 = family('IN54', 'place', (input) => {
  const { state } = input;
  const direction = evenly(state, 'T10:IN54', ['up', 'down'] as const);
  for (let tries = 0; tries < 60; tries++) {
    const pair = findPair(state, {
      interval: nextClass(state, 'IN54', INVERTIBLE),
      direction: 'up',
      accept: (p) => writableAndPlayable(octaveAway(direction === 'up' ? p.from : p.to, direction), p.clef),
    });
    if (!pair) continue;
    const [kept, moved] = direction === 'up' ? [pair.to, pair.from] : [pair.from, pair.to];
    return place(
      input,
      pair.clef,
      kept,
      octaveAway(moved, direction),
      { type: 'invert', kept, moved, direction },
      stepOn(moved, pair.clef),
    );
  }
  throw new Error('IN54: no pair');
});

/** IN75: an interval written from a note of a scale shown, the arrival in the scale. */
export const IN75 = family('IN75', 'place', (input) => {
  const { state } = input;
  const r = scaleRelation(input, 'IN75', (x) => x.interval.number < 8);
  const direction = r.to > r.from ? 'up' : 'down';
  const from = nameOf(scaleRun(r.id)[r.from]!);
  const pair = drawPair(state, {
    interval: r.interval,
    direction,
    notes: anyName,
    accept: (p) => nameKey(nameOf(p.from)) === nameKey(from),
  });
  return place(input, pair.clef, pair.from, pair.to, {
    type: 'interval',
    from: pair.from,
    interval: r.interval,
    direction,
    scale: scaleName(r.id),
  });
});

// ---- Ache o erro and Relâmpago about what is written

const askedCard = (pair: Pair, interval: IntervalClass) => card({ type: 'asked', interval }, namesVisual(pair));

/** The same key as the arrival written with another letter, from the same start, never crossing it. */
function respelled(pair: Pair): { to: PitchedNote; interval: IntervalClass }[] {
  return SIMPLE_CLASSES.flatMap((interval) => {
    if (classSemitones(interval) !== classSemitones(classOfPair(pair))) return [];
    const to = arrivalOf(pair.from, interval, writtenDirection(pair.from, pair.to) ?? 'up');
    return to && areEnharmonicPitches(to, pair.to) && to.note.letter !== pair.to.note.letter ? [{ to, interval }] : [];
  });
}

/** Four requests and what was written for each; one has the right key and the wrong name. */
const wrongRequest = (id: string, ask: 'wrongSpelling' | 'wrongCorrection', pool: readonly IntervalClass[]) =>
  family(
    id,
    'spot',
    (input) => {
      const { state } = input;
      for (let tries = 0; tries < 60; tries++) {
        const asked = nextClass(state, id, pool);
        const pair = findPair(state, { interval: asked });
        const [other] = pair ? shuffle(state.random, respelled(pair)) : [];
        if (!pair || !other) continue;
        const right: Pair[] = [];
        for (let more = 0; more < 40 && right.length < 3; more++) {
          const next = findPair(state, { interval: one(state, pool) });
          if (next && !right.some((r) => pairName(r) === pairName(next))) right.push(next);
        }
        if (right.length < 3) continue;
        return spot(
          input,
          ask,
          askedCard({ ...pair, to: other.to }, asked),
          right.map((r) => askedCard(r, classOfPair(r))),
        );
      }
      throw new Error(`${id}: no cards`);
    },
    4,
  );

/** IN48: the thirds, sixths and their neighbours, as someone wrote them. */
export const IN48 = wrongRequest(
  'IN48',
  'wrongSpelling',
  NATURAL_QUALITIES.filter((c) => c.number > 1 && c.number < 8),
);
/** IN51: corrections, the augmented and diminished ones too. */
export const IN51 = wrongRequest('IN51', 'wrongCorrection', [
  ...NATURAL_QUALITIES.filter((c) => c.number > 1 && c.number < 8),
  ...classes('2A', '4A', '5d', '5A', '7d'),
]);

/** IN50: the arrival keeps its key and takes the name of another class. */
export const IN50 = family(
  'IN50',
  'lightning',
  (input) => {
    const { state, want } = input;
    for (let tries = 0; tries < 80; tries++) {
      const pair = findPair(state, { interval: nextClass(state, 'IN50', SIMPLE_CLASSES.slice(1)) });
      const [other] = pair ? shuffle(state.random, respelled(pair)) : [];
      if (!pair || !other) continue;
      const right = nameOf(other.to);
      const old = nameOf(pair.to);
      const signs = ['none', 'sharp', 'flat'] as const;
      // the right letter with the other signs, then the letter of the old name with another sign
      const wrong: NoteName[] = [
        ...signs.filter((sign) => sign !== right.sign).map((sign) => ({ letter: right.letter, sign })),
        ...shuffle(
          state.random,
          signs.filter((sign) => sign !== old.sign),
        ).map((sign) => ({ letter: old.letter, sign })),
      ].slice(0, 3);
      const option = (name: NoteName): IntervalOption => ({ kind: 'name', name });
      const shown = byName(pair);
      return lightning(input, 'respell', placed(state, want, right, wrong).map(option), want, {
        visual: { type: 'respell', pair: shown, interval: other.interval },
      });
    }
    throw new Error('IN50: no spelling');
  },
  4,
);

// ---- T10.8: the inversion

/** The classes whose inversion is a real exchange of two notes: seconds to sevenths, with usual names. */
const INVERTIBLE = NATURAL_QUALITIES.filter((c) => c.number > 1 && c.number < 8);

const octaveAway = (note: PitchedNote, direction: IntervalDirection): PitchedNote => ({
  ...note,
  octave: note.octave + (direction === 'up' ? 1 : -1),
});

/** IN52: the inversion among four pairs on the staff: the order alone or the octave of both do not invert. */
export const IN52 = family(
  'IN52',
  'lightning',
  (input) => {
    const { state, want } = input;
    const moves = evenly(state, 'T10:IN52', ['up', 'down'] as const);
    for (let tries = 0; tries < 60; tries++) {
      const pair = findPair(state, {
        interval: nextClass(state, 'IN52', INVERTIBLE),
        direction: 'up',
        accept: (p) =>
          writableAndPlayable(octaveAway(p.from, moves), p.clef) &&
          writableAndPlayable(octaveAway(p.to, moves), p.clef),
      });
      if (!pair) continue;
      const { from: low, to: high, clef } = pair;
      const option = (a: PitchedNote, b: PitchedNote): IntervalOption => ({ kind: 'pair', pair: [a, b], clef });
      // the low note above the high one, or the high note below the low one
      const right = moves === 'up' ? option(high, octaveAway(low, 'up')) : option(octaveAway(high, 'down'), low);
      const wrong = [option(high, low), option(low, high), option(octaveAway(low, moves), octaveAway(high, moves))];
      return lightning(input, 'whichInversion', placed(state, want, right, wrong), want, {
        visual: staffVisual(pair),
      });
    }
    throw new Error('IN52: no pair');
  },
  4,
);

/** IN53: the number of an inversion: both add up to nine. */
export const IN53 = family(
  'IN53',
  'lightning',
  (input) => {
    const right = pickNew(input.state, valuesAt(input.want, 1, 8), (n) => `IN53:${n}`);
    return lightning(
      input,
      'invertedNumber',
      rowAround(right, input.want).map((value) => ({ kind: 'number', value })),
      input.want,
      { visual: { type: 'number', value: 9 - right } },
    );
  },
  4,
);

/** IN55: the class of an inversion. */
export const IN55 = family(
  'IN55',
  'lightning',
  (input) => {
    const interval = nextClass(input.state, 'IN55', SIMPLE_CLASSES);
    return classQuestion(input, 'invertedClass', invertClass(interval), SIMPLE_CLASSES, {
      visual: { type: 'class', interval },
    });
  },
  4,
);

/** IN57: four inversions, one that keeps the quality it should exchange (or, perfect, the number). */
export const IN57 = family(
  'IN57',
  'spot',
  (input) => {
    const { state } = input;
    const inversion = (from: IntervalClass, to: IntervalClass) => card({ type: 'inversion', from, to });
    const wrongOf = (from: IntervalClass): IntervalClass | undefined => {
      const right = invertClass(from);
      const same = { number: right.number, quality: from.quality };
      if (from.quality === 'perfect') return from.number === 4 || from.number === 5 ? from : undefined;
      return isIntervalClass(same) && classSemitones(same) <= 12 ? same : undefined;
    };
    const wrong = nextClass(
      state,
      'IN57',
      SIMPLE_CLASSES.filter((c) => wrongOf(c)),
    );
    const others = shuffle(
      state.random,
      SIMPLE_CLASSES.filter((c) => classKey(c) !== classKey(wrong)),
    );
    // no two cards of the same exchange, seen from each side
    const right: IntervalClass[] = [];
    for (const c of others) {
      const taken = [wrong, ...right].flatMap((r) => [classKey(r), classKey(invertClass(r))]);
      if (right.length < 3 && !taken.includes(classKey(c))) right.push(c);
    }
    return spot(
      input,
      'wrongInversion',
      inversion(wrong, wrongOf(wrong)!),
      right.map((c) => inversion(c, invertClass(c))),
    );
  },
  4,
);

// ---- Pares

const linked = (
  { state }: FamilyDraw,
  ask: KeyPairsAsk,
  pairs: readonly (readonly [KeyCard, KeyCard])[],
): KeyPairsQuestion => {
  const left = shuffle(state.random, pairs);
  const right = shuffle(state.random, pairs);
  return {
    kind: 'keyPairs',
    index: state.index,
    ask,
    left: left.map(([a]) => a),
    right: right.map(([, b]) => b),
    matches: left.map((p) => right.indexOf(p)),
  };
};
const intervalCard = (interval: IntervalClass): KeyCard => ({ kind: 'interval', interval });

/** IN21 and IN30: three of four classes linked to their distances; the one left out turns. */
const classDistances = (id: string, pool: readonly IntervalClass[]): Family =>
  family(id, 'pairs', (input) => {
    const left = nextClass(input.state, id, pool);
    const three = pool.filter((c) => classKey(c) !== classKey(left));
    return linked(
      input,
      'classDistance',
      three.map((c) => [intervalCard(c), { kind: 'semitones', value: classSemitones(c) }] as const),
    );
  });
export const IN21 = classDistances('IN21', PERFECT_CLASSES);
export const IN30 = classDistances('IN30', classes('6m', '6M', '7m', '7M'));

/** IN56: three classes linked to their inversions, all six different. */
export const IN56 = family('IN56', 'pairs', (input) => {
  const { state } = input;
  const chosen: IntervalClass[] = [];
  const altered = half(state, 'T10:IN56') ? 2 : 1;
  const add = (pool: readonly IntervalClass[], until: number) => {
    while (chosen.length < until) {
      const next = nextClass(state, `IN56:${pool.length}`, pool);
      const taken = chosen.flatMap((c) => [classKey(c), classKey(invertClass(c))]);
      if (!taken.includes(classKey(next))) chosen.push(next);
    }
  };
  add(ALTERED_QUALITIES, altered);
  add(NATURAL_QUALITIES, 3);
  return linked(
    input,
    'inversions',
    chosen.map((c) => [intervalCard(c), intervalCard(invertClass(c))] as const),
  );
});
