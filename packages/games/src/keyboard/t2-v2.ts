/**
 * T2 · Notas no teclado, version 2.0 (sheet
 * `docs/trilha/T2-notas-no-teclado/FICHA.md`, §3 to §8, and its
 * `CONFIGURACAO.yaml`): the families of questions and the recipe of each level. Built part by
 * part (plan in `docs/implementacao-v2/fase-4-t2.md`, in the Git history); the official version since phase 6.
 *
 * Rules of the sheet kept here:
 * - keyboards of 8 white keys inside Dó3–Si5, starting on Dó, Mi, Fá or Si (never cutting a group
 *   of black keys): Dó only in T2.1, where no name is asked; so every stretch has exactly one
 *   whole group of 2 and one of 3, and the Dó once (§8);
 * - no names on the keys in the questions; names Dó–Si only, the black keys have names that come
 *   in T7: a black key tapped where a natural note is asked is wrong, with the sheet's words (§3);
 * - G3 asks only for a white key whose whole group is on the keyboard: left or right of a group,
 *   between its 2 black keys, between the 1st and 2nd or the 2nd and 3rd of the group of 3;
 * - T2-O02 asks only about the Dó: the sheet's approved exception to "the same name at most twice
 *   in a row" (`fixedTargetName`), and nothing else is lifted.
 *
 * Competencies (decisions of 18/12/2026, `fase-4-t2.md` §1, in the Git history): the T2 YAML has no list of possible
 * competencies per family, so each family records what the approved table gives it, and that
 * table is also its upper bound (`possibleCompetencies`). G1–G3 are preparatory evidence of C06
 * (orientation by the groups of black keys, not knowledge of names): documented here and in the
 * phase record, and not marked with `preparatory`, which qualifies the C08 of T3 only.
 */
import {
  LETTERS,
  type Letter,
  diatonicShift,
  groupKeys,
  keyboard,
  midiOf,
  nextLetter,
  pitchedNote,
  toScientificPitch,
  whiteKeyNote,
} from '@clube/theory';
import type { ListenOption, ListenQuestion, Sound } from '../listen/questions';
import { type DrawState, evenly } from '../drawing';
import { longestRun } from './rounds';
import { type Random, pick, randomInt, shuffle } from '../random';
import { balancedPositions } from '../recipe';
import { type Family, type LevelSpec, type V2Question, withEvidence } from '../v2/rounds';
import type {
  FindPrompt,
  FindQuestion,
  KeyAnswer,
  KeyAsk,
  KeyChoiceQuestion,
  KeyboardView,
  NameQuestion,
  SequenceQuestion,
  TrailQuestion,
} from './questions';

// ---- competencies

/**
 * What each family records (decisions of 18/12/2026). The T2 YAML gives one competency per level
 * and none per family, so this table is the owner's, not the YAML's.
 */
export const T2_FAMILY_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  G1: ['C06'],
  G2: ['C06'],
  G3: ['C06'],
  D1: ['C06'],
  D2: ['C06'],
  D3: ['C06'],
  L1: ['C06'],
  L2: ['C06'],
  L3: ['C06'],
  N1: ['C06'],
  N2: ['C06'],
  // a localization kept with its objective of origin (O03–O05), never evidence of naming
  N3: ['C06'],
  V1: ['C06'],
  V2: ['C06'],
  V3: ['C06'],
  V4: ['C06'],
  // the first name, given, is no evidence: the places after it are graded
  V5: ['C06'],
  // C07 primary; C06 too where the item asks for the name with no key of it marked (R2, R3).
  // R1 shows a key with the name: finding the next one is C07 alone.
  R1: ['C07'],
  // complementary evidence: never enough by itself for C07
  R2: ['C07', 'C06'],
  R3: ['C07', 'C06'],
  // C02 primary, with C06 as the names the sound is told in; never C01 by default (18/12/2026).
  // A5 chooses the exact key: C07 to harmonize later, not recorded (decision 1).
  A1: ['C02', 'C06'],
  A2: ['C02', 'C06'],
  A3: ['C02', 'C06'],
  A4: ['C02', 'C06'],
  A5: ['C02', 'C06'],
};

/** The families whose C06 is preparatory: orientation by the groups, not the names (decision 1). */
export const T2_PREPARATORY_FAMILIES: readonly string[] = ['G1', 'G2', 'G3'];

/** The competency of each objective, as the T2 YAML gives it (`competence` of each level). */
export const T2_OBJECTIVE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  'T2-O01': ['C06'],
  'T2-O02': ['C06'],
  'T2-O03': ['C06'],
  'T2-O04': ['C06'],
  'T2-O05': ['C06'],
  'T2-O06': ['C06'],
  'T2-O07': ['C06'],
  'T2-O08': ['C06'],
  'T2-O09': ['C06'],
  'T2-O10': ['C06'],
  'T2-O11': ['C06'],
  'T2-O12': ['C07'],
  'T2-O13': ['C07'],
  'T2-O14': ['C02'],
  'T2-O15': ['C02'],
  'T2-O16': ['C02'],
};

/**
 * Families whose evidence is complementary (decisions of 18/12/2026): R2 counts the names, and a
 * count alone never shows C07. Documented, not recorded on the answer (like the preparatory G1–G3).
 */
export const T2_COMPLEMENTARY_FAMILIES: readonly string[] = ['R2'];

const recording = (family: Family): Family => {
  const competencies = T2_FAMILY_COMPETENCIES[family.id] ?? [];
  return withEvidence({ ...family, possibleCompetencies: competencies }, competencies);
};

// ---- keyboards

/** T2.1: Dó may start the stretch, since no name is asked yet (`startNames8Intro`). */
const INTRO_STARTS: readonly Letter[] = ['C', 'E', 'F', 'B'];
/** From T2.2 on, never on the Dó (`startNames8Assessment`). */
const ASSESSMENT_STARTS: readonly Letter[] = ['E', 'F', 'B'];
/** Dó3–Si5: a stretch of 8 white keys starts in octave 3 or 4 (Si4 ends on Si5). */
const OCTAVES_8: readonly number[] = [3, 4];

/**
 * A stretch of 8 white keys. Each family spreads its questions over the starts and the octaves
 * (each one before any comes again), so the answer moves on the screen.
 */
function stretch8(state: DrawState, family: string, starts: readonly Letter[]): KeyboardView {
  const letter = evenly(state, `${family}:start`, starts);
  const octave = evenly(state, `${family}:octave`, OCTAVES_8);
  return { first: pitchedNote(letter, octave), whiteKeys: 8, labels: false, lit: [] };
}

const keysOf = (view: KeyboardView) => keyboard(view.first, view.whiteKeys);
const whitesOf = (view: KeyboardView) => keysOf(view).flatMap((k) => (k.color === 'white' ? [k.midi] : []));
const letterOf = (midi: number) => whiteKeyNote(midi)?.note.letter;
const whitesNamed = (view: KeyboardView, letter: Letter) => whitesOf(view).filter((k) => letterOf(k) === letter);

/** The black keys of the whole group of this size on the keyboard (there is exactly one). */
export function groupOn(view: KeyboardView, size: 2 | 3): number[] {
  const keys = new Set(keysOf(view).map((k) => k.midi));
  const first = midiOf(view.first);
  const octaves = [0, 1, 2].map((i) => Math.floor(first / 12) - 1 + i);
  const whole = octaves.map((octave) => groupKeys({ size, octave })).filter((g) => g.every((k) => keys.has(k)));
  if (whole.length !== 1) throw new Error(`a stretch from ${first} must have one whole group of ${size}`);
  return whole[0]!;
}

