/**
 * T3 · Pauta e clave de sol, version 2.0 (sheet
 * `docs/trilha/T3-pauta-e-clave-de-sol/revisao-v2.0/FICHA.md`, §4 to §7, and its
 * `CONFIGURACAO.yaml`): the families of questions and the recipe of each level. Built part by
 * part; the active version of T3 stays 1.0 (`staff/t3.ts`) until the owner switches it on.
 *
 * Rules of the sheet kept here:
 * - T3.1 (O01, O02): a staff without a clef shows places, not pitches: nothing sounds, not even
 *   after the answer (§3); lines and spaces counted from the bottom; 4 different places as
 *   options, mixing lines and spaces in LM;
 * - T3.2 (O03, O04): the treble clef is drawn, no name is asked; O03 only pairs 4 places apart
 *   or more, O04 neighbours, equal notes (only with "Igual" as the answer) and short paths of 3–4
 *   neighbour or repeated notes; CT keeps the order of the two sounds on a keyboard, the same
 *   keyboard in both options;
 * - T3.3 (O05): Fá4 to Si4, the 4 names Fá/Sol/Lá/Si as options; Sol4 picked out of two notes
 *   (no yes/no); the neighbour of a written note, both inside Fá4–Si4.
 *
 * Competencies (table approved by the owner on 18/12/2026): each family records only what its
 * questions demand, inside the ones the sheet allows for it (`possibleCompetencies`). O01–O04
 * are preparatory evidence (`preparatory`): their C08 never shows reading by itself.
 */
import {
  type Letter,
  type PitchedNote,
  diatonicIndex,
  diatonicShift,
  midiOf,
  parsePitchedNote,
  staffPosition,
  toScientificPitch,
} from '@clube/theory';
import { type DrawState, evenly, half, pickNew, pickVaried } from '../drawing';
import type {
  FindPrompt,
  FindQuestion,
  KeySequenceQuestion,
  KeyOrder,
  KeyboardView,
  Movement,
  Movement3,
  PlacePrompt,
  PlaceQuestion,
  SequenceQuestion,
  StaffAnswer,
  StaffQuestion,
  StaffTextQuestion,
} from '../keyboard/questions';
import { type Random, pick, shuffle } from '../random';
import { balancedPositions } from '../recipe';
import { type ListenOption, type ListenQuestion, type Sound } from '../listen/questions';
import { type Family, type LevelSpec, type V2Question, withEvidence } from '../v2/rounds';
import { drawNote, notesBetween, placeAnswer, staffText } from './t3';

/** The 9 places inside the staff, Mi4 (1st line) to Fá5 (5th line). */
const INSIDE = notesBetween('E4', 'F5');
const ON_LINES = INSIDE.filter((_, i) => i % 2 === 0);
const IN_SPACES = INSIDE.filter((_, i) => i % 2 === 1);
/** T3.3: Fá4 to Si4. */
const AROUND_SOL = notesBetween('F4', 'B4');
const SOL = parsePitchedNote('G4');

const NO_CLEF = { clef: false, silent: true } as const;
const steps = (a: PitchedNote, b: PitchedNote) => diatonicIndex(b) - diatonicIndex(a);
const sci = toScientificPitch;

// ---- competencies (sheet §5, "competências possíveis") and their evidence

/** What the sheet allows for each family (§5); a test reads them from `CONFIGURACAO.yaml`. */
export const T3_POSSIBLE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  LS: ['C08'],
  LI: ['C08'],
  ES: ['C08'],
  LM: ['C08'],
  PS: ['C08'],
  CP: ['C08', 'C01'],
  CT: ['C08', 'C01'],
  DR: ['C08', 'C02'],
  CI: ['C08', 'C01'],
  TR: ['C08', 'C02'],
  NM: ['C08', 'C06'],
  SG: ['C08'],
  VZ: ['C08', 'C06'],
  SP: ['C08', 'C06'],
  PN: ['C09'],
  SN: ['C08', 'C06', 'C02'],
  RG: ['C08', 'C07'],
  TK: ['C08', 'C07'],
  TG: ['C08', 'C07'],
  TA: ['C08', 'C07'],
  TC: ['C08', 'C07'],
  KP: ['C09', 'C07'],
  SK: ['C08', 'C07', 'C02'],
  AM: ['C08', 'C02'],
  AF: ['C08', 'C02', 'C01'],
  AX: ['C08', 'C02'],
  AR: ['C08', 'C01', 'C02'],
};

/**
 * The family with what the sheet allows for it and what its questions record (approved table).
 * Its right answers are balanced within the family: the sheet balances "por conjunto de opções
 * compatível" (§7), and two families with 2 options (Linha/Espaço, Nota 1/Nota 2) are two sets.
 */
const recording = (family: Family, evidence: readonly string[]): Family =>
  withEvidence(
    {
      ...family,
      possibleCompetencies: T3_POSSIBLE_COMPETENCIES[family.id] ?? [],
      ...(family.options
        ? {
            positions: (random: Random, n: number, round: number) =>
              balancedPositions(random, n, family.options!, round),
          }
        : {}),
    },
    evidence,
  );

/**
 * The competencies the matrix associates with each objective (matrix v0.7, §4: C08 O01–O14,
 * O01–O04 preparatory; C09 O06–O09 and O11; C01/C02 O03/O04 visual and O13/O14 by ear; C06
 * O05–O14 when a name or an order is asked; C07 O09–O12). Documentation for reports, never
 * recorded as evidence; the sheet itself gives no list per objective.
 */
export const T3_OBJECTIVE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  'T3-O01': ['C08'],
  'T3-O02': ['C08'],
  'T3-O03': ['C08', 'C01', 'C02'],
  'T3-O04': ['C08', 'C01', 'C02'],
  'T3-O05': ['C08', 'C06'],
  'T3-O06': ['C08', 'C06', 'C09'],
  'T3-O07': ['C08', 'C06', 'C09'],
  'T3-O08': ['C08', 'C06', 'C09'],
  'T3-O09': ['C08', 'C06', 'C09', 'C07'],
  'T3-O10': ['C08', 'C06', 'C07'],
  'T3-O11': ['C08', 'C06', 'C09', 'C07'],
  'T3-O12': ['C08', 'C06', 'C07'],
  'T3-O13': ['C08', 'C01', 'C02', 'C06'],
  'T3-O14': ['C08', 'C01', 'C02', 'C06'],
};

// ---- T3.1 Linhas e espaços (no clef, silent)

/** LS: "A nota está numa linha ou num espaço?" */
const LS: Family = {
  id: 'LS',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const note = drawNote(state, want === 0 ? ON_LINES : IN_SPACES);
    return staffText(state, 'lineOrSpace', [note], ['line', 'space'], want === 0 ? 'line' : 'space', NO_CLEF);
  },
};

/**
 * 4 of the places of `pool` in order from the bottom, the right one at `want`, the others drawn
 * from the whole pool (not only its neighbours). `mixed`: lines and spaces among the 4.
 */
