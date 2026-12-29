/** The names offered when a question asks which note sounds. */
import { LETTERS, midiOf, pitchedNote, type PitchedNote } from '@clube/theory';
import { shuffle } from '../random';
import type { FamilyDraw } from '../v2/rounds';
import { isWhiteAltered, nameKey, nameOf } from './names';
import type { NoteName, PitchOption } from './questions';

/** The right option at `want`, the others shuffled around it. */
export function around<T>(input: FamilyDraw, right: T, others: readonly T[]): T[] {
  const rest = shuffle(input.state.random, others);
  return [...rest.slice(0, input.want), right, ...rest.slice(input.want)];
}

/**
 * Four names for "Que nota soa aqui?": the right one, the same letter with the other signs (without
 * Mi♯, Fá♭, Si♯ and Dó♭ unless one of them is the answer) and a letter next to it with no sign, never
 * two names of one sound.
 */
export function nameOptions(input: FamilyDraw, right: PitchedNote): PitchOption[] {
  const name = nameOf(right);
  const sounds = new Set([midiOf(right)]);
  const others: NoteName[] = [];
  const add = (p: PitchedNote) => {
    if (others.length >= 3 || sounds.has(midiOf(p)) || (isWhiteAltered(p) && !isWhiteAltered(right))) return;
    sounds.add(midiOf(p));
    others.push(nameOf(p));
  };
  for (const accidental of shuffle(input.state.random, [0, 1, -1] as const)) {
    add(pitchedNote(right.note.letter, right.octave, accidental));
  }
  const i = LETTERS.indexOf(right.note.letter);
  for (const d of shuffle(input.state.random, [-1, 1])) {
    add(pitchedNote(LETTERS[(i + d + 7) % 7]!, right.octave, 0));
  }
  if (others.length < 3) throw new Error(`no three other names for ${nameKey(name)}`);
  return around<PitchOption>(
    input,
    { kind: 'name', name },
    others.map((n) => ({ kind: 'name', name: n })),
  );
}