function find(
  state: DrawState,
  view: KeyboardView,
  prompt: FindPrompt,
  targets: readonly number[],
  extra: Pick<FindQuestion, 'naturalOnly' | 'groupArea' | 'multiSelect'> = {},
) {
  const whites = new Set(whitesOf(view));
  const blacks = new Set(keysOf(view).map((k) => k.midi));
  if (targets.length === 0 || !targets.every((k) => blacks.has(k) || whites.has(k))) {
    throw new Error('a find question asks for keys that are on its keyboard');
  }
  const question: FindQuestion = {
    kind: 'find',
    index: state.index,
    keyboard: view,
    prompt,
    taps: 1,
    targets,
    ...extra,
  };
  return question;
}

function keyChoice(
  state: DrawState,
  ask: KeyAsk,
  view: KeyboardView,
  options: readonly KeyAnswer[],
  correctIndex: number,
  letter?: Letter,
): KeyChoiceQuestion {
  return {
    kind: 'keyChoice',
    index: state.index,
    ask,
    keyboard: view,
    ...(letter ? { letter } : {}),
    options,
    correctIndex,
  };
}

/**
 * Yes or no, one of each when a round has two (sheet §3), within the family: other families with
 * 2 options (Tecla 1 or 2) are balanced apart.
 */
const yesAndNo = (random: Random, n: number, round: number) => balancedPositions(random, n, 2, round);

// ---- T2.1 Teclas brancas e pretas (O01)

/** G1 · "Toque num grupo de 3 teclas pretas": any key of the whole group of that size. */
const G1: Family = {
  id: 'G1',
  game: 'find',
  draw: ({ state }) => {
    const size = evenly(state, 'G1:size', [2, 3] as const);
    const view = stretch8(state, 'G1', INTRO_STARTS);
    // a bigger area above each group, never over a white key (sheet §5)
    return find(state, view, { type: 'group', size }, groupOn(view, size), { groupArea: true });
  },
};

/** G2 · "Quantas pretas tem este grupo?": a whole group lit, no number shown; options 2 and 3. */
const G2: Family = {
  id: 'G2',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const size = want === 0 ? 2 : 3;
    const view = stretch8(state, 'G2', INTRO_STARTS);
    return keyChoice(state, 'countBlacks', { ...view, lit: groupOn(view, size) }, ['2', '3'], want);
  },
};

/** A white key by a group, as G3 asks for it, and how to find it from the two groups. */
interface G3Place {
  readonly prompt: FindPrompt;
  readonly key: (two: readonly number[], three: readonly number[]) => number;
}
const G3_SIDES: readonly G3Place[] = [
  { prompt: { type: 'neighbor', side: 'left', size: 2 }, key: (two) => two[0]! - 1 },
  { prompt: { type: 'neighbor', side: 'right', size: 2 }, key: (two) => two[1]! + 1 },
  { prompt: { type: 'neighbor', side: 'left', size: 3 }, key: (_, three) => three[0]! - 1 },
  { prompt: { type: 'neighbor', side: 'right', size: 3 }, key: (_, three) => three[2]! + 1 },
];
const G3_INSIDE: readonly G3Place[] = [
  { prompt: { type: 'inside', size: 2 }, key: (two) => two[0]! + 1 },
  { prompt: { type: 'inside', size: 3, gap: 1 }, key: (_, three) => three[0]! + 1 },
  { prompt: { type: 'inside', size: 3, gap: 2 }, key: (_, three) => three[1]! + 1 },
];
/** Every place G3 may ask for: 7, one for each white key of an octave, never named. */
export const G3_PLACES: readonly G3Place[] = [...G3_SIDES, ...G3_INSIDE];

/**
 * G3 · the white key beside or inside a group, without names. Sides and inner keys alternate
 * (the sheet asks for both), each place coming once before any comes again.
 */
const G3: Family = {
  id: 'G3',
  game: 'find',
  draw: ({ state }) => {
    const inside = evenly(state, 'G3:kind', [false, true] as const);
    const place = evenly(state, inside ? 'G3:inside' : 'G3:side', inside ? G3_INSIDE : G3_SIDES);
    const view = stretch8(state, 'G3', INTRO_STARTS);
    return find(state, view, place.prompt, [place.key(groupOn(view, 2), groupOn(view, 3))]);
  },
};

// ---- T2.2 Ache o Dó (O02)

/** The one Dó of a stretch that does not start on it. */
function theC(view: KeyboardView): number {
  const cs = whitesNamed(view, 'C');
  if (cs.length !== 1) throw new Error('a stretch of T2.2 has one Dó');
  return cs[0]!;
}

/** D1 · "Toque o Dó": its one place on a stretch starting on Mi, Fá or Si. */
const D1: Family = {
  id: 'D1',
  game: 'find',
  draw: ({ state }) => {
    const view = stretch8(state, 'D1', ASSESSMENT_STARTS);
    return find(state, view, { type: 'note', letter: 'C' }, [theC(view)], { naturalOnly: true });
  },
};

/** D2 · "Toque a branca logo antes do Dó" (or "logo depois"): the white neighbour, not named. */
const D2: Family = {
  id: 'D2',
  game: 'find',
  draw: ({ state }) => {
    const direction = evenly(state, 'D2:direction', ['up', 'down'] as const);
    const view = stretch8(state, 'D2', ASSESSMENT_STARTS);
    const whites = whitesOf(view);
    const neighbour = whites[whites.indexOf(theC(view)) + (direction === 'up' ? 1 : -1)];
    if (neighbour === undefined) throw new Error('the Dó of T2.2 has both neighbours on the keyboard');
    return find(state, view, { type: 'step', letter: 'C', direction }, [neighbour], { naturalOnly: true });
  },
};

/**
 * D3 · "Esta tecla é o Dó?": one white key lit; yes or no (one of each when a round has two, by
 * the balance of the right answer). A wrong key is one of the usual confusions: the Ré and the Si
 * beside it, or the Fá, the other white key left of a group.
 */
const D3: Family = {
  id: 'D3',
  game: 'lightning',
  options: 2,
  yesNo: true,
  positions: yesAndNo,
  draw: ({ state, want }) => {
    const view = stretch8(state, 'D3', ASSESSMENT_STARTS);
    const letter = want === 0 ? 'C' : evenly(state, 'D3:other', ['D', 'F', 'B'] as const);
    const lit = [pick(state.random, whitesNamed(view, letter))];
    return keyChoice(state, 'isKey', { ...view, lit }, ['yes', 'no'], want, 'C');
  },
};

// ---- T2.3 Toque a nota (O03–O05) and T2.4 Que nota é esta? (O06–O08)

/** O03 and O06: the names around the group of 2 black keys. */
const AROUND_2: readonly Letter[] = ['C', 'D', 'E'];
/** O04 and O07: the names around the group of 3. */
const AROUND_3: readonly Letter[] = ['F', 'G', 'A', 'B'];

/** The name a question is about, each one of the level before any comes again (shared by its families). */
const targetOf = (state: DrawState, letters: readonly Letter[]) => evenly(state, 'target', letters);

/**
 * A stretch for a question about `letter`: never starting on that name, so the name is on it once,
 * with its whole group of black keys beside it (sheet §8: prefer a single place with the whole
 * reference; the starts Mi, Fá and Si cut nothing).
 */
const stretchFor = (state: DrawState, family: string, letter: Letter): KeyboardView =>
  stretch8(
    state,
    `${family}:${letter}`,
    ASSESSMENT_STARTS.filter((l) => l !== letter),
  );

/** L1 · "Toque o Mi": every key with that name is right (one, on these stretches). */
const l1 = (letters: readonly Letter[]): Family => ({
  id: 'L1',
  game: 'find',
  draw: ({ state }) => {
    const letter = targetOf(state, letters);
    const view = stretchFor(state, 'L1', letter);
    return find(state, view, { type: 'note', letter }, whitesNamed(view, letter), { naturalOnly: true });
  },
});

type Relation = 'between' | 'after' | 'before';
const RELATIONS: readonly Relation[] = ['between', 'after', 'before'];

