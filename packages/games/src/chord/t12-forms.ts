/**
 * T12.7: the four qualities side by side: named, changed into one another, written in the ways other
 * materials write them, and written on the staff of both clefs.
 */
import {
  type ChordMark,
  isAmbiguousMark,
  type Note,
  noteToText,
  OTHER_MARKS,
  parseNote,
  sameNote,
  signOfAccidental,
  STACKED_THIRDS,
  type Triad,
  TRIAD_PARTS,
  TRIAD_QUALITIES,
  type TriadPart,
  type TriadQuality,
  triadSemitones,
  type PitchedNote,
} from '@clube/theory';
import { evenly, leastUsed, one, pickNew } from '../drawing';
import type { PlaceQuestion } from '../keyboard/questions';
import { shuffle } from '../random';
import { bankItem, scaleSequence, SPELLING_BANK } from '../scale/scale-sequence';
import type { Family } from '../v2/rounds';
import type { ChordClaim, ChordOption, ChordSymbol, ChordVisual, ChordWord, SymbolContext } from './questions';
import { card, choice, family, lightning, partOf, QUALITY_WORDS, spot, word } from './t12-common';
import { buildOnKeys, named } from './t12-qualities';
import {
  alteredBy,
  canonical,
  clefFor,
  distinct,
  highestStep,
  firstOf,
  listed,
  nameOfNote,
  namesOrStaff,
  nearNames,
  nextTriad,
  ofQuality,
  onStaff,
  type Pool,
  respelled,
  respelledAt,
  sibling,
  siblings,
  stepOn,
  symbolOf,
  triadKey,
  written,
} from './triads';

const symbolVisual = (symbol: ChordSymbol): ChordVisual => ({ type: 'symbol', symbol });

// ---- N1: the four qualities

/**
 * TR37: the quality of a triad by its names or on the staff. `asNames`: the triads that may come by
 * their names (the four of the card come only on the staff).
 */
export const TR37 = (pool: Pool, asNames: (t: Triad) => boolean = () => true): Family =>
  family(
    'TR37',
    'lightning',
    (input) => {
      const { state, want } = input;
      const triad = nextTriad(state, 'TR37', ofQuality(pool, TRIAD_QUALITIES[want]!));
      const clef = clefFor(state, 'TR37');
      const visual: ChordVisual = asNames(triad)
        ? namesOrStaff(state, 'TR37', triad)
        : { type: 'staff', clef, notes: written(state, clef, triad) };
      return lightning(input, 'quality', QUALITY_WORDS, want, { visual });
    },
    4,
    true,
  );

/** Four triads on different roots, of different qualities as far as they go; `first` among them. */
function fourTriads(state: Parameters<Family['draw']>[0]['state'], pool: Pool, first: Triad): Triad[] {
  const chosen = [first];
  for (const quality of shuffle(
    state.random,
    TRIAD_QUALITIES.filter((q) => q !== first.quality),
  )) {
    chosen.push(
      one(
        state,
        ofQuality(pool, quality).filter((t) => !chosen.some((c) => sameNote(c.root, t.root))),
      ),
    );
  }
  return chosen;
}

/** TR38: four triads by their names and their symbols: the one with the symbol of another quality. */
export const TR38 = (pool: Pool): Family =>
  family(
    'TR38',
    'spot',
    (input) => {
      const { state } = input;
      const [wrong, ...right] = fourTriads(state, pool, nextTriad(state, 'TR38', pool));
      const labelled = (triad: Triad, label: Triad) =>
        card({ type: 'names', notes: listed(triad) }, { type: 'symbol', symbol: canonical(label) });
      return spot(
        input,
        'wrongLabel',
        labelled(wrong!, one(state, siblings(wrong!))),
        right.map((t) => labelled(t, t)),
      );
    },
    4,
  );

export const thirdsOption = (quality: TriadQuality): ChordOption => ({
  kind: 'thirds',
  semitones: STACKED_THIRDS[quality],
});

