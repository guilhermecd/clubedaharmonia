import { simpleSpellings } from '@clube/theory';
import type { TFunction } from 'i18next';
import { noteName } from '../game-text/note-name';

/** A key no note of the screen is on, for a screen reader: a black one by its two names. */
export function keyNameOf(t: TFunction, midi: number): string {
  const spellings = simpleSpellings(midi);
  const natural = spellings.find((p) => p.note.accidental === 0);
  const names = natural ? [natural] : [...spellings].sort((a, b) => b.note.accidental - a.note.accidental);
  return t('lab.key', { note: names.map((p) => noteName(p.note)).join(` ${t('lab.or')} `) });
}