/**
 * The relations to a name that only use names already taught (`known`): between its two white
 * neighbours, right after the one below it, right before the one above it. "Depois" is always
 * toward the high side, in the order of the names (sheet §3).
 */
function relationsTo(letter: Letter, known: readonly Letter[]): Relation[] {
  const below = known.includes(nextLetter(letter, -1));
  const above = known.includes(nextLetter(letter));
  return RELATIONS.filter((r) => (r === 'between' ? below && above : r === 'after' ? below : above));
}

/**
 * L2 · a name by its relation to others ("Toque a nota que mora entre o Ré e o Fá", "Toque a branca
 * logo depois do Dó"). Only names already taught; the relation is about names, so every key with
 * the name is right.
 */
const l2 = (letters: readonly Letter[], known: readonly Letter[]): Family => ({
  id: 'L2',
  game: 'find',
  draw: ({ state }) => {
    const usable = letters.filter((l) => relationsTo(l, known).length > 0);
    const letter = targetOf(state, usable);
    const relations = relationsTo(letter, known);
    const wanted = evenly(state, 'L2:relation', RELATIONS);
    const relation = relations.includes(wanted) ? wanted : relations[0]!;
    const prompt: FindPrompt =
      relation === 'between'
        ? { type: 'between', low: nextLetter(letter, -1), high: nextLetter(letter) }
        : relation === 'after'
          ? { type: 'step', letter: nextLetter(letter, -1), direction: 'up' }
          : { type: 'step', letter: nextLetter(letter), direction: 'down' };
    const view = stretchFor(state, 'L2', letter);
    return find(state, view, prompt, whitesNamed(view, letter), { naturalOnly: true });
  },
});

/** White keys apart on a keyboard. */
const whiteSteps = (view: KeyboardView, a: number, b: number) => {
  const whites = whitesOf(view);
  return Math.abs(whites.indexOf(a) - whites.indexOf(b));
};

/**
 * L3 and N3 · "Qual destas duas teclas é o Ré?": two white keys lit, of different names, exactly
 * one with the name asked; the other at most 3 white keys away. "Tecla 1" is the left one: the
 * right answer's side is balanced over the round.
 */
const whichKey = (id: 'L3' | 'N3', letters: readonly Letter[]): Family => ({
  id,
  game: 'find',
  options: 2,
  draw: ({ state, want }) => {
    const letter = targetOf(state, letters);
    const view = stretchFor(state, id, letter);
    const [right] = whitesNamed(view, letter);
    // want 0: the right key on the left
    const others = whitesOf(view).filter(
      (k) => letterOf(k) !== letter && (want === 0 ? k > right! : k < right!) && whiteSteps(view, k, right!) <= 3,
    );
    const other = pick(state.random, others);
    const lit = [right!, other].sort((a, b) => a - b);
    return keyChoice(state, 'whichKey', { ...view, lit }, ['key1', 'key2'], want, letter);
  },
});

/** The 4 names in the order of the names, going round, with `letter` at place `at`: Lá, Si, Dó, Ré. */
const aroundOf = (letter: Letter, at: number): Letter[] =>
  Array.from({ length: 4 }, (_, i) => nextLetter(letter, i - at));

/**
 * The name at the same place by the other group of black keys, never right next to it: Dó and
 * Fá (left of a group), Mi and Si (right of a group), Ré with Sol or Lá (inside). Sol and Lá are
 * neighbours, so each of them goes with the Ré. A hypothesis of confusion, not yet seen in class.
 */
const SAME_PLACE: Readonly<Record<Letter, readonly Letter[]>> = {
  C: ['F'],
  F: ['C'],
  E: ['B'],
  B: ['E'],
  D: ['G', 'A'],
  G: ['D'],
  A: ['D'],
};

/**
 * O08, decision of 19/12/2026: the lit name, its look-alike by the other group, and the neighbour
 * of each on the same side (Dó, Ré, Fá, Sol): two pairs alike, so no option stands out. In the
 * order of the names, going round, turned so the lit one is at the balanced place.
 */
export function sameGroupPlaceOptions(state: DrawState, letter: Letter, at: number): Letter[] {
  const alike = pick(state.random, SAME_PLACE[letter]);
  const side = evenly(state, 'N1:side', [1, -1] as const);
  const set = new Set([letter, nextLetter(letter, side), alike, nextLetter(alike, side)]);
  if (set.size !== 4) throw new Error(`the options around ${letter} and ${alike} must be 4 names`);
  // in the order of the names from the lit one, then turned
  const round = Array.from({ length: 7 }, (_, i) => nextLetter(letter, i)).filter((l) => set.has(l));
  return Array.from({ length: 4 }, (_, i) => round[(i - at + 4) % 4]!);
}

/**
 * N1 · "Que nota é esta?": one white key lit. The options are fixed in O06 (Dó, Ré, Mi) and O07
 * (Fá, Sol, Lá, Si), in the order of the names, so the lit name follows the balanced place of the
 * answer. In O08 (decision of 19/12/2026), half the questions have 4 names in a row around the lit
 * one (its neighbours) and half the names at the same place by the other group
 * (`sameGroupPlaceOptions`); the lit one at the balanced place, never always in the middle.
 */
const n1 = (fixed: readonly Letter[] | undefined): Family => ({
  id: 'N1',
  game: 'lightning',
  options: fixed?.length ?? 4,
  draw: ({ state, want }) => {
    const letter = fixed ? fixed[want]! : targetOf(state, LETTERS);
    const kind = fixed ? 'fixed' : evenly(state, 'N1:options', ['neighbours', 'samePlace'] as const);
    const options =
      kind === 'fixed'
        ? [...fixed!]
        : kind === 'neighbours'
          ? aroundOf(letter, want)
          : sameGroupPlaceOptions(state, letter, want);
    const view = stretchFor(state, 'N1', letter);
    const question: NameQuestion = {
      kind: 'name',
      index: state.index,
      stimulus: { type: 'key', keyboard: { ...view, lit: whitesNamed(view, letter) } },
      options,
      correctIndex: want,
    };
    return question;
  },
});

/**
 * N2 · "Esta tecla é o Lá?": one white key lit, a name of the level asked; one yes and one no in a
 * round (balance of the answer). A "no" lights a neighbour of the name asked, inside the level.
 */
const n2 = (letters: readonly Letter[]): Family => ({
  id: 'N2',
  game: 'lightning',
  options: 2,
  yesNo: true,
  positions: yesAndNo,
  draw: ({ state, want }) => {
    const asked = targetOf(state, letters);
    const near = [nextLetter(asked, -1), nextLetter(asked)].filter((l) => letters.includes(l));
    const shown = want === 0 ? asked : pick(state.random, near);
    const view = stretchFor(state, 'N2', shown);
    return keyChoice(state, 'isKey', { ...view, lit: whitesNamed(view, shown) }, ['yes', 'no'], want, asked);
  },
});

// ---- T2.5 Antes e depois (O09–O11): names only, no keyboard before the answer

/** O09 keeps inside Dó…Si (`line`): no question passes from the Si to the Dó or back. */
type Chain = 'line' | 'circle';

/**
 * O09 (decision of 19/12/2026): an answer that fits 4 names in a row inside Dó…Si with it at the
 * balanced place `at`, so the options never put the Si next to the Dó; each one before any comes
 * again, by place.
 */
function lineAnswer(state: DrawState, key: string, answers: readonly Letter[], at: number): Letter {
  const fits = answers.filter((l) => LETTERS.indexOf(l) - at >= 0 && LETTERS.indexOf(l) - at + 3 <= 6);
  return evenly(state, `${key}:line:${at}`, fits);
}

/** O09: 4 names in a row inside Dó…Si, the right one at place `at`. */
const lineChoice = (state: DrawState, stimulus: NameQuestion['stimulus'], right: Letter, at: number): NameQuestion => {
  const from = LETTERS.indexOf(right) - at;
  return { kind: 'name', index: state.index, stimulus, options: LETTERS.slice(from, from + 4), correctIndex: at };
};