function fourPlaces(state: DrawState, pool: readonly PitchedNote[], want: number, mixed: boolean) {
  const fits = pool.filter((_, r) => r >= want && pool.length - 1 - r >= 3 - want);
  for (let tries = 0; tries < 100; tries++) {
    const right = drawNote(state, fits);
    const r = pool.indexOf(right);
    const below = shuffle(state.random, pool.slice(0, r)).slice(0, want);
    const above = shuffle(state.random, pool.slice(r + 1)).slice(0, 3 - want);
    const shown = pool.filter((n) => n === right || below.includes(n) || above.includes(n));
    const kinds = new Set(shown.map((n) => placeAnswer(n).startsWith('line')));
    if (!mixed || kinds.size === 2) return { right, options: shown.map(placeAnswer) };
  }
  throw new Error('no 4 places mix lines and spaces');
}

/** LI: "Em que linha está a nota?", 4 of the 5 lines. */
const LI: Family = {
  id: 'LI',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const { right, options } = fourPlaces(state, ON_LINES, want, false);
    return staffText(state, 'whichLine', [right], options, placeAnswer(right), NO_CLEF);
  },
};

/** ES: "Em que espaço está a nota?", the 4 spaces. */
const ES: Family = {
  id: 'ES',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const note = IN_SPACES[want]!;
    return staffText(state, 'whichSpace', [note], IN_SPACES.map(placeAnswer), placeAnswer(note), NO_CLEF);
  },
};

/** LM: "Onde está a nota?", 4 of the 9 places, lines and spaces mixed. */
const LM: Family = {
  id: 'LM',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const { right, options } = fourPlaces(state, INSIDE, want, true);
    return staffText(state, 'whichPlace', [right], options, placeAnswer(right), NO_CLEF);
  },
};

/** PS: two notes in different places, "Qual está na 2ª linha?" O01 asks for lines; O02 for any place. */
function ps(pool: readonly PitchedNote[]): Family {
  return {
    id: 'PS',
    game: 'lightning',
    options: 2,
    draw: ({ state, want }) => {
      const right = drawNote(state, pool);
      const other = pick(
        state.random,
        INSIDE.filter((n) => Math.abs(steps(right, n)) >= 1 && Math.abs(steps(right, n)) <= 3),
      );
      const notes = want === 0 ? [right, other] : [other, right];
      return staffText(state, 'noteAt', notes, ['note1', 'note2'], want === 0 ? 'note1' : 'note2', {
        ...NO_CLEF,
        place: placeAnswer(right),
      });
    },
  };
}

// ---- T3.2 Mais agudo na pauta (treble clef, no names)

/** Every pair of places `min` to `max` apart, lower first. */
const pairsApart = (min: number, max: number, pool: readonly PitchedNote[] = INSIDE) =>
  pool.flatMap((low, i) => pool.slice(i + min, i + max + 1).map((high) => [low, high] as const));
/** O03: 4 places apart or more ("≥4 passos gráficos"). */
const FAR = pairsApart(4, 8);
/** O04: neighbours. */
const NEIGHBOURS = pairsApart(1, 1);

/** A pair of notes not yet shown in the round (with none left, any). */
const drawPair = (state: DrawState, pairs: readonly (readonly [PitchedNote, PitchedNote])[]) =>
  pickNew(state, pairs, ([a, b]) => `pair:${sci(a)}-${sci(b)}`);

/**
 * CP: two notes, "Qual nota é mais aguda?", "Qual nota é mais grave?" or "A Nota 2 é mais grave
 * ou mais aguda que a Nota 1?", evenly.
 */
function cp(pairs: readonly (readonly [PitchedNote, PitchedNote])[]): Family {
  return {
    id: 'CP',
    game: 'lightning',
    options: 2,
    draw: ({ state, want }) => {
      const [low, high] = drawPair(state, pairs);
      const ask = evenly(state, 'cp', ['higher', 'lower', 'compare'] as const);
      if (ask === 'compare') {
        // options "Mais grave", "Mais aguda": want 0 is a lower Nota 2
        const notes = want === 0 ? [high, low] : [low, high];
        return staffText(state, ask, notes, ['lower', 'higher'], want === 0 ? 'lower' : 'higher');
      }
      // the note asked for is Nota 1 when want is 0
      const asked = ask === 'higher' ? high : low;
      const other = ask === 'higher' ? low : high;
      const notes = want === 0 ? [asked, other] : [other, asked];
      return staffText(state, ask, notes, ['note1', 'note2'], want === 0 ? 'note1' : 'note2');
    },
  };
}

/**
 * The keyboard of CT: Dó4 to Sol5, the whole reach of T3, the same in every question (two of
 * them side by side must fit a phone).
 */
const CT_KEYBOARD = { first: parsePitchedNote('C4'), whiteKeys: 12, labels: false } as const;

/**
 * CT: two notes on the staff and two keyboards with their keys marked "1" and "2", in both
 * orders: "Qual teclado mostra as notas na mesma ordem?" Options always "1 on the left", then
 * "1 on the right": the place of the right one comes from which note is Nota 1.
 */
function ct(pairs: readonly (readonly [PitchedNote, PitchedNote])[]): Family {
  return {
    id: 'CT',
    game: 'lightning',
    options: 2,
    draw: ({ state, want }) => {
      const [low, high] = drawPair(state, pairs);
      const notes = want === 0 ? [low, high] : [high, low];
      const keyboard: KeyboardView = { ...CT_KEYBOARD, lit: [midiOf(low), midiOf(high)] };
      const options: KeyOrder[] = ['note1Left', 'note1Right'];
      return staffText(state, 'keyOrder', notes, options, options[want]!, { keyboard });
    },
  };
}

/** DR: two notes, "A melodia sobe ou desce?" */
const DR: Family = {
  id: 'DR',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const [low, high] = drawPair(state, FAR);
    const notes = want === 0 ? [low, high] : [high, low];
    return staffText(state, 'direction', notes, ['ascending', 'descending'], want === 0 ? 'ascending' : 'descending');
  },
};

/** CI: two neighbour or equal notes, "A Nota 2 é igual, mais grave ou mais aguda que a Nota 1?" */
const CI: Family = {
  id: 'CI',
  game: 'lightning',
  options: 3,
  draw: ({ state, want }) => {
    const options = ['lower', 'same', 'higher'] as const;
    const move = want - 1;
    const first = drawNote(
      state,
      INSIDE.filter((n) => INSIDE.some((m) => steps(n, m) === move)),
    );
    const second = diatonicShift(first, move);
    return staffText(state, 'compareSame', [first, second], options, options[want]!);
  },
};

const MOVE_WORDS = ['up', 'same', 'down'] as const;
const MOVE_STEP = { up: 1, same: 0, down: -1 } as const;
const capital = (word: string) => word[0]!.toUpperCase() + word.slice(1);

