import type { NoteName } from '@clube/games';
import { type PrintedSign, type ScaleMode, type Note, scaleNotesOf } from '@clube/theory';
import type { TFunction } from 'i18next';
import { noteName, spelledName } from './note-name';

/**
 * The name and the notes of a scale of any mode ("Si♭ maior", "Ré menor harmônica"), for every text
 * about scales. Imports only `note-name`.
 */
type Translate = (key: string, values?: Record<string, unknown>) => string;

const ACCIDENTAL: Readonly<Record<PrintedSign, -1 | 0 | 1>> = { none: 0, natural: 0, sharp: 1, flat: -1 };

/** The note a name says. */
export const noteOfName = (name: NoteName): Note => ({ letter: name.letter, accidental: ACCIDENTAL[name.sign] });

/** "Sol maior", "Lá menor", "Ré menor melódica clássica"; without a mode, major. */
export const scaleName = (t: TFunction, tonic: NoteName, mode: ScaleMode = 'major'): string =>
  (t as unknown as Translate)(`scale.names.${mode}`, { tonic: spelledName(tonic) });

/** The names of a scale from its tonic to the tonic again, in a direction ("Ré Mi Fá♯ … Ré"). */
export function scaleNames(tonic: NoteName, direction: 'up' | 'down' = 'up', mode: ScaleMode = 'major'): string {
  const notes = scaleNotesOf(noteOfName(tonic), mode, direction);
  const names = [...notes, notes[0]!].map((n) => noteName(n));
  return (direction === 'up' ? names : names.reverse()).join(' ');
}
