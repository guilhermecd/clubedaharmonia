import { type PitchedNote, type StaffPosition, parsePitchedNote, samePitchedNote } from '@clube/theory';
import type { TFunction } from 'i18next';
import { noteName } from './treble-reading-text';

export const MIDDLE_C = parsePitchedNote('C4');

/** "Lá", or "Dó central" (only after the answer). */
export function staffNoteName(t: TFunction, note: PitchedNote): string {
  return samePitchedNote(note, MIDDLE_C) ? t('staff.names.middleC') : noteName(note.note);
}

/** "na 2ª linha", "no 2º espaço", "logo embaixo da pauta", "na linha suplementar, embaixo da pauta"... */
export function positionText(t: TFunction, position: StaffPosition): string {
  const { kind, region, number } = position;
  if (region === 'inside') return kind === 'line' ? t('staff.line', { number }) : t('staff.space', { number });
  const below = region === 'below';
  if (kind === 'line' && number === 1) return below ? t('staff.firstLedgerBelow') : t('staff.firstLedgerAbove');
  if (kind === 'line') return below ? t('staff.ledgerBelow', { number }) : t('staff.ledgerAbove', { number });
  if (number === 0) return below ? t('staff.belowStaff') : t('staff.aboveStaff');
  return below ? t('staff.beyondLedgerBelow', { number }) : t('staff.beyondLedgerAbove', { number });
}

/** "a linha", "o espaço" or "a linha suplementar": what the note sits on. */
export function placeText(t: TFunction, position: StaffPosition): string {
  if (position.kind === 'space') return t('staff.theSpace');
  return position.region === 'inside' ? t('staff.theLine') : t('staff.theLedgerLine');
}
