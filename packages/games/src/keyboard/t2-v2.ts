/**
 * T2 · Notas no teclado, version 2.0 (sheet
 * `docs/trilha/T2-notas-no-teclado/revisao-v2.0/FICHA.md`, §3 to §8, and its
 * `CONFIGURACAO.yaml`): the families of questions and the recipe of each level. Built part by
 * part (plan in `docs/implementacao-v2/fase-4-t2.md`); the active version of T2 stays 1.0
 * (`keyboard/t2.ts`) until the owner switches it on.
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
 * Competencies (decisions of 18/12/2026, `fase-4-t2.md` §1): the T2 YAML has no list of possible
 * competencies per family, so each family records what the approved table gives it, and that
 * table is also its upper bound (`possibleCompetencies`). G1–G3 are preparatory evidence of C06
 * (orientation by the groups of black keys, not knowledge of names): documented here and in the
 * phase record, and not marked with `preparatory`, which qualifies the C08 of T3 only.
 */
import { type Letter, groupKeys, keyboard, midiOf, pitchedNote, whiteKeyNote } from '@clube/theory';
import { type DrawState, evenly } from '../drawing';
import { pick } from '../random';
import { type Family, type LevelSpec, withEvidence } from '../v2/rounds';
import type { FindPrompt, FindQuestion, KeyAnswer, KeyAsk, KeyChoiceQuestion, KeyboardView } from './questions';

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
};

/** The families whose C06 is preparatory: orientation by the groups, not the names (decision 1). */
export const T2_PREPARATORY_FAMILIES: readonly string[] = ['G1', 'G2', 'G3'];

/** The competency of each objective, as the T2 YAML gives it (`competence` of each level). */
export const T2_OBJECTIVE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  'T2-O01': ['C06'],
  'T2-O02': ['C06'],
};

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

function find(state: DrawState, view: KeyboardView, prompt: FindPrompt, targets: readonly number[], natural = false) {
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
    ...(natural ? { naturalOnly: true } : {}),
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

// ---- T2.1 Teclas brancas e pretas (O01)

/** G1 · "Toque num grupo de 3 teclas pretas": any key of the whole group of that size. */
const G1: Family = {
  id: 'G1',
  game: 'find',
  draw: ({ state }) => {
    const size = evenly(state, 'G1:size', [2, 3] as const);
    const view = stretch8(state, 'G1', INTRO_STARTS);
    return find(state, view, { type: 'group', size }, groupOn(view, size));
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
    return find(state, view, { type: 'note', letter: 'C' }, [theC(view)], true);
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
    return find(state, view, { type: 'step', letter: 'C', direction }, [neighbour], true);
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
  draw: ({ state, want }) => {
    const view = stretch8(state, 'D3', ASSESSMENT_STARTS);
    const letter = want === 0 ? 'C' : evenly(state, 'D3:other', ['D', 'F', 'B'] as const);
    const lit = [pick(state.random, whitesNamed(view, letter))];
    return keyChoice(state, 'isKey', { ...view, lit }, ['yes', 'no'], want, 'C');
  },
};

// ---- levels

/** A level: its objective, the YAML's competency for it, and its recipe. */
function level(objective: string, recipe: LevelSpec['recipe'], extra: Partial<LevelSpec> = {}): LevelSpec {
  return {
    objective,
    objectiveCompetencies: T2_OBJECTIVE_COMPETENCIES[objective] ?? [],
    // each family records its own (approved table): nothing for every question
    evidencedByAll: [],
    recipe,
    ...extra,
  };
}

/** The levels of T2 in version 2.0, part by part. */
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
};
