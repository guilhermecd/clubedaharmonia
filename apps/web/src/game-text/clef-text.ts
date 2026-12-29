import { type StaffTextQuestion, noteInClef } from '@clube/games';
import {
  type Clef,
  type Letter,
  type PitchedNote,
  diatonicDistance,
  diatonicShift,
  noteAtStep,
  otherClef,
  parsePitchedNote,
  samePitchedNote,
  samePlaceInOtherClef,
  staffPosition,
} from '@clube/theory';
import type { TFunction } from 'i18next';
import { staffNoteName } from './staff-text';
import { noteName } from './note-name';

/**
 * Texts of stage T4 (sheet `docs/trilha/T4-clave-de-fa-e-linhas-suplementares/FICHA.md`): notes on
 * either clef, with ledger lines. T3 keeps its simpler words ("a linha a mais").
 */

/** The note each clef marks. */
const CLEF_NOTE: Readonly<Record<Clef, PitchedNote>> = {
  treble: parsePitchedNote('G4'),
  bass: parsePitchedNote('F3'),
};

/** True in the parts that read both clefs and name the ledger lines. */
export const readsWithClefs = (substage: string | undefined): boolean => substage?.startsWith('T4.') ?? false;

/** True in the parts about notes far from the staff: every staff keeps the same height, question to question. */
export const keepsStaffTall = (substage: string | undefined): boolean => substage === 'T4.3' || substage === 'T4.4';

/** "clave de sol", "clave de fá". */
export const clefName = (t: TFunction, clef: Clef): string => t(`staff.clefs.${clef}`);

/** "na 3ª linha", "logo em cima da pauta", "na 1ª linha suplementar em cima", "logo acima da 1ª linha suplementar". */
export function placeInClef(t: TFunction, note: PitchedNote, clef: Clef): string {
  const { kind, region, number } = staffPosition(note, clef);
  if (region === 'inside') return t(kind === 'line' ? 'staff.line' : 'staff.space', { number });
  const above = region === 'above';
  if (kind === 'line') return t(above ? 'staff.read.ledgerAbove' : 'staff.read.ledgerBelow', { number });
  if (number === 0) return t(above ? 'staff.aboveStaff' : 'staff.belowStaff');
  return t(above ? 'staff.read.beyondAbove' : 'staff.read.beyondBelow', { number });
}

/** The place alone, after a colon: "3ª linha", "2ª linha suplementar em cima", "logo embaixo da pauta". */
export function barePlace(t: TFunction, note: PitchedNote, clef: Clef): string {
  const { kind, region, number } = staffPosition(note, clef);
  if (region === 'inside') {
    return t(kind === 'line' ? 'staff.answers.lineNumber' : 'staff.answers.spaceNumber', { number });
  }
  if (kind === 'line') return t(region === 'above' ? 'staff.read.bareAbove' : 'staff.read.bareBelow', { number });
  return placeInClef(t, note, clef);
}

/** "O Ré fica na 3ª linha." */
export function sitsText(t: TFunction, note: PitchedNote, clef: Clef): string {
  if (clef === 'bass' && samePitchedNote(note, CLEF_NOTE.bass)) return t('staff.read.fa');
  return t('staff.names.sits', { note: staffNoteName(t, note), position: placeInClef(t, note, clef) });
}

/**
 * Notes to light one by one after a mistake: from the note of the clef ("Fá, Mi, Ré") or,
 * outside the staff, from the first note out of it ("Sol, Lá, Si"). Empty with nothing to count.
 */
export function countToNote(note: PitchedNote, clef: Clef): PitchedNote[] {
  const { region } = staffPosition(note, clef);
  const from = region === 'inside' ? CLEF_NOTE[clef] : noteAtStep(region === 'above' ? 9 : -1, clef);
  const steps = diatonicDistance(from, note);
  if (steps === 0) return [];
  return Array.from({ length: Math.abs(steps) + 1 }, (_, i) => diatonicShift(from, i * Math.sign(steps)));
}

/** Why a note has its name, after a mistake. */
export function readReason(
  t: TFunction,
  note: PitchedNote,
  clef: Clef,
  { substage, chosen }: { substage?: string | undefined; chosen?: Letter | undefined } = {},
): string {
  const name = staffNoteName(t, note);
  // the most common mistake: the name of the treble clef
  if (clef === 'bass' && chosen && chosen === samePlaceInOtherClef(note, clef).note.letter) {
    const other = noteName({ letter: chosen, accidental: 0 });
    const { kind, region, number } = staffPosition(note, clef);
    if (region !== 'inside') {
      return t('staff.read.trebleNameOutside', { other, place: placeInClef(t, note, clef), note: name });
    }
    return t(kind === 'line' ? 'staff.read.trebleNameLine' : 'staff.read.trebleNameSpace', {
      other,
      number,
      note: name,
    });
  }
  const fromFa = diatonicDistance(CLEF_NOTE.bass, note);
  if (substage === 'T4.1' && Math.abs(fromFa) === 1) {
    return t(fromFa > 0 ? 'staff.read.aboveFa' : 'staff.read.belowFa');
  }
  const path = countToNote(note, clef);
  if (path.length === 0) return sitsText(t, note, clef);
  const names = path.map((n) => noteName(n.note)).join(', ');
  const { kind, region, number } = staffPosition(note, clef);
  if (region !== 'inside') return t('staff.read.countTo', { names, note: name, place: placeInClef(t, note, clef) });
  return t(kind === 'line' ? 'staff.names.countLine' : 'staff.names.countSpace', { names, number, note: name });
}

/** Feedback of "Qual é a clave?": what the place is called in each clef. */
export function whichClefFeedback(
  t: TFunction,
  q: Pick<StaffTextQuestion, 'notes'>,
  right: Clef,
  correct: boolean,
): { title: string; line: string } {
  const note = noteInClef(q, right);
  const other = otherClef(right);
  const { kind, number } = staffPosition(note, right);
  const line = t('staff.read.clefPlace', {
    place: t(kind === 'line' ? 'staff.touch.line' : 'staff.touch.space', { number }),
    note: noteName(note.note),
    clef: clefName(t, right),
    otherClef: clefName(t, other),
    other: noteName(noteInClef(q, other).note),
  });
  return { title: correct ? t('staff.correct') : t('staff.read.clefWrong', { clef: clefName(t, right) }), line };
}