/** Every movement of `moves` moves in the order the options show them, never all the same note. */
function movementsOf(moves: 2 | 3): string[] {
  let all: string[][] = [[]];
  for (let i = 0; i < moves; i++) all = all.flatMap((m) => MOVE_WORDS.map((w) => [...m, w]));
  return all.filter((m) => m.some((w) => w !== 'same')).map((m) => m.map((w, i) => (i ? capital(w) : w)).join(''));
}
/** The steps of a movement (`upSameDown` → 1, 0, -1). */
export const stepsOfMovement = (movement: string): number[] =>
  movement.split(/(?=[A-Z])/).map((w) => MOVE_STEP[w.toLowerCase() as keyof typeof MOVE_STEP]);

const MOVEMENTS_BY_NOTES = { 3: movementsOf(2), 4: movementsOf(3) } as const;

/** True when two movements differ in exactly one move: the distractor nearest to the answer. */
const oneMoveApart = (a: string, b: string) =>
  stepsOfMovement(a).filter((step, i) => step !== stepsOfMovement(b)[i]).length === 1;

/**
 * TR: 3 or 4 neighbour or repeated notes, "Como a melodia andou?", 4 movements as options in
 * their fixed order (the place of the right one comes from which ones are shown). Among the 3
 * distractors, at least one differs from the answer in one move only; the others come from all
 * the other movements (owner, 18/12/2026). Nothing sounds before the answer.
 */
const TR: Family = {
  id: 'TR',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }): StaffTextQuestion => {
    const length = evenly(state, 'trLength', [3, 4] as const);
    const all = MOVEMENTS_BY_NOTES[length];
    const sides = (r: number) => ({ before: all.slice(0, r), after: all.slice(r + 1) });
    // the right one needs `want` options before it, 3 - want after it, and a near one among them
    const fits = all.filter((m, r) => {
      const { before, after } = sides(r);
      const near = [...(want > 0 ? before : []), ...(want < 3 ? after : [])].some((o) => oneMoveApart(o, m));
      return before.length >= want && after.length >= 3 - want && near;
    });
    const right = pickVaried(state, fits, (m) => `tr:${m}`);
    const moves = stepsOfMovement(right);
    const reach = (start: PitchedNote) => {
      let at = start;
      return [start, ...moves.map((m) => (at = diatonicShift(at, m)))];
    };
    const inside = (n: PitchedNote) => INSIDE.some((m) => sci(m) === sci(n));
    const start = drawNote(
      state,
      INSIDE.filter((n) => reach(n).every(inside)),
    );
    const { before, after } = sides(all.indexOf(right));
    // one near distractor first, on a side that has room for it; the others from the rest
    const near = pick(
      state.random,
      [...(want > 0 ? before : []), ...(want < 3 ? after : [])].filter((o) => oneMoveApart(o, right)),
    );
    const fill = (side: readonly string[], n: number) =>
      side.includes(near)
        ? [
            near,
            ...shuffle(
              state.random,
              side.filter((o) => o !== near),
            ).slice(0, n - 1),
          ]
        : shuffle(state.random, side).slice(0, n);
    const chosen = [...fill(before, want), ...fill(after, 3 - want)];
    const options = all.filter((m) => m === right || chosen.includes(m)) as (Movement | Movement3)[];
    return staffText(state, 'movement', reach(start), options, right as StaffAnswer);
  },
};

// ---- T3.3 A clave de sol (Fá4 to Si4)

/** NM in T3.3: "Que nota é esta?", always Fá, Sol, Lá, Si as options. */
const NM_SOL: Family = {
  id: 'NM',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }): StaffQuestion => ({
    kind: 'staff',
    index: state.index,
    note: AROUND_SOL[want]!,
    options: AROUND_SOL.map((n) => n.note.letter),
    correctIndex: want,
  }),
};

const turns = new WeakMap<DrawState, Map<string, number>>();
/**
 * The values in turn within a round, starting one further each round: with an odd count, the
 * value that comes once more changes from round to round (difference of one, the extra alternating).
 */
function inTurn<T>(state: DrawState, key: string, values: readonly T[], round: number): T {
  const counts = turns.get(state) ?? new Map<string, number>();
  turns.set(state, counts);
  const nth = counts.get(key) ?? 0;
  counts.set(key, nth + 1);
  return values[(nth + round) % values.length]!;
}

const decks = new WeakMap<DrawState, Map<string, unknown[]>>();
/**
 * Like `inTurn` for `n` questions of a round, in a shuffled order: two decks drawn this way are
 * not tied to each other (no "3 notes always without a repeat").
 */
function shuffledTurns<T>(state: DrawState, key: string, values: readonly T[], round: number, n: number): T {
  const all = decks.get(state) ?? new Map<string, unknown[]>();
  decks.set(state, all);
  let deck = all.get(key) as T[] | undefined;
  if (!deck || deck.length === 0) {
    deck = shuffle(
      state.random,
      Array.from({ length: n }, (_, i) => values[(i + round) % values.length]!),
    );
    all.set(key, deck);
  }
  return deck.pop()!;
}

/** The values given, each once, in a shuffled order over the questions of a round. */
function shuffledTurnsOf<T>(state: DrawState, key: string, values: readonly T[]): T {
  const all = decks.get(state) ?? new Map<string, unknown[]>();
  decks.set(state, all);
  let deck = all.get(key) as T[] | undefined;
  if (!deck || deck.length === 0) {
    deck = shuffle(state.random, [...values]);
    all.set(key, deck);
  }
  return deck.pop()!;
}

/** The two ways SG asks, the one with a question more alternating by round. */
const SG_WAYS = ['whichNote', 'clefLine'] as const;
const sgCount = new WeakMap<DrawState, number>();

/**
 * SG: "Qual delas é o Sol?" (Sol4 and another note of Fá4–Si4), or "Em que linha a clave de sol
 * marca o Sol?" (the staff with its clef and no note; the 2nd line and another line). Both ways
 * evenly over the rounds, the extra one alternating (owner, 18/12/2026).
 */
const SG: Family = {
  id: 'SG',
  game: 'lightning',
  options: 2,
  draw: ({ state, want, round }) => {
    const nth = sgCount.get(state) ?? 0;
    sgCount.set(state, nth + 1);
    const way = SG_WAYS[(nth + round) % 2]!;
    if (way === 'clefLine') {
      // lines from the bottom: the 2nd and one above it, or the 1st and the 2nd
      const other = want === 0 ? pick(state.random, ['line3', 'line4', 'line5'] as const) : 'line1';
      const options: StaffAnswer[] = want === 0 ? ['line2', other] : [other, 'line2'];
      return staffText(state, 'clefLine', [], options, 'line2');
    }
    const other = drawNote(
      state,
      AROUND_SOL.filter((n) => sci(n) !== sci(SOL)),
    );
    const notes = want === 0 ? [SOL, other] : [other, SOL];
    return staffText(state, 'whichNote', notes, ['note1', 'note2'], want === 0 ? 'note1' : 'note2', {
      letter: 'G',
    });
  },
};

