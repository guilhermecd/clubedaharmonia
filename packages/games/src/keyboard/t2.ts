/**
 * Stage T2 · Notas no teclado (sheet `docs/trilha/T2-notas-no-teclado/FICHA.md`): the question types
 * of each part and level. Ache no instrumento (T2.1, T2.2, T2.3, T2.6) and Relâmpago without a
 * staff (T2.4 lit keys, T2.5 only text). T2.7 (Ouça e responda) comes with the listen game.
 *
 * Rules from the sheet:
 * - names only Dó … Si; black keys have no name (sharps and flats wait for T9);
 * - the 4 Relâmpago options are always neighbours of the right one, at a random place;
 * - a keyboard that moves never cuts a group of black keys at its edges: half a group of 3
 *   looks like a group of 2, and "o Dó mora à esquerda das 2 pretas" would lead to a wrong key.
 *   Only Dó, Mi, Fá and Si start such a keyboard (8 or 15 white keys);
 * - where a keyboard moves, the right key is never always the same one on screen.
 */
import {
  LETTERS,
  type Letter,
  diatonicShift,
  groupKeys,
  keyboard,
  midiOf,
  nextLetter,
  parsePitchedNote,
  pitchedNote,
  whiteKeyNote,
} from '@clube/theory';
import { type DrawState, type QuestionType, half, pickVaried } from '../drawing';
import { type Random, pick, randomInt } from '../random';
import type {
  FindPrompt,
  FindQuestion,
  KeyAnswer,
  KeyAsk,
  KeyChoiceQuestion,
  KeyboardView,
  NameQuestion,
  NameStimulus,
} from './questions';

/** Questions 1 to 5 of T2.3 levels 1 and 2 show the names on the keys; from the 6th on they go. */
export const LABELED_QUESTIONS = 5;

const ONE_OCTAVE: KeyboardView = { first: parsePitchedNote('C4'), whiteKeys: 7, labels: false, lit: [] };

/** A keyboard that starts somewhere else at each question. */
function moved(state: DrawState, starts: readonly string[], whiteKeys: number): KeyboardView {
  const options = starts.map(parsePitchedNote).filter((n) => midiOf(n) !== state.lastFirst);
  const first = pick(state.random, options);
  state.lastFirst = midiOf(first);
  return { first, whiteKeys, labels: false, lit: [] };
}
/** T2.1: the Dó may start it, since the part does not ask for the Dó by name. */
const STARTS_T21 = ['B3', 'C4', 'E4', 'F4'];
/** T2.2 and T2.4 level 3: never on the Dó, or it would always be the first key. */
const STARTS_NOT_C = ['B3', 'E4', 'F4'];
/** T2.6, 15 white keys: 3 Dós from the Dó, 2 from the others. */
const STARTS_2_OCTAVES = ['B3', 'E3', 'F3'];

/** MIDI number of a natural note in an octave. */
const keyOf = (letter: Letter, octave: number) => midiOf(pitchedNote(letter, octave));
const letterOf = (midi: number) => whiteKeyNote(midi)?.note.letter;
const keysOf = (view: KeyboardView) => keyboard(view.first, view.whiteKeys).map((k) => k.midi);
/** The keys of a keyboard with this name, from the lowest. */
const keysNamed = (view: KeyboardView, letter: Letter) => keysOf(view).filter((k) => letterOf(k) === letter);
/** The white key `steps` away. */
const whiteFrom = (midi: number, steps: number) => midiOf(diatonicShift(whiteKeyNote(midi)!, steps));

function find(state: DrawState, view: KeyboardView, prompt: FindPrompt, targets: readonly number[]): FindQuestion {
  return {
    kind: 'find',
    index: state.index,
    keyboard: view,
    prompt,
    taps: prompt.type === 'allNotes' ? targets.length : 1,
    targets,
  };
}

