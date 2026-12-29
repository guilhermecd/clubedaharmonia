/**
 * T11 · Escalas menores: what the families of every part share (sheet
 * `docs/trilha/T11-escalas-menores/FICHA.md`, v1.1).
 *
 * - The tonic of each question goes in turn: one its family did not use yet in the round and, among
 *   them, one the round did not use yet ("priorizar todas as tônicas do nível ao longo da rodada").
 * - The register heard moves from question to question, never inside a comparison.
 */
import { type Clef, midiOf, type PitchedNote } from '@clube/theory';
import { type DrawState, evenly, one } from '../drawing';
import type { Family, FamilyDraw } from '../v2/rounds';
import { MINOR_SCALES, type MinorId } from './minor-scales';

/** The minor scales a family draws from. */
export type Tonics = readonly MinorId[];

/** How many times something came in the round, and one more. */
const count = (state: DrawState, key: string) => state.turns.get(key) ?? 0;
const add = (state: DrawState, key: string) => state.turns.set(key, count(state, key) + 1);

/** One of the values used least by the family in the round and, among them, least by the round. */
export function leastUsed<T extends string | number>(
  state: DrawState,
  family: string,
  what: string,
  values: readonly T[],
): T {
  const own = (v: T) => count(state, `T11:${family}:${what}:${v}`);
  const all = (v: T) => count(state, `T11:${what}:${v}`);
  const cost = (v: T) => own(v) * 100 + all(v);
  const least = Math.min(...values.map(cost));
  const value = one(
    state,
    values.filter((v) => cost(v) === least),
  );
  add(state, `T11:${family}:${what}:${value}`);
  add(state, `T11:${what}:${value}`);
  return value;
}

/** The tonic of a question. */
export const tonicFor = ({ state }: FamilyDraw, family: string, tonics: Tonics = MINOR_SCALES): MinorId =>
  leastUsed(state, family, 'tonic', tonics);

/** The way of a question: up and down in turn, or the only one the level has. */
export const wayFor = ({ state }: FamilyDraw, family: string, ways: readonly ('up' | 'down')[] = ['up', 'down']) =>
  evenly(state, `T11:${family}:way`, ways);

/** The clef of a question: each family splits its own, the round as evenly as it can. */
export const clefFor = ({ state }: FamilyDraw, family: string): Clef =>
  leastUsed(state, family, 'clef', ['treble', 'bass'] as const);

/** The lowest and the highest key heard (sheet: Dó2 to Dó6). */
const LOW = 36;
const HIGH = 84;
/** The first note heard is below Dó5 (sheet, "Ouça e responda"). */
const FIRST_BELOW = 72;

/**
 * The keys of some runs of one comparison moved together by whole octaves, so every one fits the
 * range heard and starts below Dó5: the names stay the tonic's, the register is another one in turn.
 */
export function inRegister(
  { state }: FamilyDraw,
  family: string,
  tonic: MinorId,
  runs: readonly (readonly PitchedNote[])[],
): number[][] {
  const keys = runs.map((run) => run.map(midiOf));
  const all = keys.flat();
  const moves = [-36, -24, -12, 0, 12, 24, 36].filter(
    (m) =>
      Math.min(...all) + m >= LOW && Math.max(...all) + m <= HIGH && keys.every((run) => run[0]! + m < FIRST_BELOW),
  );
  const move = leastUsed(state, `${family}:${tonic}`, 'register', moves);
  return keys.map((run) => run.map((k) => k + move));
}

/** A family of T11: its code, its game, how it is drawn and how many options it has. */
export const family = (
  id: string,
  game: Family['game'],
  draw: (input: FamilyDraw) => ReturnType<Family['draw']>,
  options?: number,
): Family => ({ id, game, ...(options ? { options } : {}), draw });
