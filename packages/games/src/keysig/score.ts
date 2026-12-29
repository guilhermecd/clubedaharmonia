/**
 * Bars written under a key signature: how they are put together and the pitch each note sounds.
 */
import {
  type Clef,
  type Figure,
  keyAlteration,
  minimalSign,
  type Note,
  noteAtStep,
  type PitchedNote,
  type PrintedSign,
  resolveBars,
  staffPosition,
  timeSignature,
  type WrittenEvent,
} from '@clube/theory';
import type { MeterScore } from '../rhythm/meter-questions';
import type { ScaleId } from '../scale/scales';
import { signsOf } from './signatures';

/** The written events of the bars of a score, for `resolveBars` (a tie: the next note is its continuation). */
export function barsOf(score: Pick<MeterScore, 'notes' | 'bars'>): WrittenEvent[][] {
  const bars: WrittenEvent[][] = [[]];
  score.notes.forEach((n, i) => {
    if (i > 0 && score.bars.includes(i)) bars.push([]);
    const bar = bars.at(-1)!;
    if (n.rest) {
      bar.push({ rest: true });
      return;
    }
    if (!n.pitch) throw new Error('a note of T9 has its place');
    const tied = i > 0 && score.notes[i - 1]!.tie === true;
    bar.push({
      letter: n.pitch.note.letter,
      octave: n.pitch.octave,
      sign: n.sign ?? 'none',
      ...(tied ? { tiedFromPrevious: true } : {}),
    });
  });
  return bars;
}

/** The pitch each note of a score sounds under the key signature of the score (null for a rest). */
export const scoreSounds = (score: MeterScore, key: readonly Note[]): (PitchedNote | null)[] =>
  resolveBars(barsOf(score), key);

/** One event of a written stretch: a place, the sign printed, the figure, tied to the next. */
export interface ScoreEvent {
  readonly step: number;
  readonly sign?: PrintedSign;
  readonly figure?: Figure;
  readonly tie?: boolean;
}

/** A score from bars of events under a key signature (2/4 or 4/4; semínimas unless told). */
export function scoreOf(
  clef: Clef,
  key: ScaleId,
  beats: 2 | 4,
  bars: readonly (readonly ScoreEvent[])[],
  more: Partial<MeterScore> = {},
): MeterScore {
  const notes = bars.flat().map((e) => ({
    figure: e.figure ?? ('quarter' as Figure),
    rest: false,
    pitch: noteAtStep(e.step, clef),
    sign: e.sign ?? 'none',
    ...(e.tie ? { tie: true } : {}),
  }));
  const lines = bars.slice(0, -1).reduce<number[]>((acc, bar) => [...acc, (acc.at(-1) ?? 0) + bar.length], []);
  return { time: timeSignature(beats), clef, key: signsOf(key, clef), notes, bars: lines, end: 'final', ...more };
}

/**
 * Bars of pitches as they are written under a key signature: each note has only the sign it needs
 * there, given the key signature and the signs its bar already has at its place.
 */
export function engraveBars(
  bars: readonly (readonly { readonly note: PitchedNote; readonly figure?: Figure }[])[],
  key: readonly Note[],
  clef: Clef,
): ScoreEvent[][] {
  return bars.map((bar) => {
    const held = new Map<string, Note['accidental']>();
    return bar.map(({ note, figure }) => {
      const place = `${note.note.letter}${note.octave}`;
      const sign = minimalSign(note, key, held.get(place) ?? keyAlteration(key, note.note.letter));
      if (sign !== 'none') held.set(place, note.note.accidental);
      return { step: staffPosition(note, clef).step, sign, ...(figure ? { figure } : {}) };
    });
  });
}