/** VZ in T3.3: "Qual nota fica logo acima (abaixo) desta?", both notes in Fá4–Si4. */
const VZ_SOL: Family = {
  id: 'VZ',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }): StaffQuestion => {
    const right = AROUND_SOL[want]!;
    const sides = (['above', 'below'] as const).filter((side) =>
      AROUND_SOL.some((n) => sci(n) === sci(diatonicShift(right, side === 'above' ? -1 : 1))),
    );
    // "above": the note shown is right under the answer
    const neighbour = sides.length === 2 ? evenly(state, 'vz', sides) : sides[0]!;
    return {
      kind: 'staff',
      index: state.index,
      note: diatonicShift(right, neighbour === 'above' ? -1 : 1),
      neighbour,
      options: AROUND_SOL.map((n) => n.note.letter),
      correctIndex: want,
    };
  },
};

// ---- T3.4 As notas da pauta and T3.5 Dó central

/** O06: Mi4 to Ré5 (the 7 names once each). */
const T34_N1 = notesBetween('E4', 'D5');
/** O08: Dó4 to Sol4. */
const T35_N1 = notesBetween('C4', 'G4');
/** O09: Dó4 to Sol5, the whole reach of T3 (the only ledger line is the Dó central's). */
const ALL_12 = notesBetween('C4', 'G5');
const MIDDLE_C = parsePitchedNote('C4');
const LETTERS: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** Letters around the circle of the 7 names: 1 for neighbours (Dó and Si too), up to 3. */
const letterDistance = (a: Letter, b: Letter) => {
  const d = Math.abs(LETTERS.indexOf(a) - LETTERS.indexOf(b));
  return Math.min(d, 7 - d);
};

/**
 * NM: "Que nota é esta?", 4 different names of the 7: the right one, at least one neighbour of it
 * and at least one farther (owner, 18/12/2026: not always 4 names in a row). They show in the order
 * of the scale, going round from any of them (Sol, Lá, Si, Dó), so the right one can be at `want`.
 */
function nm(pool: readonly PitchedNote[]): Family {
  return {
    id: 'NM',
    game: 'lightning',
    options: 4,
    draw: ({ state, want }): StaffQuestion => {
      const note = drawNote(state, pool);
      const right = note.note.letter;
      const others = LETTERS.filter((l) => l !== right);
      let chosen: Letter[] = [];
      for (let tries = 0; tries < 100; tries++) {
        chosen = shuffle(state.random, others).slice(0, 3);
        const near = chosen.some((l) => letterDistance(l, right) === 1);
        const far = chosen.some((l) => letterDistance(l, right) > 1);
        if (near && far) break;
      }
      const set = new Set([right, ...chosen]);
      const inOrder = LETTERS.filter((l) => set.has(l));
      // turn the circle until the right one is at `want`
      const at = inOrder.indexOf(right);
      const options = inOrder.map((_, i) => inOrder[(at - want + i + 4) % 4]!);
      return { kind: 'staff', index: state.index, note, options, correctIndex: want };
    },
  };
}

/** SP: two notes with different names, "Qual delas é o Ré?"; the other note 1–3 places away. */
function sp(pool: readonly PitchedNote[]): Family {
  return {
    id: 'SP',
    game: 'lightning',
    options: 2,
    draw: ({ state, want }) => {
      const right = drawNote(state, pool);
      const other = pick(
        state.random,
        pool.filter((n) => n.note.letter !== right.note.letter && Math.abs(steps(right, n)) <= 3),
      );
      const notes = want === 0 ? [right, other] : [other, right];
      return staffText(state, 'whichNote', notes, ['note1', 'note2'], want === 0 ? 'note1' : 'note2', {
        letter: right.note.letter,
      });
    },
  };
}

/** RG: two notes with the same name an octave apart, "Qual delas é o Mi mais agudo?" (or mais grave). */
const RG: Family = {
  id: 'RG',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const low = drawNote(
      state,
      ALL_12.filter((n) => ALL_12.some((m) => steps(n, m) === 7)),
    );
    const high = diatonicShift(low, 7);
    const register = evenly(state, 'rg', ['lower', 'higher'] as const);
    const asked = register === 'lower' ? low : high;
    const other = register === 'lower' ? high : low;
    const notes = want === 0 ? [asked, other] : [other, asked];
    return staffText(state, 'whichRegister', notes, ['note1', 'note2'], want === 0 ? 'note1' : 'note2', {
      letter: low.note.letter,
      register,
    });
  },
};

/** How a PN asks: a name alone (every place with it is right), a name and its register, or the Dó central. */
type PnWay = 'name' | 'register' | 'middleC';
const pnCount = new WeakMap<DrawState, number>();
const stepOf = (note: PitchedNote) => staffPosition(note).step;

/**
 * PN, Ponha na pauta on the treble clef, inside `pool` (the reach of the level, §6.2): the note
 * moves one place at a time, only inside the reach (so the only ledger line is the Dó central's),
 * and nothing sounds before "Pronto". A name alone takes every place with that name; a register
 * ("o Mi mais agudo") or the Dó central one exact place. It starts on any place of the reach that
 * is no right answer, from above and from below evenly when both have room. The ways of the
 * level's PN come in `ways`, in turn.
 */
function pn(pool: readonly PitchedNote[], ways: readonly PnWay[], names: readonly PitchedNote[] = pool): Family {
  const range = { minStep: stepOf(pool[0]!), maxStep: stepOf(pool.at(-1)!) };
  const repeated = pool.filter((n) => pool.some((m) => m !== n && m.note.letter === n.note.letter));
  return {
    id: 'PN',
    game: 'place',
    draw: ({ state }): PlaceQuestion => {
      const nth = pnCount.get(state) ?? 0;
      pnCount.set(state, nth + 1);
      const way = ways[nth % ways.length]!;
      let prompt: PlacePrompt;
      let targets: number[];
      if (way === 'middleC') {
        prompt = { type: 'note', letter: 'C', register: 'middleC' };
        targets = [stepOf(MIDDLE_C)];
      } else if (way === 'register') {
        const note = drawNote(state, repeated);
        const same = pool.filter((n) => n.note.letter === note.note.letter);
        const register = note === same[0] ? 'lower' : 'higher';
        prompt = { type: 'note', letter: note.note.letter, register };
        targets = [stepOf(note)];
      } else {
        const { letter } = drawNote(state, names).note;
        prompt = { type: 'note', letter };
        targets = pool.filter((n) => n.note.letter === letter).map(stepOf);
      }
      const start = startAway(state, pool.map(stepOf), targets);
      return { kind: 'place', index: state.index, prompt, start, ...range, targets };
    },
  };
}

/**
 * Where the note starts: any place of the reach that is no right answer (§6.2). It comes from
 * above (the nearest right place is lower) or from below evenly, when the reach has both; at the
 * ends, the one it has (no symmetry that cannot be).
 */