/** 4 names in the order of the names, going round, the right one at the balanced place. */
const nameChoice = (state: DrawState, stimulus: NameQuestion['stimulus'], right: Letter, at: number): NameQuestion => ({
  kind: 'name',
  index: state.index,
  stimulus,
  options: aroundOf(right, at),
  correctIndex: at,
});

/**
 * The given name for a step (`before` −1, `after` +1). On the line, never across the Si–Dó. On
 * the circle with `cross`, the round has the one that crosses (Dó before, Si after) once in every
 * 4 (O10: "incluir as relações atravessando Si–Dó"); without it (O11), any name.
 */
function givenFor(state: DrawState, family: string, step: 1 | -1, chain: Chain, cross: boolean): Letter {
  const edge: Letter = step === 1 ? 'B' : 'C';
  if (chain === 'line')
    return evenly(
      state,
      `${family}:given`,
      LETTERS.filter((l) => l !== edge),
    );
  if (!cross) return evenly(state, `${family}:given`, LETTERS);
  if (evenly(state, `${family}:cross`, [true, false, false, false])) return edge;
  return evenly(
    state,
    `${family}:given`,
    LETTERS.filter((l) => l !== edge),
  );
}

/** V1 and V2 · "Na ordem das notas naturais, qual vem antes do Sol?" / "depois do Si?". */
const beside = (id: 'V1' | 'V2', chain: Chain, cross = chain === 'circle'): Family => ({
  id,
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const step = id === 'V1' ? -1 : 1;
    if (chain === 'line') {
      // the answers inside Dó…Si: before any name but the Dó, after any name but the Si
      const answers = LETTERS.filter((l) => l !== (step === -1 ? 'B' : 'C'));
      const right = lineAnswer(state, id, answers, want);
      const stimulus = {
        type: id === 'V1' ? 'before' : 'after',
        letter: nextLetter(right, -step),
        inOrder: true,
      } as const;
      return lineChoice(state, stimulus, right, want);
    }
    const letter = givenFor(state, id, step, chain, cross);
    const stimulus = { type: id === 'V1' ? 'before' : 'after', letter, inOrder: true } as const;
    return nameChoice(state, stimulus, nextLetter(letter, step), want);
  },
});

/**
 * V3 · "Na sequência em direção ao agudo, qual nota natural fica entre Si e Ré?": the ends two
 * names apart in the way said, one name between. O09 goes up and stays on the line; O10 goes
 * both ways, one of its two crossing the Si–Dó (the answer is the Si or the Dó).
 */
const middle = (chain: Chain): Family => ({
  id: 'V3',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const direction = chain === 'line' ? 'up' : evenly(state, 'V3:direction', ['up', 'down'] as const);
    const crosses = chain === 'circle' && evenly(state, 'V3:cross', [true, false]);
    const answers: readonly Letter[] = crosses ? ['B', 'C'] : ['D', 'E', 'F', 'G', 'A'];
    const right = chain === 'line' ? lineAnswer(state, 'V3', answers, want) : evenly(state, `V3:${crosses}`, answers);
    const stimulus = { type: 'between', low: nextLetter(right, -1), high: nextLetter(right), direction } as const;
    return chain === 'line' ? lineChoice(state, stimulus, right, want) : nameChoice(state, stimulus, right, want);
  },
});

/** A run of `length` names from `start`, going up (+1) or down (−1). */
const runOf = (start: Letter, length: number, step: 1 | -1) =>
  Array.from({ length }, (_, i) => nextLetter(start, i * step));

/** Whether a run passes from the Si to the Dó (up) or from the Dó to the Si (down). */
export const crossesEdge = (run: readonly Letter[], step: 1 | -1) =>
  run.slice(0, -1).some((l) => l === (step === 1 ? 'B' : 'C'));

/**
 * A run of 3 to 5 names for V4 and V5: its length, its way and whether it crosses the Si–Dó
 * spread over the round (O11: "cruzar Si–Dó em parte dos itens"); the start, any name that gives
 * it, so it does not always start on the Dó.
 */
function drawRun(state: DrawState, family: string): { run: Letter[]; step: 1 | -1 } {
  const length = evenly(state, `${family}:length`, [3, 4, 5]);
  const step = evenly(state, `${family}:direction`, [1, -1] as const);
  const cross = evenly(state, `${family}:cross`, [true, false]);
  const starts = LETTERS.filter((l) => crossesEdge(runOf(l, length, step), step) === cross);
  const start = evenly(state, `${family}:start:${length}:${step}:${cross}`, starts);
  return { run: runOf(start, length, step), step };
}

/** V4 · "Sol, Fá, __, Ré. Qual nota falta?": one gap inside the run, the way said. */
const V4: Family = {
  id: 'V4',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const { run, step } = drawRun(state, 'V4');
    const at = 1 + randomInt(state.random, run.length - 2);
    const sequence = run.map((l, i) => (i === at ? null : l));
    return nameChoice(state, { type: 'gap', sequence, direction: step === 1 ? 'up' : 'down' }, run[at]!, want);
  },
};

/**
 * V5 · "Comece no Lá e siga para o agudo": 3 to 5 neighbouring names in order, the first given
 * and fixed. The cards are the other names and one that fits nowhere (the next one past the end,
 * or the one before the start), all different. The sounds, in Dó4–Si5, come only after the answer.
 */
const V5: Family = {
  id: 'V5',
  game: 'sequence',
  draw: ({ state }) => {
    const { run, step } = drawRun(state, 'V5');
    const extra = evenly(state, 'V5:extra', ['past', 'before'] as const);
    const odd = extra === 'past' ? nextLetter(run.at(-1)!, step) : nextLetter(run[0]!, -step);
    let pitch = pitchedNote(run[0]!, step === 1 ? 4 : 5);
    const notes = run.map((_, i) => {
      if (i > 0) pitch = diatonicShift(pitch, step);
      return pitch;
    });
    const question: SequenceQuestion = {
      kind: 'sequence',
      index: state.index,
      notes,
      cards: shuffle(state.random, [...run.slice(1), odd]),
      answer: run,
      partialFromOne: true,
      given: run[0]!,
      direction: step === 1 ? 'up' : 'down',
    };
    return question;
  },
};

// ---- T2.6 Os nomes se repetem (O12, O13): 15 white keys

/**
 * The 4 stretches of 15 white keys (`startNames15`): Dó3–Dó5, Mi3–Mi5, Fá3–Fá5, Si3–Si5. The
 * name they start on is there 3 times, every other one twice; no group of black keys is cut.
 */
const STARTS_15: readonly Letter[] = ['C', 'E', 'F', 'B'];
const stretch15 = (letter: Letter): KeyboardView => ({
  first: pitchedNote(letter, 3),
  whiteKeys: 15,
  labels: false,
  lit: [],
});

/**
 * R1 · "Toque o próximo Sol mais grave que a tecla marcada": a key with the name lit, and the
 * next one with that name the way asked, exactly 7 white keys away. Only ways that have one;
 * the name, the start of the keyboard, the way and the lit key all vary. A farther key with the
 * name is wrong ("o próximo", not "qualquer outro").
 */
