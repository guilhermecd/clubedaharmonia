/**
 * T12 · Tríades e cifras: what every family shares (sheet `docs/trilha/T12-triades-e-cifras/FICHA.md`).
 */
import type { PitchedNote, Triad, TriadPart } from '@clube/theory';
import { midiOf, TRIAD_PARTS, TRIAD_QUALITIES, triadNotes } from '@clube/theory';
import { type DrawState, evenly, one, placed } from '../drawing';
import type { FindPrompt, FindQuestion } from '../keyboard/questions';
import { keysView } from '../keyboard/windows';
import { eachPlaceOnce } from '../recipe';
import type { Family, FamilyDraw } from '../v2/rounds';
import type { ChordAsk, ChordClaim, ChordOption, ChordQuestion, ChordVisual, ChordWord } from './questions';

/** A family of T12. With `fixedOrder`, the place of the right answer decides what is asked. */
export const family = (
  id: string,
  game: Family['game'],
  draw: Family['draw'],
  options?: number,
  fixedOrder = false,
): Family => ({
  id,
  game,
  ...(options ? { options } : {}),
  ...(options && fixedOrder ? { positions: eachPlaceOnce(options) } : {}),
  draw,
});

/** A question of Relâmpago. */
export const lightning = (
  { state }: FamilyDraw,
  ask: ChordAsk,
  options: readonly ChordOption[],
  correctIndex: number,
  more: Partial<ChordQuestion> = {},
): ChordQuestion => ({ kind: 'chord', index: state.index, ask, options, correctIndex, ...more });

/** A question of Relâmpago with the wrong options shuffled around the right one. */
export const choice = (
  input: FamilyDraw,
  ask: ChordAsk,
  right: ChordOption,
  wrong: readonly ChordOption[],
  more: Partial<ChordQuestion> = {},
): ChordQuestion => lightning(input, ask, placed(input.state, input.want, right, wrong), input.want, more);

/** Ache o erro: four cards, the wrong one at `want`. */
export const spot = (
  input: FamilyDraw,
  ask: ChordAsk,
  wrong: ChordOption,
  right: readonly ChordOption[],
  more: Partial<ChordQuestion> = {},
): ChordQuestion => choice(input, ask, wrong, right, { ...more, spot: true });

export const card = (visual: ChordVisual, claim: ChordClaim): ChordOption => ({ kind: 'card', visual, claim });
export const word = (value: ChordWord): ChordOption => ({ kind: 'word', value });
export const names = (notes: readonly PitchedNote[]): ChordOption => ({ kind: 'names', notes });

export const PART_WORDS = TRIAD_PARTS.map(word);
/** Maior, menor, diminuta, aumentada: the order of the sheet and of the screens. */
export const QUALITY_WORDS = TRIAD_QUALITIES.map(word);

/** The note a part of the triad is. */
export const partOf = (triad: Triad, part: TriadPart) => triadNotes(triad)[TRIAD_PARTS.indexOf(part)]!;

/** An octave for the root of a chord on the keyboard, Lá2 to Sol4: every key fits the range heard. */
export function rootOnKeys(state: DrawState, root: PitchedNote['note'], id: string): PitchedNote {
  const octaves = [2, 3, 4].filter((octave) => {
    const key = midiOf({ note: root, octave });
    return key >= 48 && key <= 67;
  });
  return {
    note: root,
    octave: octaves.length > 1 ? evenly(state, `${id}:octave:${root.letter}`, octaves) : octaves[0]!,
  };
}

/** Ache no instrumento: the keys of a chord, chosen together and sent with "Pronto". */
export const findKeys = (
  state: DrawState,
  prompt: Extract<FindPrompt, { type: 'chord' | 'heardChord' }>,
  targets: readonly number[],
  reach: readonly number[],
): FindQuestion => {
  const from = midiOf(prompt.from);
  return {
    kind: 'find',
    index: state.index,
    keyboard: keysView(state, [from, ...targets, ...reach], [from]),
    prompt,
    taps: 1,
    targets,
    multiSelect: true,
    confirm: true,
  };
};

/** The items of a list in turn, a different one each time while there are. */
export const pairOf = <T>(state: DrawState, items: readonly T[]): [T, T] => {
  const first = one(state, items);
  return [
    first,
    one(
      state,
      items.filter((i) => i !== first),
    ),
  ];
};
