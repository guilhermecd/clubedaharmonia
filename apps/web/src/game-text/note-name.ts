import { type Note, formatNote } from '@clube/theory';

/**
 * The name of a note on screen. Stage 1 says Dó-Ré-Mi, no letters, from T1 to T11; letters come
 * in T12, with chords and cifra (CLAUDE.md). The one place to change when T12 arrives.
 */
export function noteName(n: Note): string {
  return formatNote(n, { naming: 'solfege' });
}