function keyChoice(
  state: DrawState,
  ask: KeyAsk,
  view: KeyboardView,
  options: readonly KeyAnswer[],
  right: KeyAnswer,
  letter?: Letter,
): KeyChoiceQuestion {
  return {
    kind: 'keyChoice',
    index: state.index,
    ask,
    keyboard: view,
    ...(letter ? { letter } : {}),
    options,
    correctIndex: options.indexOf(right),
  };
}

/** 4 names in circle order with the right one at a random place: Ré · Mi · Fá · Sol. */
export function neighbourOptions(random: Random, right: Letter): { options: Letter[]; correctIndex: number } {
  const correctIndex = randomInt(random, 4);
  const options = Array.from({ length: 4 }, (_, i) => nextLetter(right, i - correctIndex));
  return { options, correctIndex };
}

function name(state: DrawState, stimulus: NameStimulus, right: Letter): NameQuestion {
  return { kind: 'name', index: state.index, stimulus, ...neighbourOptions(state.random, right) };
}

// ---- T2.1 Teclas brancas e pretas

/** The black keys of the whole groups of a size on this keyboard. */
const groupsOn = (view: KeyboardView, size: 2 | 3) => {
  const keys = new Set(keysOf(view));
  return [3, 4, 5].map((octave) => groupKeys({ size, octave })).filter((group) => group.every((k) => keys.has(k)));
};

const T21: readonly QuestionType[] = [
  {
    draw: (state) => {
      const size = half(state, 'group') ? 2 : 3;
      const view = moved(state, STARTS_T21, 8);
      return find(state, view, { type: 'group', size }, groupsOn(view, size).flat());
    },
  },
  {
    draw: (state) => {
      const size = half(state, 'count') ? 2 : 3;
      const view = moved(state, STARTS_T21, 8);
      const lit = pick(state.random, groupsOn(view, size));
      return keyChoice(state, 'countBlacks', { ...view, lit }, ['2', '3'], size === 2 ? '2' : '3');
    },
  },
  {
    draw: (state) => {
      const view = moved(state, STARTS_T21, 8);
      // the Dó, whose name only comes in T2.2
      const right = whiteBeside(view, 'C');
      return find(state, view, { type: 'neighbor', side: 'left', size: 2 }, [right]);
    },
  },
  {
    draw: (state) => {
      const view = moved(state, STARTS_T21, 8);
      return find(state, view, { type: 'inside', size: 2 }, [whiteBeside(view, 'D')]);
    },
  },
];
/** The Dó or the Ré of the group of 2 that is on the keyboard. */
function whiteBeside(view: KeyboardView, letter: 'C' | 'D'): number {
  const [firstBlack] = groupsOn(view, 2)[0]!;
  return letter === 'C' ? firstBlack! - 1 : firstBlack! + 1;
}

// ---- T2.2 Ache o Dó

const T22: readonly QuestionType[] = [
  {
    draw: (state) => {
      const view = moved(state, STARTS_NOT_C, 8);
      return find(state, view, { type: 'note', letter: 'C' }, keysNamed(view, 'C'));
    },
  },
  {
    yesNo: true,
    draw: (state) => {
      const view = moved(state, STARTS_NOT_C, 8);
      const isC = half(state, 'isC');
      // the Si and the Ré are beside it; the Fá also has a group of black keys on its right
      const letter = isC ? 'C' : pick(state.random, ['D', 'F', 'B'] as const);
      const lit = [pick(state.random, keysNamed(view, letter))];
      return keyChoice(state, 'isKey', { ...view, lit }, ['yes', 'no'], isC ? 'yes' : 'no', 'C');
    },
  },
  ...([1, -1] as const).map((step): QuestionType => ({
    draw: (state) => {
      const view = moved(state, STARTS_NOT_C, 8);
      const prompt: FindPrompt = { type: 'step', letter: 'C', direction: step === 1 ? 'up' : 'down' };
      return find(state, view, prompt, [whiteFrom(keysNamed(view, 'C')[0]!, step)]);
    },
  })),
];