/** TR39: the two thirds of a symbol, from the root up. */
export const TR39 = (pool: Pool): Family =>
  family(
    'TR39',
    'lightning',
    (input) => {
      const { state, want } = input;
      const triad = nextTriad(state, 'TR39', ofQuality(pool, TRIAD_QUALITIES[want]!));
      return lightning(input, 'thirdsOfSymbol', TRIAD_QUALITIES.map(thirdsOption), want, {
        visual: symbolVisual(canonical(triad)),
      });
    },
    4,
    true,
  );

// ---- N2: from one quality to another

/** TR40: a triad already written to change into the one of the symbol; any of the two notes may stay. */
export const TR40 = (pool: Pool): Family =>
  family('TR40', 'sequence', ({ state }) => {
    const from = nextTriad(
      state,
      'TR40',
      pool.filter((t) => siblings(t).length > 0),
    );
    const quality = leastUsed(
      state,
      'TR40',
      'to',
      siblings(from).map((t) => t.quality),
    );
    const to = sibling(from, quality)!;
    const [root, third, fifth] = listed(from);
    const [, newThird, newFifth] = listed(to);
    return scaleSequence(
      state,
      {
        ask: 'changeTriad',
        direction: 'up',
        chord: canonical(to),
        slots: [{ kind: 'name', note: root! }, null, null],
        bank: SPELLING_BANK,
        reusable: true,
        spelling: true,
        filled: [third!, fifth!].map((n) => SPELLING_BANK.indexOf(bankItem(n))),
      },
      [bankItem(newThird!), bankItem(newFifth!)],
    );
  });

/** The four changes of one note, in the order of the screen, with the qualities each one joins. */
export const OPERATIONS = [
  { word: 'lowerThird', from: ['major'], to: ['minor'] },
  { word: 'raiseThird', from: ['minor'], to: ['major'] },
  { word: 'lowerFifth', from: ['minor', 'aug'], to: ['dim', 'major'] },
  { word: 'raiseFifth', from: ['major', 'dim'], to: ['aug', 'minor'] },
] as const satisfies readonly {
  readonly word: ChordWord;
  readonly from: readonly TriadQuality[];
  readonly to: readonly TriadQuality[];
}[];

/** TR41: what to do to go from a symbol to another: one note, a semitone. */
export const TR41 = (pool: Pool): Family =>
  family(
    'TR41',
    'lightning',
    (input) => {
      const { state, want } = input;
      const operation = OPERATIONS[want]!;
      const at = evenly(
        state,
        `TR41:${want}`,
        operation.from.map((_, i) => i),
      );
      const [quality, target] = [operation.from[at]!, operation.to[at]!];
      const from = nextTriad(
        state,
        'TR41',
        ofQuality(pool, quality).filter((t) => sibling(t, target)),
      );
      return lightning(
        input,
        'operation',
        OPERATIONS.map((o) => word(o.word)),
        want,
        {
          visual: { type: 'change', from: canonical(from), to: canonical(sibling(from, target)!) },
        },
      );
    },
    4,
    true,
  );

/** TR42: how the third or the fifth of a symbol is written, among names of the same key. */
export const TR42 = (pool: Pool): Family =>
  family(
    'TR42',
    'lightning',
    (input) => {
      const { state } = input;
      const parts = pool.flatMap((triad) =>
        ([1, 2] as const).filter((at) => respelled(listed(triad)[at]!)).map((at) => ({ triad, at })),
      );
      const part: TriadPart = evenly(state, 'TR42:part', ['third', 'fifth', 'fifth'] as const);
      const fitting = parts.filter((p) => TRIAD_PARTS[p.at] === part).map((p) => p.triad);
      const triad = nextTriad(state, 'TR42', fitting);
      const right = listed(triad)[TRIAD_PARTS.indexOf(part)]!;
      return choice(
        input,
        'spellPart',
        { kind: 'name', name: nameOfNote(right.note) },
        nearNames(state, right, 3).map((name) => ({ kind: 'name', name })),
        { visual: symbolVisual(canonical(triad)), part },
      );
    },
    4,
  );

// ---- N3: the symbols of other materials

