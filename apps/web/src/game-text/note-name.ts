import type { NoteName } from '@clube/games';
import { type Note, type PitchedNote, type PrintedSign, formatNote, signOfAccidental } from '@clube/theory';

/**
 * The name of a note on screen. Stage 1 says Dó-Ré-Mi, no letters, from T1 to T11; letters come
 * in T12, with chords and cifra (CLAUDE.md). The one place to change when T12 arrives.
 */
export function noteName(n: Note): string {
  return formatNote(n, { naming: 'solfege' });
}

const SIGN_MARK: Readonly<Record<PrintedSign, string>> = { none: '', sharp: '♯', flat: '♭', natural: '♮' };

/** "Lá♭", "Si♮", "Dó": a name with the sign printed after it. */
export const spelledName = (name: NoteName): string =>
  noteName({ letter: name.letter, accidental: 0 }) + SIGN_MARK[name.sign];

/** The name of a note with its accidental ("Fá♯"); a natural has no sign. */
export const pitchName = (p: PitchedNote): string =>
  spelledName({ letter: p.note.letter, sign: signOfAccidental(p.note.accidental) ?? 'none' });