// ---- T2.3 Toque a nota

/** Two lit keys, "Tecla 1" on the left: which one is `letter`? */
function whichKey(
  state: DrawState,
  view: KeyboardView,
  letters: readonly Letter[],
  named: (letter: Letter) => number,
): KeyChoiceQuestion {
  const letter = pickVaried(state, letters, (l) => l);
  const right = named(letter);
  // the other key is at most 3 white keys away
  const others = letters.map(named).filter((k) => k !== right && Math.abs(whiteDistance(k, right)) <= 3);
  const wantsFirst = half(state, 'key1');
  const sides = others.filter((k) => k > right === wantsFirst);
  const other = pick(state.random, sides.length > 0 ? sides : others);
  const lit = [right, other].sort((a, b) => a - b);
  return keyChoice(state, 'whichKey', { ...view, lit }, ['key1', 'key2'], lit[0] === right ? 'key1' : 'key2', letter);
}
const whiteDistance = (a: number, b: number) => {
  let steps = 0;
  for (let at = Math.min(a, b); at < Math.max(a, b); at = whiteFrom(at, 1)) steps++;
  return steps;
};

function t23(letters: readonly Letter[], withLabels: boolean): readonly QuestionType[] {
  const view = (state: DrawState): KeyboardView => ({
    ...ONE_OCTAVE,
    labels: withLabels && state.index < LABELED_QUESTIONS,
  });
  return [
    {
      draw: (state) => {
        const letter = pickVaried(state, letters, (l) => l);
        return find(state, view(state), { type: 'note', letter }, [keyOf(letter, 4)]);
      },
    },
    {
      draw: (state) => {
        // both neighbours are on the keyboard: never the Dó or the Si, at its ends
        const inside = letters.filter((l) => l !== 'C' && l !== 'B');
        const letter = pickVaried(state, inside, (l) => l);
        const prompt: FindPrompt = { type: 'between', low: nextLetter(letter, -1), high: nextLetter(letter) };
        return find(state, view(state), prompt, [keyOf(letter, 4)]);
      },
    },
    {
      // with the names written on the keys there would be nothing to find
      from: withLabels ? LABELED_QUESTIONS : 0,
      draw: (state) => whichKey(state, ONE_OCTAVE, letters, (l) => keyOf(l, 4)),
    },
  ];
}

const AROUND_2: readonly Letter[] = ['C', 'D', 'E'];
const AROUND_3: readonly Letter[] = ['F', 'G', 'A', 'B'];

// ---- T2.4 Que nota é esta? (lit keys)

function t24(letters: readonly Letter[], moves: boolean): readonly QuestionType[] {
  const view = (state: DrawState) => (moves ? moved(state, STARTS_NOT_C, 8) : ONE_OCTAVE);
  return [
    {
      draw: (state) => {
        const shown = view(state);
        const letter = pickVaried(state, letters, (l) => l);
        const lit = [pick(state.random, keysNamed(shown, letter))];
        return name(state, { type: 'key', keyboard: { ...shown, lit } }, letter);
      },
    },
    {
      draw: (state) => {
        const shown = view(state);
        return whichKey(state, shown, letters, (l) => keysNamed(shown, l)[0]!);
      },
    },
    {
      yesNo: true,
      draw: (state) => {
        const shown = view(state);
        const asked = pickVaried(state, letters, (l) => l);
        const isIt = half(state, 'isKey');
        // else a neighbour of the note asked
        const near = [nextLetter(asked, -1), nextLetter(asked)].filter((l) => letters.includes(l));
        const letter = isIt ? asked : pick(state.random, near);
        const lit = [pick(state.random, keysNamed(shown, letter))];
        return keyChoice(state, 'isKey', { ...shown, lit }, ['yes', 'no'], isIt ? 'yes' : 'no', asked);
      },
    },
  ];
}

// ---- T2.5 Antes e depois (only text)

