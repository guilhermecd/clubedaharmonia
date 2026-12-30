import {
  type ChordOption,
  type ChordSymbol,
  type ChordVisual,
  type PublicChordQuestion,
  type Sound,
  barsSound,
  blockSound,
  heldSound,
} from '@clube/games';
import {
  type Inversion,
  type Triad,
  closedTriad,
  isAmbiguousMark,
  midiOf,
  qualityOfMark,
  sameNote,
  triadNotes,
} from '@clube/theory';
import { notesOfChord } from '../game-text/chord-text';
import { noteOfName } from '../game-text/scale-name';

/** The keys of a triad with its lowest note from Fá3 to Mi4: every note stays in the range heard in the rounds. */
export function keysOfTriad(triad: Triad, inversion: Inversion = 0): number[] {
  const lay = (octave: number) => closedTriad(triad, inversion, octave).map(midiOf);
  const keys = lay(4);
  return keys[0]! > 64 ? lay(3) : keys;
}

/** The keys of a symbol, with its bass as the lowest note. */
export function keysOfSymbol({ root, mark, bass }: ChordSymbol): number[] {
  const triad: Triad = { root: noteOfName(root), quality: qualityOfMark(mark) };
  const at = bass ? triadNotes(triad).findIndex((n) => sameNote(n, noteOfName(bass))) : 0;
  return keysOfTriad(triad, Math.max(0, at) as Inversion);
}

function soundOfVisual(visual: ChordVisual | undefined): Sound | undefined {
  const notes = notesOfChord(visual);
  if (notes) return blockSound(notes.map(midiOf));
  if (visual?.type === 'change') return barsSound([keysOfSymbol(visual.from), keysOfSymbol(visual.to)]);
  if (visual?.type === 'excerpt') return blockSound(keysOfSymbol(visual.symbols[visual.marked]!));
  if (visual?.type === 'symbol') return blockSound(keysOfSymbol(visual.symbol));
  return undefined;
}

function soundOfOption(option: ChordOption, beats: number | undefined): Sound | undefined {
  if (option.kind === 'names' || option.kind === 'staff') return blockSound(option.notes.map(midiOf));
  if (option.kind === 'symbol') return blockSound(keysOfSymbol(option.symbol));
  if (option.kind === 'score' && beats) {
    const [first] = option.score.notes;
    return first?.pitch && heldSound([first.pitch, ...(first.above ?? [])].map(midiOf), beats);
  }
  if (option.kind === 'card') return soundOfVisual(option.visual);
  return undefined;
}

/**
 * What a question about a chord plays once it is answered: the notes shown, or the ones of the right
 * answer. Nothing for a symbol the material does not explain (it may be another chord), nor for a
 * question about names, letters or points in time.
 */
export function soundOfChord(q: PublicChordQuestion, rightIndex: number): Sound | undefined {
  const v = q.visual;
  if (v?.type === 'symbol' && isAmbiguousMark(v.symbol.mark) && q.context !== 'threeNotes') return undefined;
  if (v?.type === 'attacks' || v?.type === 'letter' || v?.type === 'note') return undefined;
  const right = q.options[rightIndex];
  // the new third: the chord it makes is not the one shown
  if (!right || q.ask === 'newThird') return undefined;
  // the lone letter of a root is no chord yet
  if (right.kind === 'card' && right.claim.type === 'rootIs') return undefined;
  return (
    (['names', 'staff', 'score'].includes(right.kind) ? soundOfOption(right, q.beats) : undefined) ??
    soundOfVisual(v) ??
    soundOfOption(right, q.beats)
  );
}
