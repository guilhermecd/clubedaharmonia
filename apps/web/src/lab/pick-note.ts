import type { Accidental, Letter, Note } from '@clube/theory';

/** The signs of the note picker, in the order they are shown. */
export const PICKED_SIGNS = [1, 0, -1] as const satisfies readonly Accidental[];

/** Another name keeps the sign when that note can be chosen, or takes the first that can: ♮, ♭, ♯. */
export function withLetter(now: Note, letter: Letter, canChoose: (note: Note) => boolean): Note {
  const signs: readonly Accidental[] = [now.accidental, 0, -1, 1];
  return signs.map((accidental) => ({ letter, accidental })).find(canChoose) ?? { letter, accidental: 0 };
}