function startAway(state: DrawState, steps: readonly number[], targets: readonly number[]): number {
  const starts = steps.filter((step) => !targets.includes(step));
  if (starts.length === 0) throw new Error('no place to start that is not an answer');
  const nearest = (step: number) => targets.reduce((a, b) => (Math.abs(b - step) < Math.abs(a - step) ? b : a));
  const above = starts.filter((step) => nearest(step) < step);
  const below = starts.filter((step) => nearest(step) > step);
  const from =
    above.length > 0 && below.length > 0
      ? evenly(state, 'pnFrom', ['above', 'below'] as const)
      : above.length > 0
        ? 'above'
        : 'below';
  return pick(state.random, from === 'above' ? above : below);
}

/**
 * SN: 3 or 4 notes of Mi4–Fá5, neighbours, repeated or a third apart, never all the same; the
 * names in order from a bank of the 7 names, each one usable again (§6.4). Of the 2 SN of a round,
 * one repeats a note and the other does not. ~ with one name right or more.
 */
const SN: Family = {
  id: 'SN',
  game: 'sequence',
  draw: ({ state }): SequenceQuestion => {
    const length = evenly(state, 'snLength', [3, 4] as const);
    const repeat = evenly(state, 'snRepeat', [true, false] as const);
    const inside = (n: PitchedNote) => INSIDE.some((m) => sci(m) === sci(n));
    for (let tries = 0; tries < 500; tries++) {
      const notes = [pick(state.random, INSIDE)];
      while (notes.length < length) notes.push(diatonicShift(notes.at(-1)!, pick(state.random, [-2, -1, 0, 1, 2])));
      const repeats = notes.some((n, i) => i > 0 && steps(n, notes[i - 1]!) === 0);
      const allSame = notes.every((n) => steps(n, notes[0]!) === 0);
      if (!notes.every(inside) || repeats !== repeat || allSame) continue;
      return {
        kind: 'sequence',
        index: state.index,
        notes,
        cards: LETTERS,
        answer: notes.map((n) => n.note.letter),
        partialFromOne: true,
        reusableCards: true,
      };
    }
    throw new Error('no melody for SN');
  },
};

// ---- T3.6 Leia e toque (O10 to O12)

/** O10: Mi4 to Dó5, on 8 white keys (Dó4 to Dó5); Dó4 and Ré4 are keys to tap, never asked for. */
const T36_N1 = notesBetween('E4', 'C5');
const C4 = parsePitchedNote('C4');
/** The keyboard of each level (§6.3): 8 white keys in O10, 15 (Dó4 to Dó6) in O11 and O12. */
const KEYS_8 = 8;
const KEYS_15 = 15;
/**
 * Familiar references of register the student already knows from the staff: the Dó central,
 * the Sol of the clef (2nd line) and the Dó of the 3rd space. One of them, varied, gets the dot;
 * never a key asked for (nor a note of a pair or of a melody).
 */
const REFERENCES = ['C4', 'G4', 'C5'].map(parsePitchedNote);

/** The keyboard from the Dó4, with a reference that is none of `asked`; undefined when none is left. */
function keyboardFor(state: DrawState, whiteKeys: number, asked: readonly PitchedNote[]): KeyboardView | undefined {
  const top = diatonicShift(C4, whiteKeys - 1);
  const free = REFERENCES.filter(
    (r) => steps(C4, r) >= 0 && steps(r, top) >= 0 && !asked.some((n) => midiOf(n) === midiOf(r)),
  );
  if (free.length === 0) return undefined;
  const reference = pickVaried(state, free, (r) => `ref:${sci(r)}`);
  return { first: C4, whiteKeys, labels: false, lit: [], reference: midiOf(reference) };
}

/** A tap on the keyboard of a note read on the staff: the exact key ✓, the name in another octave ~. */
const findOn = (state: DrawState, keyboard: KeyboardView, prompt: FindPrompt, right: PitchedNote): FindQuestion => ({
  kind: 'find',
  index: state.index,
  keyboard,
  prompt,
  taps: 1,
  targets: [midiOf(right)],
  octaveIsPartial: true,
  confirm: true,
});

/** TK: a note on the staff, "Toque esta nota no teclado", its exact key. */
function tk(pool: readonly PitchedNote[], whiteKeys: number): Family {
  return {
    id: 'TK',
    game: 'find',
    draw: ({ state }) => {
      const note = drawNote(state, pool);
      return findOn(state, keyboardFor(state, whiteKeys, [note])!, { type: 'staff', note }, note);
    },
  };
}

/**
 * Two notes of different names on the staff and the key of the lower (down) or the higher (up):
 * any distance up to a 7th, neighbours too; never the same name, so the other note is never "the
 * right name in another octave". No pair twice in a round.
 */
function pairTouch(
  id: string,
  pool: readonly PitchedNote[],
  whiteKeys: number,
  ways: readonly ('down' | 'up')[],
): Family {
  const pairs = pairsApart(1, 6, pool);
  return {
    id,
    game: 'find',
    draw: ({ state, round }) => {
      const direction = inTurn(state, `${id}:way`, ways, round);
      const [low, high] = drawPair(state, pairs);
      const right = direction === 'up' ? high : low;
      const other = direction === 'up' ? low : high;
      const notes = half(state, `${id}:first`) ? [right, other] : [other, right];
      return findOn(state, keyboardFor(state, whiteKeys, notes)!, { type: 'staffPair', notes, direction }, right);
    },
  };
}

/**
 * KP: a key lit on the 15 white keys, "Ponha a nota desta tecla", the exact place in Mi4–Fá5.
 * The start as in PN; nothing sounds while the note moves.
 */
const KP: Family = {
  id: 'KP',
  game: 'place',
  draw: ({ state }): PlaceQuestion => {
    const note = drawNote(state, INSIDE);
    const keyboard = { ...keyboardFor(state, KEYS_15, [note])!, lit: [midiOf(note)] };
    const steps9 = INSIDE.map(stepOf);
    const targets = [stepOf(note)];
    const start = startAway(state, steps9, targets);
    return {
      kind: 'place',
      index: state.index,
      prompt: { type: 'key', keyboard },
      start,
      minStep: steps9[0]!,
      maxStep: steps9.at(-1)!,
      targets,
    };
  },
};

/**
 * SK: 3 or 4 notes of Dó4–Sol5 (neighbours, repeated or a third apart, never all the same), their
 * exact keys in order on the 15 white keys. A key may come again, also right after itself; nothing
 * sounds before "Pronto". Of the 3 SK of a round, 1 or 2 repeat a note (the extra alternating).
 */