/** What the material says when a symbol with `°` or `dim` is on the screen. */
const contextOf = (marks: readonly ChordMark[]): { readonly context?: SymbolContext } =>
  marks.some(isAmbiguousMark) ? { context: 'threeNotes' } : {};

/** The symbols solved on the card of a level: a root and a mark ("G:min"). */
export type SolvedSymbols = readonly string[];
const marksFor = (triad: Triad, solved: SolvedSymbols): ChordMark[] =>
  OTHER_MARKS[triad.quality].filter((mark) => !solved.includes(`${noteToText(triad.root)}:${mark}`));

/** TR70: three symbols of other materials on one root, and the ones the trail writes. */
export const TR70 = (pool: Pool, solved: SolvedSymbols): Family =>
  family('TR70', 'pairs', ({ state }) => {
    const root = parseNote(leastUsed(state, 'TR70', 'root', [...new Set(pool.map((t) => noteToText(t.root)))]));
    const there = pool.filter((t) => sameNote(t.root, root));
    const missing = TRIAD_QUALITIES.filter((q) => there.filter((t) => t.quality !== q).length === 3);
    const left = leastUsed(state, 'TR70', 'missing', missing);
    const triads = shuffle(
      state.random,
      there.filter((t) => t.quality !== left),
    );
    const minor = triads.some((t) => t.quality === 'minor');
    const marks = triads.map((t) => {
      // M beside a minor chord would be read as its m
      const fitting = marksFor(t, solved).filter((m) => !(minor && m === 'capitalM'));
      return leastUsed(state, 'TR70', 'mark', fitting);
    });
    const partners = shuffle(state.random, triads);
    return {
      kind: 'keyPairs',
      index: state.index,
      ask: 'sameChord',
      left: marks.map((mark) => ({ kind: 'symbol', symbol: symbolOf({ root, mark }) })),
      right: partners.map((t) => ({ kind: 'symbol', symbol: canonical(t) })),
      ...contextOf(marks),
      matches: triads.map((t) => partners.indexOf(t)),
    };
  });

/** The marks of TR71 that stand for a triad whatever the material (maj and M are not asked here). */
const PLAIN_MARKS = ['min', 'minus', 'aug', 'plus'] as const satisfies readonly ChordMark[];
const IS_WORD = { major: 'isMajor', minor: 'isMinor', dim: 'isDim', aug: 'isAug' } as const satisfies Record<
  TriadQuality,
  ChordWord
>;

/**
 * TR71: what a symbol tells. `°` and `dim` with the note of the material are the diminished triad; without
 * it, that or a chord of four notes; the other marks need no note. "Pode ser..." is always there.
 */
export const TR71 = (pool: Pool, solved: SolvedSymbols): Family =>
  family(
    'TR71',
    'lightning',
    (input) => {
      const { state } = input;
      const which = evenly(state, 'TR71:case', ['told', 'untold', 'plain'] as const);
      const marks: readonly ChordMark[] = which === 'plain' ? PLAIN_MARKS : OTHER_MARKS.dim;
      const eligible = pool.flatMap((t) =>
        marksFor(t, solved)
          .filter((m) => marks.includes(m))
          .map((mark) => ({ t, mark })),
      );
      const mark = leastUsed(state, 'TR71', 'mark', [...new Set(eligible.map((e) => e.mark))]);
      const triad = nextTriad(
        state,
        'TR71',
        eligible.filter((e) => e.mark === mark).map((e) => e.t),
      );
      const is = IS_WORD[triad.quality];
      const otherQualities = Object.values(IS_WORD).filter((w) => w !== is);
      const [right, wrong]: readonly [ChordWord, readonly ChordWord[]] =
        which === 'untold'
          ? ['threeOrFour', ['alwaysThree', 'alwaysFour', one(state, otherQualities)]]
          : [
              is,
              [
                'threeOrFour',
                ...firstOf(state, 2, which === 'told' ? [...otherQualities, 'alwaysFour' as const] : otherQualities),
              ],
            ];
      return choice(input, 'whatItTells', word(right), wrong.map(word), {
        visual: symbolVisual(symbolOf({ root: triad.root, mark })),
        context: which === 'told' ? 'threeNotes' : 'unexplained',
      });
    },
    4,
  );