const r1 = (letters: readonly Letter[]): Family => ({
  id: 'R1',
  game: 'find',
  draw: ({ state }) => {
    // the name first, balanced over the round (review of 20/12: the farther key used to pull the
    // names to Dó, Mi, Fá and Si, and the Dó over the Sol in O12). Only the name the keyboard starts
    // on is there 3 times (15 keys); for those names, a third of the items each: lit at one end with
    // a farther key the way asked ("o próximo", not "qualquer outro"), lit in the middle with one
    // key each way (the way decides), or any stretch. The other names have 2 keys: their share is
    // not cut to keep a proportion
    const letter = targetOf(state, letters);
    const plan = STARTS_15.includes(letter) ? evenly(state, 'R1:plan', ['farther', 'middle', 'any'] as const) : 'any';
    const farther = plan === 'farther';
    const view = stretch15(plan === 'any' ? evenly(state, `R1:start:${letter}`, STARTS_15) : letter);
    const keys = whitesNamed(view, letter);
    const direction = evenly(state, 'R1:direction', ['up', 'down'] as const);
    if (plan === 'middle') {
      return find(
        state,
        { ...view, lit: [keys[1]!] },
        { type: 'octave', letter, direction, nearest: true },
        [direction === 'up' ? keys[2]! : keys[0]!],
        { naturalOnly: true },
      );
    }
    if (farther) {
      // from the end, toward the middle one
      const ref = direction === 'up' ? keys[0]! : keys.at(-1)!;
      return find(state, { ...view, lit: [ref] }, { type: 'octave', letter, direction, nearest: true }, [keys[1]!], {
        naturalOnly: true,
      });
    }
    // the keys that have a next one that way
    const refs = direction === 'up' ? keys.slice(0, -1) : keys.slice(1);
    const ref = evenly(state, `R1:ref:${letter}:${keys.length}:${direction}`, refs);
    const target = keys[keys.indexOf(ref) + (direction === 'up' ? 1 : -1)]!;
    return find(state, { ...view, lit: [ref] }, { type: 'octave', letter, direction, nearest: true }, [target], {
      naturalOnly: true,
    });
  },
});

/**
 * R2 · "Quantos Dós tem este teclado?", the 15 keys whole on the screen, no names; 2 or 3 (the
 * balanced answer of the round). A 3 is the name the keyboard starts on. O12 (Dó and Sol): 3 only
 * for the Dó on Dó3–Dó5. O13: a 2 is any other name on any stretch, so Dó, Mi, Fá and Si are
 * sometimes 2 and sometimes 3, and the name alone does not tell the count. Complementary
 * evidence: never enough by itself for C07.
 */
const r2 = (letters: readonly Letter[]): Family => ({
  id: 'R2',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    if (want === 1) {
      // a 3 is the name the keyboard starts on (O12: the Dó on Dó3–Dó5)
      const start = evenly(
        state,
        'R2:start:3',
        STARTS_15.filter((l) => letters.includes(l)),
      );
      return keyChoice(state, 'countNotes', stretch15(start), ['2', '3'], want, start);
    }
    // a 2 asks, in about 2 of 3 items, a name that can also be 3 (Dó, Mi, Fá or Si, on a stretch that
    // starts on another name; in O12, the Dó), so the name alone tells the count less often
    // (review of 20/12). Ré, Sol and Lá still come, in the other third
    const canBeThree = letters.filter((l) => STARTS_15.includes(l));
    const always2 = letters.filter((l) => !STARTS_15.includes(l));
    const pool = always2.length === 0 || (canBeThree.length > 0 && state.random() < 2 / 3) ? canBeThree : always2;
    const letter = evenly(state, `R2:name:${pool.join()}`, pool);
    const start = evenly(
      state,
      `R2:start:2:${letter}`,
      STARTS_15.filter((l) => l !== letter),
    );
    return keyChoice(state, 'countNotes', stretch15(start), ['2', '3'], want, letter);
  },
});

/**
 * R3 · "Selecione todos os Dós deste teclado": 15 white keys to drag, select and unselect, and
 * "Pronto" (never empty). Nothing says how many there are (2 or 3).
 */
const r3 = (letters: readonly Letter[]): Family => ({
  id: 'R3',
  game: 'find',
  draw: ({ state }) => {
    const letter = targetOf(state, letters);
    const view = stretch15(evenly(state, `R3:start:${letter}`, STARTS_15));
    return find(state, view, { type: 'allNotes', letter }, whitesNamed(view, letter), {
      naturalOnly: true,
      multiSelect: true,
    });
  },
});

/** O12: the Dó and the Sol. */
const DO_SOL: readonly Letter[] = ['C', 'G'];

// ---- T2.7 Ouça e descubra as notas (O14, O15, O16)

/**
 * The melodies of T2.7 walk on the white keys of Dó4–Si5, the auditory range approved for now
 * (decision 2 of 18/12/2026, to validate): a melody is a list of places from 0 (Dó4) to 13 (Si5).
 */
const HEARD_FROM = pitchedNote('C', 4);
const HEARD_WHITES = 14;
const heardNote = (place: number) => diatonicShift(HEARD_FROM, place);
const heardKey = (place: number) => midiOf(heardNote(place));
const nameAt = (place: number): Letter => LETTERS[place % 7]!;
const heardIn = (place: number) => place >= 0 && place < HEARD_WHITES;
/** Moves of T2.7: to the white neighbour or the same key again. */
const MOVES = [-1, 0, 1] as const;

/**
 * 0.45 s a note and 0.10 s between them (decision 3 of 18/12/2026: calibration hypotheses, not
 * values validated): every attack is heard, a repeated note too.
 */
const NOTE_SECONDS = 0.45;
const NOTE_GAP = 0.1;
/** Exported for the tests of the sound. */
export const t2Sound = (melody: readonly number[]): Sound => ({
  events: melody.map((place, i) => ({
    at: i * (NOTE_SECONDS + NOTE_GAP),
    duration: NOTE_SECONDS,
    gain: 0.8,
    pitch: toScientificPitch(heardNote(place)),
    instrument: 'piano' as const,
  })),
});

/** What a melody does: always the same way, a note repeated, a turn back. */
const repeats = (m: readonly number[]) => m.some((p, i) => i > 0 && p === m[i - 1]);
const turns = (m: readonly number[]) => {
  const moves = m
    .slice(1)
    .map((p, i) => Math.sign(p - m[i]!))
    .filter((s) => s !== 0);
  return moves.some((s, i) => i > 0 && s !== moves[i - 1]);
};
/** Passes Si–Dó (either way). */
const crossesSiDo = (m: readonly number[]) =>
  m.some((p, i) => i > 0 && Math.min(p, m[i - 1]!) % 7 === 6 && Math.abs(p - m[i - 1]!) === 1);

type Shape = 'repeat' | 'turn' | 'cross' | 'any';
const hasShape = (m: readonly number[], shape: Shape) =>
  shape === 'repeat' ? repeats(m) : shape === 'turn' ? turns(m) : shape === 'cross' ? crossesSiDo(m) : true;

/** A walk of `length` places from `start`, each move one of `MOVES`, inside the range. */
function walkFrom(random: Random, start: number, length: number): number[] {
  const melody = [start];
  while (melody.length < length) {
    const at = melody.at(-1)!;
    melody.push(
      at +
        pick(
          random,
          MOVES.filter((m) => heardIn(at + m)),
        ),
    );
  }
  return melody;
}

/** A melody of `length` that has `shape`, from a start whose name is balanced in the round. */
function melodyOf(state: DrawState, key: string, length: number, shape: Shape, ok = (_: number[]) => true): number[] {
  // the Si–Dó within reach: Lá to Ré in 4 notes, Sol to Mi in 5
  const near = (l: Letter) => Math.min(7 - LETTERS.indexOf(l), LETTERS.indexOf(l) + 1) <= length - 1;
  const letter =
    shape === 'cross'
      ? evenly(state, `${key}:start:cross${length}`, LETTERS.filter(near))
      : evenly(state, `${key}:start`, LETTERS);
  const starts = Array.from({ length: HEARD_WHITES }, (_, p) => p).filter((p) => nameAt(p) === letter);
  for (let tries = 0; tries < 2000; tries++) {
    const melody = walkFrom(state.random, pick(state.random, starts), length);
    if (hasShape(melody, shape) && ok(melody)) return melody;
  }
  throw new Error(`no melody of ${length} with ${shape} from ${letter}`);
}