const SK_COUNT = 3;
const SK: Family = {
  id: 'SK',
  game: 'sequence',
  draw: ({ state, round }): KeySequenceQuestion => {
    // 3 SK a round: lengths and repeats each 2–1, the extra alternating by round, not tied together
    const length = shuffledTurns(state, 'skLength', [3, 4] as const, round, SK_COUNT);
    const repeat = shuffledTurns(state, 'skRepeat', [true, false] as const, round, SK_COUNT);
    for (let tries = 0; tries < 500; tries++) {
      const notes = [pick(state.random, ALL_12)];
      while (notes.length < length) notes.push(diatonicShift(notes.at(-1)!, pick(state.random, [-2, -1, 0, 1, 2])));
      const repeats = notes.some((n, i) => i > 0 && steps(n, notes[i - 1]!) === 0);
      const allSame = notes.every((n) => steps(n, notes[0]!) === 0);
      if (!notes.every((n) => ALL_12.some((m) => sci(m) === sci(n))) || repeats !== repeat || allSame) continue;
      // a reference that is no note of the melody; without one, another melody
      const keyboard = keyboardFor(state, KEYS_15, notes);
      if (!keyboard) continue;
      return {
        kind: 'keySequence',
        index: state.index,
        notes,
        keyboard,
        targets: notes.map(midiOf),
        silentTaps: true,
      };
    }
    throw new Error('no melody for SK');
  },
};

// ---- T3.7 Ouça na pauta (O13, O14). The rules of the T3 sheet (§6.5), not the melodies of T4.8.

/** T3.7 reads Dó4 to Sol5. */
const T37 = ALL_12;
const inT37 = (n: PitchedNote) => T37.some((m) => sci(m) === sci(n));
/** Every note of a T3.7 sound: the piano, the same length, force and spacing (no rhythm, no accent). */
const NOTE_EVERY = 0.6;
const NOTE_LENGTH = 0.57;
const NOTE_GAIN = 0.8;
const t3Sound = (notes: readonly PitchedNote[]): Sound => ({
  events: notes.map((n, i) => ({
    at: i * NOTE_EVERY,
    duration: NOTE_LENGTH,
    gain: NOTE_GAIN,
    pitch: sci(n),
    instrument: 'piano' as const,
  })),
});
/** O13: to a neighbour, never the same note. O14: neighbours and repeated notes. */
const O13_STEPS = [-1, 1] as const;
const O14_STEPS = [-1, 0, 1] as const;

/**
 * `notes` carried on to `length` inside Dó4–Sol5, each step one of `moves`, never the same note
 * three times in a row (a melody, not a note held); undefined at a dead end.
 */
function walkOn(state: DrawState, notes: PitchedNote[], length: number, moves: readonly number[]) {
  while (notes.length < length) {
    const held = notes.length >= 2 && sci(notes.at(-1)!) === sci(notes.at(-2)!);
    const next = moves
      .filter((m) => !(held && m === 0))
      .map((m) => diatonicShift(notes.at(-1)!, m))
      .filter(inT37);
    if (next.length === 0) return undefined;
    notes.push(pick(state.random, next));
  }
  return notes;
}

/**
 * Two melodies of the same first notes (`common`) and length; at note `common` the other one
 * takes another step, then walks on its own. With `sameEnd`, the two meet again on the last
 * note. Both are valid melodies of the level; never the same melody.
 */
function twoWalks(
  state: DrawState,
  length: number,
  common: number,
  moves: readonly number[],
  sameEnd: boolean,
): { right: PitchedNote[]; other: PitchedNote[] } {
  for (let tries = 0; tries < 2000; tries++) {
    const right = walkOn(state, [pick(state.random, T37)], length, moves);
    if (!right) continue;
    const step = steps(right[common - 1]!, right[common]!);
    const other = right.slice(0, common);
    const held = common >= 2 && sci(other.at(-1)!) === sci(other.at(-2)!);
    const turn = moves.filter((m) => m !== step && !(held && m === 0));
    if (turn.length === 0) continue;
    other.push(diatonicShift(other.at(-1)!, pick(state.random, turn)));
    if (!inT37(other.at(-1)!) || !walkOn(state, other, length, moves)) continue;
    const ends = sci(other.at(-1)!) === sci(right.at(-1)!);
    if (ends !== sameEnd) continue;
    return { right, other };
  }
  throw new Error(`no two melodies of ${length} notes parting after ${common}`);
}

const staffChoice = (value: readonly PitchedNote[]): ListenOption => ({ kind: 'staff', value });

/** Two staves, the right one at `want`. */
const twoStaves = (right: readonly PitchedNote[], other: readonly PitchedNote[], want: number): ListenOption[] =>
  want === 0 ? [staffChoice(right), staffChoice(other)] : [staffChoice(other), staffChoice(right)];

/** A listening question of T3.7: the sound plays to its end before the answers open, and again after. */
const hearing = (q: Omit<ListenQuestion, 'mustHear' | 'replayAfterAnswer'>): ListenQuestion => ({
  ...q,
  mustHear: true,
  replayAfterAnswer: true,
});

/**
 * The 6 AM of a round: how long and where the two staves part (the 2nd, 3rd or 4th note). The
 * last one alternates by round, so 3 and 4 notes are 3–3 or 2–4.
 */
const AM_SHAPES = [
  [3, 1],
  [3, 2],
  [4, 1],
  [4, 2],
  [4, 3],
] as const;
const amShape = (round: number) => (round % 2 === 0 ? ([3, 2] as const) : ([4, 3] as const));

/**
 * AM: "Qual pauta mostra esta melodia?" A melody of 3–4 notes, each to a neighbour, never the same
 * note twice in a row; two staves with the same first note and length, parting at a note that
 * changes from question to question. The staves never sound before the answer.
 */
const AM: Family = {
  id: 'AM',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want, round }): ListenQuestion => {
    const [length, common] = shuffledTurnsOf(state, 'amShape', [...AM_SHAPES, amShape(round)]);
    const { right, other } = twoWalks(state, length, common, O13_STEPS, false);
    return hearing({
      kind: 'listen',
      index: state.index,
      prompt: 'staffMelody',
      sounds: [t3Sound(right)],
      options: twoStaves(right, other, want),
      correctIndex: want,
    });
  },
};

/**
 * AF: "Qual é a última nota?" The first note written; the melody (3–4 notes, to neighbours, never
 * the same note twice in a row) heard from it; two staves of one note, the last note and another
 * one the same melody length could reach, lower first. Only the first note shows before the
 * answer; the whole melody after.
 */
const AF: Family = {
  id: 'AF',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want, round }): ListenQuestion => {
    const length = inTurn(state, 'afLength', [3, 4] as const, round);
    // the last note is the nearer one to the first note in half the AF, the farther in the others:
    // "the nearer one" is no answer without listening (a walk ends near its start more often)
    const nearer = evenly(state, 'afNearer', [true, false] as const);
    for (let tries = 0; tries < 500; tries++) {
      const melody = walkOn(state, [pick(state.random, T37)], length, O13_STEPS);
      if (!melody) continue;
      const [first] = melody as [PitchedNote];
      const last = melody.at(-1)!;
      // the ends a melody of this length can reach from the first note (same parity: no clue there)
      const reach = Array.from({ length }, (_, i) => diatonicShift(first, 2 * i - (length - 1))).filter(
        (n) => inT37(n) && sci(n) !== sci(last),
      );
      // the right one lower (want 0) or higher than the other
      const away = (n: PitchedNote) => Math.abs(steps(first, n));
      const others = reach.filter(
        (n) =>
          (want === 0 ? steps(last, n) > 0 : steps(last, n) < 0) &&
          (nearer ? away(n) > away(last) : away(n) < away(last)),
      );
      if (others.length === 0) continue;
      const other = pick(state.random, others);
      return hearing({
        kind: 'listen',
        index: state.index,
        prompt: 'lastNote',
        sounds: [t3Sound(melody)],
        options: twoStaves([last], [other], want),
        correctIndex: want,
        written: melody,
        shown: 1,
      });
    }
    throw new Error('no melody for AF');
  },
};

