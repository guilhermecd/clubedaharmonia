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
  type PitchedNote,
  diatonicIndex,
  diatonicShift,
  midiOf,
  parsePitchedNote,
  toScientificPitch,
} from '@clube/theory';
import { type DrawState, evenly, pickNew, pickVaried } from '../drawing';
import type {
  KeyOrder,
  KeyboardView,
  Movement,
  Movement3,
  StaffAnswer,
  StaffQuestion,
  StaffTextQuestion,
} from '../keyboard/questions';
import { type Random, pick, shuffle } from '../random';
import { balancedPositions } from '../recipe';
import { type Family, type LevelSpec, withEvidence } from '../v2/rounds';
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
const pairsApart = (min: number, max: number) =>
  INSIDE.flatMap((low, i) => INSIDE.slice(i + min, i + max + 1).map((high) => [low, high] as const));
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

/**
 * TR: 3 or 4 neighbour or repeated notes, "Como a melodia andou?", 4 movements as options in
 * their fixed order (the place of the right one comes from which ones are shown). Nothing sounds
 * before the answer.
 */
const TR: Family = {
  id: 'TR',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }): StaffTextQuestion => {
    const length = evenly(state, 'trLength', [3, 4] as const);
    const all = MOVEMENTS_BY_NOTES[length];
    const fits = all.filter((_, r) => r >= want && all.length - 1 - r >= 3 - want);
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
    const r = all.indexOf(right);
    const before = shuffle(state.random, all.slice(0, r)).slice(0, want);
    const after = shuffle(state.random, all.slice(r + 1)).slice(0, 3 - want);
    const options = all.filter((m) => m === right || before.includes(m) || after.includes(m)) as (
      Movement | Movement3
    )[];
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

/** SG: Sol4 and another note of Fá4–Si4, "Qual delas é o Sol?" */
const SG: Family = {
  id: 'SG',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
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

// ---- levels

const C08 = ['C08'];
const C08_C01 = ['C08', 'C01'];
const C08_C02 = ['C08', 'C02'];
const C08_C06 = ['C08', 'C06'];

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

/** The levels of T3 in version 2.0 built so far, part by part. */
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
};

/** Exported for the tests. */
export { AROUND_SOL, FAR, INSIDE, NEIGHBOURS };