/**
 * A listening question of T2.7: it plays once to its end before the answers open (a sound that
 * failed only asks to play again), then freely; after any answer the melody plays again with its
 * keys lighting (decision 4 of 18/12/2026).
 */
const hearing = (
  state: DrawState,
  melody: readonly number[],
  q: Pick<ListenQuestion, 'prompt' | 'options' | 'correctIndex'> & Partial<ListenQuestion>,
): ListenQuestion => ({
  kind: 'listen',
  index: state.index,
  sounds: [t2Sound(melody)],
  startLetter: nameAt(melody[0]!),
  melodyKeys: melody.map(heardKey),
  mustHear: true,
  replayAfterAnswer: true,
  ...q,
});
const namesOption = (melody: readonly number[]): ListenOption => ({ kind: 'names', value: melody.map(nameAt) });

/**
 * O14 · three notes always the same way from the given first one, and both ways possible from it
 * (Mi4–Sol5): the way and the first name balanced in the round.
 */
function monotonic(state: DrawState, key: string): { melody: number[]; other: number[] } {
  const way = evenly(state, `${key}:way`, [1, -1] as const);
  const letter = evenly(state, `${key}:start`, LETTERS);
  const start = pick(
    state.random,
    Array.from({ length: HEARD_WHITES }, (_, p) => p).filter(
      (p) => nameAt(p) === letter && heardIn(p - 2) && heardIn(p + 2),
    ),
  );
  const run = (w: number) => [start, start + w, start + 2 * w];
  return { melody: run(way), other: run(-way) };
}

/** A1 of O14 · "Começa no Ré. Qual sequência você ouviu?": the two ways, the heard one at `want`. */
const A1_O14: Family = {
  id: 'A1',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const { melody, other } = monotonic(state, 'A1');
    const options = want === 0 ? [melody, other] : [other, melody];
    return hearing(state, melody, { prompt: 'whichNames', options: options.map(namesOption), correctIndex: want });
  },
};

/** A2 · "Começa no Fá. Qual foi a última nota?": the two ends, never played before the answer. */
const A2: Family = {
  id: 'A2',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const { melody, other } = monotonic(state, 'A2');
    const ends = [melody.at(-1)!, other.at(-1)!];
    const options = (want === 0 ? ends : ends.reverse()).map((p) => namesOption([p]));
    return hearing(state, melody, { prompt: 'lastName', options, correctIndex: want });
  },
};

/**
 * Melodies of the same start and length as `melody`, each a walk of neighbours or the same note,
 * all different: they part from it after the first note or later (a common beginning, sheet §8).
 * With `alike` (O15), they repeat and turn back as it does, so "the one that turns" or "the one that
 * repeats" is no answer. The parting at the 3rd note or later is tried first for one of them, then
 * any (3 notes that turn have no other turning melody sharing 2 notes).
 */
function othersLike(
  random: Random,
  melody: readonly number[],
  count: number,
  sameKind: boolean,
): number[][] | undefined {
  const seen = new Set([melody.join()]);
  const others: number[][] = [];
  for (let tries = 0; tries < 5000 && others.length < count; tries++) {
    // the place where it parts: the 2nd note or later, the 3rd or later for one of them
    const from =
      others.length === 0 && melody.length > 2 && tries < 2500
        ? 2 + randomInt(random, melody.length - 2)
        : 1 + randomInt(random, melody.length - 1);
    const before = melody.slice(0, from);
    const at = before.at(-1)!;
    const turn = pick(
      random,
      MOVES.map((m) => at + m).filter((p) => heardIn(p) && p !== melody[from]),
    );
    const other = [...before, ...walkFrom(random, turn, melody.length - from)];
    const alike = repeats(other) === repeats(melody) && turns(other) === turns(melody);
    if ((sameKind && !alike) || seen.has(other.join())) continue;
    seen.add(other.join());
    others.push(other);
  }
  // not enough of them from this melody: the caller draws another one
  return others.length < count ? undefined : others;
}

/** A1 of O16 · 3 melodies of 4–5 notes to choose from, the heard one at `want`. */
const a1Like = (lengths: readonly number[], shapes: readonly Shape[]): Family => ({
  id: 'A1',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const shape = evenly(state, 'shape', shapes);
    const length = evenly(state, 'A1:length', lengths);
    for (let tries = 0; tries < 200; tries++) {
      const base = melodyOf(state, 'A1', length, shape);
      // review of 20/12: the 3 of the same kind (repeat, turn) and all with the round's shape, and
      // the heard one any of them, so neither the kind nor "the one sharing most with the others"
      // is the answer
      const found = othersLike(state.random, base, 2, true);
      if (!found) continue;
      const trio = [base, ...found];
      if (!trio.every((m) => hasShape(m, shape))) continue;
      const melody = pick(state.random, trio);
      const others = shuffle(
        state.random,
        trio.filter((m) => m !== melody),
      );
      const options = [...others.slice(0, want), melody, ...others.slice(want)];
      return hearing(state, melody, { prompt: 'whichNames', options: options.map(namesOption), correctIndex: want });
    }
    throw new Error('no melodies for A1');
  },
});

/**
 * The melodies of O15 (review of 20/12/2026): 3 or 4 notes, with a repeated note, a turn back, or
 * (4 notes) both; length and kind no longer tied. Strict kinds: "repeat" never turns, "turn" never
 * repeats.
 */
type O15Kind = 'repeat' | 'turn' | 'both';
const O15_PLANS: readonly (readonly [number, O15Kind])[] = [
  [3, 'repeat'],
  [3, 'turn'],
  [4, 'repeat'],
  [4, 'turn'],
  [4, 'both'],
];
const isKind = (m: readonly number[], kind: O15Kind) =>
  kind === 'repeat' ? repeats(m) && !turns(m) : kind === 'turn' ? turns(m) && !repeats(m) : repeats(m) && turns(m);
const places = (k: number) => Array.from({ length: k }, (_, i) => i);

/**
 * A1 of O15 · "Começa no Ré. Qual sequência você ouviu?": 3 melodies of the same start and length,
 * all of the same kind as the heard one (repeat, turn, both), so the kind is never the answer; 2
 * when only 2 such melodies exist (3 notes that turn: up and back, down and back), never a
 * distractor of another kind made up to fill a place. The place of the answer is balanced here,
 * apart for 2 and for 3 options.
 */
const A1_O15: Family = {
  id: 'A1',
  game: 'listen',
  modality: 'auditory',
  draw: ({ state }) => {
    const [length, kind] = evenly(state, 'A1:plan', O15_PLANS);
    for (let tries = 0; tries < 200; tries++) {
      const base = melodyOf(state, 'A1', length, 'any', (m) => isKind(m, kind));
      const found = othersLike(state.random, base, 2, true) ?? othersLike(state.random, base, 1, true);
      if (!found) continue;
      const trio = [base, ...found];
      const k = trio.length;
      const want = evenly(state, `A1:want:${k}`, places(k));
      // the heard one is any of them: the one the others part from is not always the answer
      const melody = pick(state.random, trio);
      const others = shuffle(
        state.random,
        trio.filter((m) => m !== melody),
      );
      const options = [...others.slice(0, want), melody, ...others.slice(want)];
      return hearing(state, melody, { prompt: 'whichNames', options: options.map(namesOption), correctIndex: want });
    }
    throw new Error('no melodies for A1 of O15');
  },
};

/**
 * A3 · "Começa no Mi. Ouça e escolha o nome que falta.": 3–4 notes, one hidden after the first,
 * inside or at the end (review of 20/12/2026). The options, low to high, are every name that keeps
 * it a melody of neighbours or the same note: 3 at the end or between two equal notes, 2 between
 * two neighbours (Ré ___ Mi: Ré or Mi), never a hidden note with only one name possible. The place
 * of the answer is balanced here, apart for 2 and for 3 options.
 */