/** Roots with a sign beside the letter, read alone: the sign is of the root, not of the fifth. */
const SIGNED_ROOTS = ['C#', 'F#', 'Bb', 'Eb'] as const;

/**
 * TR72: four symbols and what each one is: the root of a letter with its sign, two triads by their
 * names and one equality. The wrong one misses the sign, the root, the quality or the equality.
 * Never M, which would be read as the m of a minor card beside it: TR70 is the one that asks it.
 */
export const TR72 = (pool: Pool, solved: SolvedSymbols): Family =>
  family(
    'TR72',
    'spot',
    (input) => {
      const { state } = input;
      const mistake = evenly(state, 'TR72:mistake', ['sign', 'root', 'quality', 'equality'] as const);
      const signed: Note = parseNote(leastUsed(state, 'TR72', 'signed', SIGNED_ROOTS));
      const root = nameOfNote(signed);
      const readable = pool.filter((t) => marksFor(t, solved).length > 0);
      const first = nextTriad(state, 'TR72', readable);
      const others = shuffle(
        state.random,
        TRIAD_QUALITIES.filter((q) => q !== first.quality),
      ).slice(0, 2);
      const triads = [first];
      for (const quality of others)
        triads.push(
          one(
            state,
            ofQuality(readable, quality).filter((t) => !triads.some((c) => sameNote(c.root, t.root))),
          ),
        );
      const marks = triads.map((t) =>
        leastUsed(
          state,
          'TR72',
          'mark',
          marksFor(t, solved).filter((m) => m !== 'capitalM'),
        ),
      );
      const otherRoot = (t: Triad) =>
        one(
          state,
          pool.filter((o) => o.quality === t.quality && !sameNote(o.root, t.root)),
        );
      const otherQuality = (t: Triad) => one(state, siblings(t));
      const misread = { sign: undefined, root: 0, quality: 0, equality: 2 }[mistake];
      const cards = triads.map((t, i) => {
        const read = i !== misread ? t : mistake === 'root' ? otherRoot(t) : otherQuality(t);
        const claim: ChordClaim =
          i === 2 ? { type: 'sameAs', symbol: canonical(read) } : { type: 'triad', triad: named(read) };
        return card(symbolVisual(symbolOf({ root: t.root, mark: marks[i]! })), claim);
      });
      const signedCard = card(symbolVisual({ root, mark: 'major' }), {
        type: 'rootIs',
        name: mistake === 'sign' ? { letter: root.letter, sign: 'none' } : root,
      });
      const all = [...cards, signedCard];
      const wrong = all[misread ?? 3]!;
      return spot(
        input,
        'wrongReading',
        wrong,
        all.filter((c) => c !== wrong),
        contextOf(marks),
      );
    },
    4,
  );

/** TR73: the keys of a symbol of other materials: a diminished one, told, and an augmented one. */
export const TR73 = (pool: Pool, solved: SolvedSymbols): Family =>
  family('TR73', 'find', ({ state }) => {
    const quality = evenly(state, 'TR73:quality', ['dim', 'aug'] as const);
    const triad = nextTriad(
      state,
      'TR73',
      ofQuality(pool, quality).filter((t) => marksFor(t, solved).length > 0),
    );
    const mark = leastUsed(state, 'TR73', 'mark', marksFor(triad, solved));
    return buildOnKeys({ state }, 'TR73', triad, mark, contextOf([mark]).context);
  });

// ---- N4: written on the staff