/** "Que nota vem depois do Mi?" / "antes do Mi?"; `round`: after the Si comes the Dó. */
function beside(type: 'after' | 'before', round: boolean): QuestionType {
  const step = type === 'after' ? 1 : -1;
  const edge = type === 'after' ? 'B' : 'C';
  const given = round ? LETTERS : LETTERS.filter((l) => l !== edge);
  return {
    draw: (state) => {
      const letter = pickVaried(state, given, (l) => nextLetter(l, step));
      return name(state, { type, letter }, nextLetter(letter, step));
    },
  };
}
/** "Que nota mora entre o Ré e o Fá?" */
function between(round: boolean): QuestionType {
  const answers = round ? LETTERS : LETTERS.filter((l) => l !== 'C' && l !== 'B');
  return {
    draw: (state) => {
      const letter = pickVaried(state, answers, (l) => l);
      return name(state, { type: 'between', low: nextLetter(letter, -1), high: nextLetter(letter) }, letter);
    },
  };
}
/** 4 names going up or down with one missing inside: "Dó, Ré, __, Fá". */
function gap(step: 1 | -1): QuestionType {
  return {
    draw: (state) => {
      const at = 1 + randomInt(state.random, 2);
      const start = pickVaried(state, LETTERS, (l) => nextLetter(l, at * step));
      const run = Array.from({ length: 4 }, (_, i) => nextLetter(start, i * step));
      return name(state, { type: 'gap', sequence: run.map((l, i) => (i === at ? null : l)) }, run[at]!);
    },
  };
}

// ---- T2.6 Os nomes se repetem (two octaves)

function t26(letters: readonly Letter[]): readonly QuestionType[] {
  const twoOctaves = (state: DrawState, fromC: boolean): KeyboardView =>
    fromC ? { ...moved(state, ['C3'], 15) } : moved(state, STARTS_2_OCTAVES, 15);
  const octave = (direction: 'up' | 'down'): QuestionType => ({
    draw: (state) => {
      const view = twoOctaves(state, randomInt(state.random, 4) === 0 && state.lastFirst !== 48);
      const letter = pickVaried(state, letters, (l) => l);
      const keys = keysNamed(view, letter);
      // the first name of the keyboard is there 3 times: the lit one leaves only one on that side
      const [lit, right] = direction === 'up' ? [keys.at(-2)!, keys.at(-1)!] : [keys[1]!, keys[0]!];
      return find(state, { ...view, lit: [lit] }, { type: 'octave', letter, direction }, [right]);
    },
  });
  const fromC = (state: DrawState, key: string) => {
    state.recent.push('C');
    if (state.lastFirst === 48) delete state.lastFirst;
    return half(state, key);
  };
  return [
    octave('down'),
    octave('up'),
    {
      draw: (state) => {
        const three = fromC(state, 'countNotes');
        return keyChoice(state, 'countNotes', twoOctaves(state, three), ['2', '3'], three ? '3' : '2', 'C');
      },
    },
    {
      draw: (state) => {
        const view = twoOctaves(state, fromC(state, 'allNotes'));
        return find(state, view, { type: 'allNotes', letter: 'C' }, keysNamed(view, 'C'));
      },
    },
  ];
}

/** The question types of each part of T2 (level 1 first). */
export const T2_TYPES: Readonly<Record<string, readonly (readonly QuestionType[])[]>> = {
  'T2.1': [T21],
  'T2.2': [T22],
  'T2.3': [t23(AROUND_2, true), t23(AROUND_3, true), t23(LETTERS, false)],
  'T2.4': [t24(AROUND_2, false), t24(AROUND_3, false), t24(LETTERS, true)],
  'T2.5': [
    [beside('after', false), beside('before', false), between(false)],
    [beside('after', true), beside('before', true), between(true)],
    [gap(1), gap(-1), beside('after', true), beside('before', true)],
  ],
  'T2.6': [t26(['C', 'G']), t26(LETTERS)],
};