const A3: Family = {
  id: 'A3',
  game: 'listen',
  modality: 'auditory',
  draw: ({ state }) => {
    const [length, kind] = evenly(state, 'A3:plan', O15_PLANS);
    for (let tries = 0; tries < 200; tries++) {
      const melody = melodyOf(state, 'A3', length, 'any', (m) => isKind(m, kind));
      const fillsAt = (g: number) => {
        const before = melody[g - 1]!;
        const after = melody[g + 1];
        const fits = [before - 1, before, before + 1].filter((p) => after === undefined || Math.abs(p - after) <= 1);
        // every name that fits must be playable: at the edge of the range the gap is not used, so
        // the options are always all the names that fit
        return fits.every(heardIn) ? fits : [];
      };
      const gaps = shuffle(
        state.random,
        places(melody.length).filter((g) => g > 0 && fillsAt(g).length >= 2),
      );
      if (gaps.length === 0) continue;
      const k = fillsAt(gaps[0]!).length;
      const want = evenly(state, `A3:want:${k}`, places(k));
      // a hidden place where the heard note is already the wanted option, or else the wanted name
      // put there (still a melody of neighbours or the same note)
      const same = gaps.filter((g) => fillsAt(g).length === k);
      const gap = same.find((g) => fillsAt(g).indexOf(melody[g]!) === want) ?? same[0]!;
      const fills = fillsAt(gap);
      const heard = melody.map((p, i) => (i === gap ? fills[want]! : p));
      return hearing(state, heard, {
        prompt: 'missingName',
        options: fills.map((p) => namesOption([p])),
        correctIndex: want,
        gapNames: heard.map((p, i) => (i === gap ? null : nameAt(p))),
      });
    }
    throw new Error('no melody for A3');
  },
};

/** The shapes of the 4 A4 of a round, in turn: a repeated note, a turn back, the Si–Dó, any. */
const A4_SHAPES: readonly Shape[] = ['repeat', 'turn', 'cross', 'any'];

/**
 * A4 · "Começa no Lá. Monte os nomes da melodia que você ouviu.": 4–5 notes, the first name given
 * and fixed; the bank of the 7 names, each usable again, silent until "Pronto". Only the places
 * after the first are graded (✓ all, ~ some, ✗ none).
 */
const A4: Family = {
  id: 'A4',
  game: 'sequence',
  modality: 'auditory',
  draw: ({ state }): SequenceQuestion => {
    const shape = evenly(state, 'A4:shape', A4_SHAPES);
    const melody = melodyOf(state, 'A4', evenly(state, 'A4:length', [4, 5] as const), shape);
    const names = melody.map(nameAt);
    return {
      kind: 'sequence',
      index: state.index,
      notes: melody.map(heardNote),
      cards: LETTERS,
      answer: names,
      reusableCards: true,
      given: names[0]!,
      partialFromOne: true,
      heard: t2Sound(melody),
    };
  },
};

/**
 * A5 · "Ouça a melodia. Qual tecla é a última?": 4–5 notes from the lit key (its name said); 3
 * keys numbered on the keyboard, ends the melody could reach, none played before the answer. The
 * right one is the lowest, middle or highest (`want`), and the nearest, middle or farthest from
 * the lit key, a third each, never tied: neither the place nor the distance is an answer without
 * listening.
 */
const A5: Family = {
  id: 'A5',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    // how near the lit key the right one is, among the 3: nearest, middle or farthest, about a third
    // each and never tied (review of 20/12: a melody's end tends to stay near its start). The middle
    // key in pitch can never be the farthest, so the lowest and highest are the farthest in half of
    // their items, which keeps the thirds over the level
    const rank = want === 1 ? evenly(state, 'A5:rank:middle', [0, 1]) : evenly(state, 'A5:rank:side', [2, 2, 0, 1]);
    const length = evenly(state, 'A5:length', [4, 5] as const);
    for (let tries = 0; tries < 2000; tries++) {
      const melody = melodyOf(state, 'A5', length, 'any');
      const [first] = melody as [number];
      const end = melody.at(-1)!;
      const reach = Array.from({ length: 2 * length - 1 }, (_, i) => first - (length - 1) + i).filter(
        (p) => heardIn(p) && p !== end,
      );
      const two = shuffle(state.random, reach).slice(0, 2);
      if (two.length < 2) continue;
      const keys = [...two, end].sort((a, b) => a - b);
      if (keys.indexOf(end) !== want) continue;
      const away = keys.map((p) => Math.abs(p - first));
      if (new Set(away).size < 3) continue;
      if ([...away].sort((a, b) => a - b).indexOf(away[keys.indexOf(end)]!) !== rank) continue;
      // 8 white keys from Dó, Mi, Fá or Si (no group of black keys cut), inside Dó4–Si5
      const from = shuffle(state.random, [0, 2, 3, 6]).find((f) => [first, ...keys].every((p) => p >= f && p < f + 8));
      if (from === undefined) continue;
      return hearing(state, melody, {
        prompt: 'lastKey',
        options: keys.map((p) => ({ kind: 'key' as const, value: heardKey(p) })),
        correctIndex: want,
        keyboard: { first: heardNote(from), whiteKeys: 8, labels: false, lit: [heardKey(first)] },
      });
    }
    throw new Error('no melody for A5');
  },
};

/** O15: turns back and repeated notes both heard in the round, in A1 and A3 (sheet §6). */
const o15Round = (questions: readonly V2Question[]) => {
  const heard = questions.map((q) => (q.question as ListenQuestion).melodyKeys!);
  return heard.some((m) => repeats(m)) && heard.some((m) => turns(m));
};

/** The name a question of T2 asks about (its answer, or the name asked), for the rule of repeats. */
export function targetName(q: TrailQuestion): Letter | undefined {
  if (q.kind === 'name') return q.options[q.correctIndex];
  if (q.kind === 'sequence') return 'given' in q ? q.given : undefined;
  if (q.kind === 'keyChoice') return q.letter;
  if (q.kind !== 'find') return undefined;
  if (q.prompt.type === 'note' || q.prompt.type === 'octave' || q.prompt.type === 'allNotes') return q.prompt.letter;
  if (q.prompt.type === 'between' || q.prompt.type === 'step') return letterOf(q.targets[0]!);
  return undefined;
}

/** "The same target name at most twice in a row" (sheet §3), by the name the question is about. */
const fewRepeats = (questions: readonly V2Question[]) => longestRun(questions.map((q) => targetName(q.question))) <= 2;

// ---- levels

/** A level: its objective, the YAML's competency for it, and its recipe. */
function level(objective: string, recipe: LevelSpec['recipe'], extra: Partial<LevelSpec> = {}): LevelSpec {
  return {
    objective,
    objectiveCompetencies: T2_OBJECTIVE_COMPETENCIES[objective] ?? [],
    // N3 of T2.4 keeps its objective of origin (O03–O05), with that objective's competencies
    originCompetencies: T2_OBJECTIVE_COMPETENCIES,
    // each family records its own (approved table): nothing for every question
    evidencedByAll: [],
    recipe,
    ...extra,
  };
}

/** The levels of T2 in version 2.0, part by part. */
/**
 * T2.8 · Revisão (O17, O18): one question of each family the YAML lists, each kept with its
 * objective of origin (`familyOriginOverrides`), that objective's competencies and its modality; the
 * review creates no competency of its own (sheet §6, "transversal"). The families are the same
 * generators as at the origin, so O17 recalls the stimuli already worked; O18 draws new ones from
 * the hardest version of each (all 7 names, 15 white keys, 4–5 notes heard), never a copy of an item
 * seen. G1 and G3 stay preparatory evidence of C06 (documented, like at the origin).
 */
function review(objective: string, recipe: LevelSpec['recipe']): LevelSpec {
  return {
    objective,
    objectiveCompetencies: [],
    originCompetencies: T2_OBJECTIVE_COMPETENCIES,
    evidencedByAll: [],
    recipe,
    check: fewRepeats,
  };
}