/** TR43: the third and the fifth of a symbol above its root, on the same column. */
export const TR43 = (pool: Pool): Family =>
  family('TR43', 'place', ({ state }): PlaceQuestion => {
    const clef = clefFor(state, 'TR43');
    const quality = evenly(state, 'TR43:quality', TRIAD_QUALITIES);
    const triad = nextTriad(state, 'TR43', ofQuality(pool, quality));
    const [root, ...upper] = written(state, clef, triad);
    const step = stepOn(root!, clef);
    return {
      kind: 'place',
      index: state.index,
      clefSign: clef,
      prompt: { type: 'chord', symbol: canonical(triad) },
      // no note is on the staff but the root: the two others come when they are placed
      start: step,
      minStep: step + 1,
      maxStep: Math.min(step + 7, highestStep(clef)),
      targets: upper.map((n) => stepOn(n, clef)),
      signs: true,
      context: { step, sign: signOfAccidental(root!.note.accidental) },
      targetSigns: upper.map((n) => signOfAccidental(n.note.accidental)),
    };
  });

/** TR44: the staff of a symbol, among others on the same places or nearly. */
export const TR44 = (pool: Pool): Family =>
  family(
    'TR44',
    'lightning',
    (input) => {
      const { state } = input;
      const clef = clefFor(state, 'TR44');
      const triad = nextTriad(state, 'TR44', pool);
      const right = written(state, clef, triad);
      const others = [1, 2].flatMap((at) => alteredBy(right, at));
      const near = others.filter((notes) =>
        siblings(triad).some((s) => notes.every((n, i) => sameNote(n.note, partOf(s, TRIAD_PARTS[i]!)))),
      );
      const otherRoot = alteredBy(right, 0);
      const respelledOnes = [1, 2].flatMap((at) => respelledAt(right, at));
      const groups = [near, [...otherRoot, ...respelledOnes], others].map((g) =>
        distinct(right, g).filter((notes) => notes.every((n) => onStaff(n, clef))),
      );
      const wrong = distinct(
        right,
        groups.flatMap((g) => shuffle(state.random, g)),
      ).slice(0, 3);
      const staff = (notes: typeof right): ChordOption => ({ kind: 'staff', clef, notes });
      return choice(input, 'staffOfSymbol', staff(right), wrong.map(staff), {
        visual: symbolVisual(canonical(triad)),
      });
    },
    4,
  );

/** TR45: four symbols on the staff: the one with a note of another letter (the same key) or of another quality. */
export const TR45 = (pool: Pool): Family =>
  family(
    'TR45',
    'spot',
    (input) => {
      const { state } = input;
      const mistake = evenly(state, 'TR45:mistake', ['spelling', 'spelling', 'pitch'] as const);
      const clef = clefFor(state, 'TR45');
      const fits = (t: Triad) =>
        mistake === 'pitch' ? siblings(t).length > 0 : [1, 2].some((at) => respelledAt(listed(t), at).length > 0);
      const triads = fourTriads(state, pool, nextTriad(state, 'TR45', pool.filter(fits)));
      /** What the wrong card may show for a triad written right: still on the staff, like the others. */
      const mistaken = (t: Triad, right: readonly PitchedNote[]) =>
        (mistake === 'pitch'
          ? [1, 2]
              .flatMap((at) => alteredBy(right, at))
              .filter((notes) =>
                siblings(t).some((s) => notes.every((n, k) => sameNote(n.note, partOf(s, TRIAD_PARTS[k]!)))),
              )
          : [1, 2].flatMap((at) => respelledAt(right, at))
        ).filter((notes) => notes.every((n) => onStaff(n, clef)));
      const cards = triads.map((t, i) => {
        const wrong = i === 0;
        const right = written(state, clef, t, 0, 'closed', (notes) => !wrong || mistaken(t, notes).length > 0);
        const notes = wrong
          ? pickNew(state, mistaken(t, right), (m) => `TR45:${triadKey(t)}:${m.map((n) => n.note.letter).join('')}`)
          : right;
        return card({ type: 'staff', clef, notes }, { type: 'symbol', symbol: canonical(t) });
      });
      return spot(input, 'wrongStaff', cards[0]!, cards.slice(1));
    },
    4,
  );

/** The semitones of each quality above the root, for the drawings of the keyboard. */
export const keysAbove = (root: number, quality: TriadQuality): number[] => [
  root,
  ...triadSemitones(quality).map((s) => root + s),
];
