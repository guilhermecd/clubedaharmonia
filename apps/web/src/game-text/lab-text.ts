/**
 * The words of the Laboratório about scales and intervals. Notes are said in Dó-Ré-Mi; a double sharp is
 * written × ("Fá×"), as it looks on the staff, and only here: the trail has its own names.
 */
import { type Note, type ScaleType, formatNote, isMode, modeInfo, scaleRun } from '@clube/theory';
import type { TFunction } from 'i18next';
import type { IntervalHint, IntervalKey } from '../lab/intervals-state';
import type { Aside, Scale } from '../lab/scales-state';

type Translate = (key: string, values?: Record<string, unknown>) => string;
const loose = (t: TFunction) => t as unknown as Translate;

const SIGN_MARK: Readonly<Record<number, string>> = { [-2]: '♭♭', [-1]: '♭', 0: '', 1: '♯', 2: '×' };
const nameOnly = (n: Note) => formatNote({ ...n, accidental: 0 }, { naming: 'solfege' });

/** "Fá×", "Si♭♭", "Dó♯": the name of a note on the screen. */
export const labNoteName = (n: Note): string => nameOnly(n) + SIGN_MARK[n.accidental]!;

/** The same for a screen reader: a double sign in words. */
export const spokenNoteName = (t: TFunction, n: Note): string =>
  Math.abs(n.accidental) === 2
    ? t(n.accidental > 0 ? 'lab.doubleSharp' : 'lab.doubleFlat', { note: nameOnly(n) })
    : labNoteName(n);

const joined = (words: readonly string[]) => new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(words);

/** "Ré dórico", "Lá menor harmônica". */
export const labScaleName = (t: TFunction, { tonic, type }: Scale, name: (n: Note) => string = labNoteName): string =>
  loose(t)('lab.scales.name', { tonic: name(tonic), scale: loose(t)(`lab.scales.said.${type}`) });

/** Why a scale is less usual, and the one with the same keys. */
export function lessUsualText(t: TFunction, aside: Extract<Aside, { kind: 'lessUsual' }>): string {
  const { scale, doubled, equivalent } = aside;
  return t(doubled[0]!.accidental > 0 ? 'lab.scales.lessUsualSharp' : 'lab.scales.lessUsualFlat', {
    count: doubled.length,
    scale: labScaleName(t, scale),
    notes: joined(doubled.map(labNoteName)),
    other: labScaleName(t, { ...scale, tonic: equivalent }),
  });
}

/** What the scale on the screen is, in a line or two. */
export function scaleHint(t: TFunction, { tonic, type }: Scale): string {
  if (!isMode(type)) return loose(t)(`lab.scales.hint.${type}`);
  const { characteristic, relativeMajor } = modeInfo(tonic, type);
  const names = scaleRun({ note: tonic, octave: 4 }, type).map((n) => labNoteName(n.note));
  const values = {
    tonic: labNoteName(tonic),
    major: labScaleName(t, { tonic: relativeMajor, type: 'major' }),
    own: joined(characteristic.map((degree) => names[degree - 1]!)),
  };
  return loose(t)(`lab.scales.hint.${type}`, values);
}

/** The major scale a mode is compared with. */
export const comparedMajor = ({ tonic, type }: Scale): Scale | undefined =>
  isMode(type) ? { tonic: modeInfo(tonic, type).relativeMajor, type: 'major' satisfies ScaleType } : undefined;

/** "3ª maior", "Uníssono justo". */
export const labIntervalName = (t: TFunction, { number, quality }: IntervalKey): string =>
  number === 1
    ? t(quality === 'perfect' ? 'interval.unison.perfect' : 'interval.unison.augmented')
    : t('interval.className', { number, quality: t(`interval.quality.${quality}`) });

/** "3M", "5d". */
export const shortIntervalName = (t: TFunction, { number, quality }: IntervalKey): string =>
  `${number}${t(`lab.intervals.short.${quality}`)}`;

/** What an interval is, in a line or two. */
export function intervalHint(t: TFunction, hint: IntervalHint, number: number, from: Note, to: Note): string {
  const ends = { from: labNoteName(from), to: labNoteName(to) };
  switch (hint.kind) {
    case 'unison':
      return t('lab.intervals.hint.unison');
    case 'tritone':
      return t('lab.intervals.hint.tritone');
    case 'count':
      return t('lab.intervals.hint.count', { ...ends, number });
    case 'compound':
      return t('lab.intervals.hint.compound', { simple: labIntervalName(t, hint.simple) });
    case 'altered': {
      const isUnison = hint.soundsLike.number === 1;
      return t('lab.intervals.hint.altered', {
        ...ends,
        count: number,
        distance: t(hint.wider ? 'lab.intervals.hint.wider' : 'lab.intervals.hint.narrower', {
          other: t(number === 1 ? 'lab.intervals.hint.than.unison' : `lab.intervals.hint.than.${hint.than}`),
        }),
        like: isUnison
          ? t('lab.intervals.hint.likeUnison')
          : t('lab.intervals.hint.like', { interval: labIntervalName(t, hint.soundsLike) }),
      });
    }
  }
}