/**
 * The 6 AX of a round (§6.5): where the two staves part and whether they meet again on the last
 * note. At least 3 share 2 notes or more at the start, and 2 of these the last note too; the last
 * shape alternates by round.
 */
const AX_SHAPES = [
  { common: 2, sameEnd: true },
  { common: 3, sameEnd: true },
  { common: 2, sameEnd: false },
  { common: 1, sameEnd: false },
  { common: 1, sameEnd: false },
] as const;
const axShape = (round: number) =>
  round % 2 === 0 ? ({ common: 3, sameEnd: false } as const) : ({ common: 1, sameEnd: true } as const);

/**
 * AX: "Qual pauta mostra esta melodia?" 4–5 notes, to neighbours or the same note; two staves of
 * the same first note and length (same piano, length and spacing in the sound).
 */
const AX: Family = {
  id: 'AX',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want, round }): ListenQuestion => {
    const { common, sameEnd } = shuffledTurnsOf(state, 'axShape', [...AX_SHAPES, axShape(round)]);
    // meeting again after parting needs a note between: 5 notes when they part on the 4th
    const length = common + (sameEnd ? 2 : 1) > 4 ? 5 : evenly(state, 'axLength', [4, 5] as const);
    const { right, other } = twoWalks(state, length, common, O14_STEPS, sameEnd);
    return hearing({
      kind: 'listen',
      index: state.index,
      prompt: 'staffMelody',
      sounds: [t3Sound(right)],
      options: twoStaves(right, other, want),
      correctIndex: want,
    });
  },
};

/**
 * AR: the first note written and played, then the next one heard: lower, the same or higher, a
 * neighbour or the same. Three staves, low to high, each with the first note and one of the three;
 * choosing reads them (C08) after hearing the relation (C01). 2–1–1 a round through the answer
 * balance, the extra alternating.
 */
const AR: Family = {
  id: 'AR',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }): ListenQuestion => {
    // room for a neighbour on both sides
    const first = drawNote(state, T37.slice(1, -1));
    const options = [-1, 0, 1].map((m) => staffChoice([first, diatonicShift(first, m)]));
    const second = diatonicShift(first, want - 1);
    return hearing({
      kind: 'listen',
      index: state.index,
      prompt: 'nextNote',
      sounds: [t3Sound([first, second])],
      options,
      correctIndex: want,
    });
  },
};

/** At least one heard melody with a repeated note and one turning back, in the 6 AX of a round (§6.5). */
function axRound(questions: readonly V2Question[]): boolean {
  const heard = questions
    .filter((q) => q.family === 'AX')
    .map((q) => (q.question as ListenQuestion).options[(q.question as ListenQuestion).correctIndex]!)
    .map((o) => (o as { value: readonly PitchedNote[] }).value);
  const moves = heard.map((m) => m.slice(1).map((n, i) => Math.sign(steps(m[i]!, n))));
  const repeats = moves.some((ms) => ms.includes(0));
  const turns = moves.some((ms) => {
    const way = ms.filter((x) => x !== 0);
    return way.some((x, i) => i > 0 && x !== way[i - 1]);
  });
  return repeats && turns;
}

// ---- levels

const C08 = ['C08'];
const C08_C01 = ['C08', 'C01'];
const C08_C02 = ['C08', 'C02'];
const C08_C06 = ['C08', 'C06'];
const C09 = ['C09'];
const C08_C07 = ['C08', 'C07'];

/** The notes of a pool whose name the pool has twice (Mi4 and Mi5...). */
const twice = (pool: readonly PitchedNote[]) =>
  pool.filter((n) => pool.some((m) => m !== n && m.note.letter === n.note.letter));

/** A level: its objective, the matrix's competencies for it, and its recipe. */
function level(objective: string, recipe: LevelSpec['recipe'], extra: Partial<LevelSpec> = {}): LevelSpec {
  return {
    objective,
    objectiveCompetencies: T3_OBJECTIVE_COMPETENCIES[objective] ?? [],
    // each family records its own (approved table): nothing for every question
    evidencedByAll: [],
    recipe,
    ...extra,
  };
}

const PREPARATORY = { preparatory: true } as const;

// ---- T3.8 Revisão (O15, O16)

/**
 * A review level: each question is one family of an earlier part, drawn as in that part (same
 * notes, keyboards and rules), and keeps its objective of origin, the competencies it records
 * there, its modality and, for the places and relations of O01–O04, the preparatory character of
 * C08. The review's own objective goes with every answer.
 */
function review(objective: string, recipe: LevelSpec['recipe']): LevelSpec {
  return {
    objective,
    // "revisão dos objetivos de origem": each question keeps the list of its origin
    objectiveCompetencies: [],
    originCompetencies: T3_OBJECTIVE_COMPETENCIES,
    preparatoryOrigins: ['T3-O01', 'T3-O02', 'T3-O03', 'T3-O04'],
    evidencedByAll: [],
    recipe,
  };
}

/** O15 (YAML): T3.1–T3.7 with 1/1/1/2/2/1/2 questions, two PN and two to listen to. */
const O15 = review('T3-O15', [
  { family: recording(LS, C08), id: 'LS', count: 1, origin: 'T3-O01' },
  { family: recording(cp(FAR), C08_C01), id: 'CP', count: 1, origin: 'T3-O03' },
  { family: recording(SG, C08), id: 'SG', count: 1, origin: 'T3-O05' },
  { family: recording(nm(T34_N1), C08_C06), id: 'NM', count: 1, origin: 'T3-O06' },
  { family: recording(pn(T34_N1, ['name']), C09), id: 'PN', count: 1, origin: 'T3-O06' },
  {
    family: recording(pn(T35_N1, ['middleC', 'name'], T35_N1.slice(1)), C09),
    id: 'PN',
    count: 1,
    origin: 'T3-O08',
  },
  { family: recording(RG, ['C08', 'C07']), id: 'RG', count: 1, origin: 'T3-O09' },
  { family: recording(tk(T36_N1, KEYS_8), C08_C07), id: 'TK', count: 1, origin: 'T3-O10' },
  { family: recording(AM, C08_C02), id: 'AM', count: 1, origin: 'T3-O13' },
  { family: recording(AR, ['C08', 'C01']), id: 'AR', count: 1, origin: 'T3-O14' },
]);