/** O17: T2.1–T2.7 recalled, listening included. */
const O17 = review('T2-O17', [
  { family: recording(G1), id: 'G1', count: 1, origin: 'T2-O01' },
  { family: recording(G3), id: 'G3', count: 1, origin: 'T2-O01' },
  { family: recording(D1), id: 'D1', count: 1, origin: 'T2-O02' },
  { family: recording(l1(LETTERS)), id: 'L1', count: 1, origin: 'T2-O05' },
  { family: recording(n1(undefined)), id: 'N1', count: 1, origin: 'T2-O08' },
  { family: recording(beside('V1', 'circle')), id: 'V1', count: 1, origin: 'T2-O10' },
  { family: recording(V4), id: 'V4', count: 1, origin: 'T2-O11' },
  { family: recording(r1(LETTERS)), id: 'R1', count: 1, origin: 'T2-O13' },
  { family: recording(A1_O15), id: 'A1', count: 1, origin: 'T2-O15' },
  { family: recording(A2), id: 'A2', count: 1, origin: 'T2-O14' },
]);

/** O18: the same knowledge in new stretches, registers and melodies; listening as reference. */
const O18 = review('T2-O18', [
  { family: recording(G3), id: 'G3', count: 1, origin: 'T2-O01' },
  { family: recording(D1), id: 'D1', count: 1, origin: 'T2-O02' },
  { family: recording(l1(LETTERS)), id: 'L1', count: 1, origin: 'T2-O05' },
  { family: recording(n1(undefined)), id: 'N1', count: 1, origin: 'T2-O08' },
  { family: recording(V5), id: 'V5', count: 1, origin: 'T2-O11' },
  { family: recording(r1(LETTERS)), id: 'R1', count: 1, origin: 'T2-O13' },
  { family: recording(r3(LETTERS)), id: 'R3', count: 1, origin: 'T2-O13' },
  { family: recording(a1Like([4, 5], ['repeat', 'turn', 'cross'])), id: 'A1', count: 1, origin: 'T2-O16' },
  { family: recording(A4), id: 'A4', count: 1, origin: 'T2-O16' },
  { family: recording(A5), id: 'A5', count: 1, origin: 'T2-O16' },
]);

export const T2_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T2.1': [
    level('T2-O01', [
      { family: recording(G1), id: 'G1', count: 3 },
      { family: recording(G2), id: 'G2', count: 3 },
      { family: recording(G3), id: 'G3', count: 4 },
    ]),
  ],
  'T2.2': [
    level(
      'T2-O02',
      [
        { family: recording(D1), id: 'D1', count: 4 },
        { family: recording(D2), id: 'D2', count: 4 },
        { family: recording(D3), id: 'D3', count: 2, yesNo: true },
      ],
      // the YAML's `fixedTargetNameException`: every question is about the Dó
      { fixedTargetName: true },
    ),
  ],
  'T2.3': [
    level(
      'T2-O03',
      [
        { family: recording(l1(AROUND_2)), id: 'L1', count: 4 },
        { family: recording(l2(AROUND_2, AROUND_2)), id: 'L2', count: 3 },
        { family: recording(whichKey('L3', AROUND_2)), id: 'L3', count: 3 },
      ],
      { check: fewRepeats },
    ),
    level(
      'T2-O04',
      [
        { family: recording(l1(AROUND_3)), id: 'L1', count: 4 },
        // Dó, Ré and Mi are already taught: "entre o Mi e o Sol", "logo antes do Dó"
        { family: recording(l2(AROUND_3, LETTERS)), id: 'L2', count: 3 },
        { family: recording(whichKey('L3', AROUND_3)), id: 'L3', count: 3 },
      ],
      { check: fewRepeats },
    ),
    level(
      'T2-O05',
      [
        { family: recording(l1(LETTERS)), id: 'L1', count: 4 },
        { family: recording(l2(LETTERS, LETTERS)), id: 'L2', count: 3 },
        { family: recording(whichKey('L3', LETTERS)), id: 'L3', count: 3 },
      ],
      { check: fewRepeats },
    ),
  ],
  'T2.4': [
    level(
      'T2-O06',
      [
        { family: recording(n1(AROUND_2)), id: 'N1', count: 6 },
        { family: recording(n2(AROUND_2)), id: 'N2', count: 2, yesNo: true },
        // the inverse operation: evidence of localization of O03, not of naming
        { family: recording(whichKey('N3', AROUND_2)), id: 'N3', count: 2, origin: 'T2-O03' },
      ],
      { check: fewRepeats },
    ),
    level(
      'T2-O07',
      [
        { family: recording(n1(AROUND_3)), id: 'N1', count: 6 },
        { family: recording(n2(AROUND_3)), id: 'N2', count: 2, yesNo: true },
        { family: recording(whichKey('N3', AROUND_3)), id: 'N3', count: 2, origin: 'T2-O04' },
      ],
      { check: fewRepeats },
    ),
    level(
      'T2-O08',
      [
        { family: recording(n1(undefined)), id: 'N1', count: 6 },
        { family: recording(n2(LETTERS)), id: 'N2', count: 2, yesNo: true },
        { family: recording(whichKey('N3', LETTERS)), id: 'N3', count: 2, origin: 'T2-O05' },
      ],
      { check: fewRepeats },
    ),
  ],
  'T2.5': [
    level(
      'T2-O09',
      [
        { family: recording(beside('V1', 'line')), id: 'V1', count: 4 },
        { family: recording(beside('V2', 'line')), id: 'V2', count: 4 },
        { family: recording(middle('line')), id: 'V3', count: 2 },
      ],
      { check: fewRepeats },
    ),
    level(
      'T2-O10',
      [
        { family: recording(beside('V1', 'circle')), id: 'V1', count: 4 },
        { family: recording(beside('V2', 'circle')), id: 'V2', count: 4 },
        { family: recording(middle('circle')), id: 'V3', count: 2 },
      ],
      { check: fewRepeats },
    ),
    level(
      'T2-O11',
      [
        { family: recording(V4), id: 'V4', count: 4 },
        // around the circle, no crossing required: the runs of V4 and V5 cross in part of the items
        { family: recording(beside('V1', 'circle', false)), id: 'V1', count: 2 },
        { family: recording(beside('V2', 'circle', false)), id: 'V2', count: 1 },
        { family: recording(V5), id: 'V5', count: 3 },
      ],
      { check: fewRepeats },
    ),
  ],
  'T2.6': [
    level(
      'T2-O12',
      [
        { family: recording(r1(DO_SOL)), id: 'R1', count: 6 },
        { family: recording(r2(DO_SOL)), id: 'R2', count: 2 },
        { family: recording(r3(DO_SOL)), id: 'R3', count: 2 },
      ],
      // the Dó and the Sol only: a name comes back often, but never 3 times in a row
      { check: fewRepeats },
    ),
    level(
      'T2-O13',
      [
        { family: recording(r1(LETTERS)), id: 'R1', count: 4 },
        { family: recording(r2(LETTERS)), id: 'R2', count: 3 },
        { family: recording(r3(LETTERS)), id: 'R3', count: 3 },
      ],
      { check: fewRepeats },
    ),
  ],
  'T2.7': [
    level('T2-O14', [
      { family: recording(A1_O14), id: 'A1', count: 6 },
      { family: recording(A2), id: 'A2', count: 4 },
    ]),
    level(
      'T2-O15',
      [
        { family: recording(A1_O15), id: 'A1', count: 6 },
        { family: recording(A3), id: 'A3', count: 4 },
      ],
      { check: o15Round },
    ),
    level('T2-O16', [
      { family: recording(A4), id: 'A4', count: 4 },
      { family: recording(a1Like([4, 5], ['repeat', 'turn', 'cross'])), id: 'A1', count: 4 },
      { family: recording(A5), id: 'A5', count: 2 },
    ]),
  ],
  'T2.8': [O17, O18],
};
