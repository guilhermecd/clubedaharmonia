import { type Accidental, type Clef, type Letter, staffPosition } from '@clube/theory';
import type { TFunction } from 'i18next';
import { noteName } from './treble-reading-text';

/** A note as the API sends it. */
interface PlainNote {
  letter: string;
  accidental: number;
  octave: number;
  /** Without it, treble. */
  clef?: string | undefined;
}

/**
 * A note for the teacher's report, with where it sits, since "Mi" alone could be two notes:
 * On the bass clef, the clef too: "Ré · 3ª linha · clave de fá".
 * "Dó central", "Ré · embaixo da pauta", "Mi · 1ª linha", "Mi · 4º espaço", "Sol · em cima da pauta".
 */
export function reportNoteLabel(t: TFunction, plain: PlainNote): string {
  const note = { letter: plain.letter as Letter, accidental: plain.accidental as Accidental };
  const clef = (plain.clef ?? 'treble') as Clef;
  const withClef = (label: string) =>
    clef === 'bass' ? t('report.inClef', { label, clef: t('staff.clefs.bass') }) : label;
  if (note.letter === 'C' && note.accidental === 0 && plain.octave === 4) return withClef(t('report.middleC'));
  const { kind, region, number } = staffPosition({ note, octave: plain.octave }, clef);
  let place: string;
  if (region === 'inside') {
    place = kind === 'line' ? t('report.placeLine', { number }) : t('report.placeSpace', { number });
  } else if (kind === 'line') {
    place = region === 'below' ? t('report.placeLedgerBelow', { number }) : t('report.placeLedgerAbove', { number });
  } else if (number > 0) {
    place = region === 'below' ? t('report.placeBeyondBelow', { number }) : t('report.placeBeyondAbove', { number });
  } else {
    place = region === 'below' ? t('report.placeBelow') : t('report.placeAbove');
  }
  return withClef(t('report.noteAt', { note: noteName(note), place }));
}

/** Calendar dates (YYYY-MM-DD) are shown as they are, with no time zone shift. */
const asDate = (date: string) => new Date(`${date}T12:00:00Z`);

/** "Semana de 14 a 20 de dezembro" or, across months, "Semana de 30 de novembro a 6 de dezembro". */
export function weekLabel(t: TFunction, locale: string, start: string, end: string): string {
  const month = (d: string) => new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(asDate(d));
  const day = (d: string) => String(asDate(d).getUTCDate());
  if (month(start) === month(end))
    return t('report.weekSameMonth', { from: day(start), to: day(end), month: month(end) });
  const full = (d: string) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(asDate(d));
  return t('report.weekTwoMonths', { from: full(start), to: full(end) });
}

/** "hoje", "ontem", "2 de dez." or "ainda não jogou". */
export function lastPlayedText(t: TFunction, locale: string, on: string | null, daysAgo: number | null): string {
  if (!on || daysAgo === null) return t('report.never');
  if (daysAgo === 0) return t('report.today');
  if (daysAgo === 1) return t('report.yesterday');
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(asDate(on));
}