/** O16 (YAML): T3.1–T3.7 with 1/1/1/1/2/2/2 questions; one PN, one SN, one SK, two to listen to. */
const O16 = review('T3-O16', [
  { family: recording(LM, C08), id: 'LM', count: 1, origin: 'T3-O02' },
  { family: recording(TR, C08_C02), id: 'TR', count: 1, origin: 'T3-O04' },
  { family: recording(VZ_SOL, C08_C06), id: 'VZ', count: 1, origin: 'T3-O05' },
  { family: recording(SN, C08_C06), id: 'SN', count: 1, origin: 'T3-O07' },
  {
    family: recording(pn(ALL_12, ['name', 'register', 'middleC'], twice(ALL_12)), C09),
    id: 'PN',
    count: 1,
    origin: 'T3-O09',
  },
  { family: recording(RG, ['C08', 'C07']), id: 'RG', count: 1, origin: 'T3-O09' },
  { family: recording(tk(INSIDE, KEYS_15), C08_C07), id: 'TK', count: 1, origin: 'T3-O11' },
  { family: recording(SK, ['C08', 'C07', 'C02']), id: 'SK', count: 1, origin: 'T3-O12' },
  { family: recording(AF, C08_C02), id: 'AF', count: 1, origin: 'T3-O13' },
  { family: recording(AX, C08_C02), id: 'AX', count: 1, origin: 'T3-O14' },
]);

/** The levels of T3 in version 2.0, part by part. */
export const T3_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T3.1': [
    level(
      'T3-O01',
      [
        { family: recording(LS, C08), id: 'LS', count: 4 },
        { family: recording(LI, C08), id: 'LI', count: 4 },
        { family: recording(ps(ON_LINES), C08), id: 'PS', count: 2 },
      ],
      PREPARATORY,
    ),
    level(
      'T3-O02',
      [
        { family: recording(ES, C08), id: 'ES', count: 4 },
        { family: recording(LM, C08), id: 'LM', count: 4 },
        { family: recording(ps(INSIDE), C08), id: 'PS', count: 2 },
      ],
      PREPARATORY,
    ),
  ],
  'T3.2': [
    level(
      'T3-O03',
      [
        { family: recording(cp(FAR), C08_C01), id: 'CP', count: 4 },
        { family: recording(ct(FAR), C08_C01), id: 'CT', count: 3 },
        { family: recording(DR, C08_C02), id: 'DR', count: 3 },
      ],
      PREPARATORY,
    ),
    level(
      'T3-O04',
      [
        { family: recording(CI, C08_C01), id: 'CI', count: 4 },
        { family: recording(TR, C08_C02), id: 'TR', count: 3 },
        { family: recording(ct(NEIGHBOURS), C08_C01), id: 'CT', count: 3 },
      ],
      PREPARATORY,
    ),
  ],
  'T3.3': [
    level('T3-O05', [
      { family: recording(NM_SOL, C08_C06), id: 'NM', count: 4 },
      { family: recording(SG, C08), id: 'SG', count: 3 },
      { family: recording(VZ_SOL, C08_C06), id: 'VZ', count: 3 },
    ]),
  ],
  'T3.4': [
    level('T3-O06', [
      { family: recording(nm(T34_N1), C08_C06), id: 'NM', count: 6 },
      { family: recording(sp(T34_N1), C08_C06), id: 'SP', count: 2 },
      { family: recording(pn(T34_N1, ['name']), C09), id: 'PN', count: 2 },
    ]),
    level('T3-O07', [
      { family: recording(nm(INSIDE), C08_C06), id: 'NM', count: 6 },
      // the names in order: no movement to read or play (owner, 18/12/2026), so no C02
      { family: recording(SN, C08_C06), id: 'SN', count: 2 },
      // a name the staff has twice (Mi, Fá: both places right), and one with its register
      { family: recording(pn(INSIDE, ['name', 'register'], twice(INSIDE)), C09), id: 'PN', count: 2 },
    ]),
  ],
  'T3.5': [
    level('T3-O08', [
      { family: recording(nm(T35_N1), C08_C06), id: 'NM', count: 5 },
      // without the distance of O03 (sheet, decisions of elaboration)
      { family: recording(cp(pairsApart(1, 4, T35_N1)), C08_C01), id: 'CP', count: 2 },
      { family: recording(pn(T35_N1, ['middleC', 'name', 'name'], T35_N1.slice(1)), C09), id: 'PN', count: 3 },
    ]),
    level('T3-O09', [
      { family: recording(nm(ALL_12), C08_C06), id: 'NM', count: 5 },
      { family: recording(RG, ['C08', 'C07']), id: 'RG', count: 2 },
      { family: recording(pn(ALL_12, ['name', 'register', 'middleC'], twice(ALL_12)), C09), id: 'PN', count: 3 },
    ]),
  ],
  'T3.6': [
    level('T3-O10', [
      { family: recording(tk(T36_N1, KEYS_8), C08_C07), id: 'TK', count: 6 },
      { family: recording(pairTouch('TG', T36_N1, KEYS_8, ['down']), C08_C07), id: 'TG', count: 2 },
      { family: recording(pairTouch('TA', T36_N1, KEYS_8, ['up']), C08_C07), id: 'TA', count: 2 },
    ]),
    level('T3-O11', [
      { family: recording(tk(INSIDE, KEYS_15), C08_C07), id: 'TK', count: 4 },
      // the lower and the higher evenly (sheet §5), the extra one alternating by round
      { family: recording(pairTouch('TC', INSIDE, KEYS_15, ['down', 'up']), C08_C07), id: 'TC', count: 3 },
      { family: recording(KP, ['C09', 'C07']), id: 'KP', count: 3 },
    ]),
    level('T3-O12', [
      { family: recording(tk(ALL_12, KEYS_15), C08_C07), id: 'TK', count: 5 },
      { family: recording(pairTouch('TC', ALL_12, KEYS_15, ['down', 'up']), C08_C07), id: 'TC', count: 2 },
      // the order of exact pitches on the keys reproduces the melody: C02 (approved table)
      { family: recording(SK, ['C08', 'C07', 'C02']), id: 'SK', count: SK_COUNT },
    ]),
  ],
  'T3.7': [
    level('T3-O13', [
      { family: recording(AM, C08_C02), id: 'AM', count: 6 },
      // the last note heard and read (C08, C02); no C01 (decision 4 of 18/12/2026)
      { family: recording(AF, C08_C02), id: 'AF', count: 4 },
    ]),
    level(
      'T3-O14',
      [
        { family: recording(AX, C08_C02), id: 'AX', count: 6 },
        // the relation heard (C01) and the staves read to answer (C08)
        { family: recording(AR, ['C08', 'C01']), id: 'AR', count: 4 },
      ],
      { check: axRound },
    ),
  ],
  'T3.8': [O15, O16],
};

/** Exported for the tests. */
export { ALL_12, AROUND_SOL, FAR, INSIDE, NEIGHBOURS, REFERENCES, T34_N1, T35_N1, T36_N1 };
