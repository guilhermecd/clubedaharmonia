import type { KeyboardView, NameStimulus } from '@clube/games';
import { type Letter, type PitchedNote, diatonicShift, midiOf, pitchedNote } from '@clube/theory';

/** One octave and a key, to show the names of a text question on the keyboard after the answer. */
export const TEXT_KEYBOARD: KeyboardView = { first: pitchedNote('C', 4), whiteKeys: 8, labels: true, lit: [] };
/** The same from the Fá, when the answer of "Que nota mora entre…" is the Si or the Dó. */
const TEXT_KEYBOARD_ROUND: KeyboardView = { ...TEXT_KEYBOARD, first: pitchedNote('F', 4) };

/**
 * The keyboard shown after a text question: the given notes (lit) and the answer (✓). Si → Dó
 * goes to the next Dó; a gap has only the answer.
 */
export function textAnswerKeys(stimulus: NameStimulus, right: Letter): { view: KeyboardView; answer: number } {
  const key = (letter: Letter, octave: number) => midiOf(pitchedNote(letter, octave));
  const shown = (answer: number, lit: number[], view = TEXT_KEYBOARD) => ({ view: { ...view, lit }, answer });
  switch (stimulus.type) {
    case 'after':
      return shown(key(right, right === 'C' ? 5 : 4), [key(stimulus.letter, 4)]);
    case 'before':
      return shown(key(right, 4), [key(stimulus.letter, stimulus.letter === 'C' ? 5 : 4)]);
    case 'between': {
      if (right !== 'B' && right !== 'C') return shown(key(right, 4), [key(stimulus.low, 4), key(stimulus.high, 4)]);
      const up = (letter: Letter) => key(letter, 'CDE'.includes(letter) ? 5 : 4);
      return shown(up(right), [up(stimulus.low), up(stimulus.high)], TEXT_KEYBOARD_ROUND);
    }
    case 'gap': {
      if (!stimulus.direction) return shown(key(right, 4), []);
      // T2 v2.0: the whole run, the given names lit and the missing one ✓
      const { view, keys } = runKeys(
        stimulus.sequence.map((l) => l ?? right),
        stimulus.direction,
      );
      const at = stimulus.sequence.indexOf(null);
      return shown(
        keys[at]!,
        keys.filter((_, i) => i !== at),
        view,
      );
    }
    default:
      return shown(key(right, 4), []);
  }
}

/**
 * T2 v2.0 (V4, V5): the sounds of a run of neighbouring names, going up from octave 4 or down
 * from octave 5 (inside Dó4–Si5), and a keyboard of 8 white keys from the lowest one, with names.
 */
export function runKeys(
  names: readonly Letter[],
  direction: 'up' | 'down',
): { notes: PitchedNote[]; keys: number[]; view: KeyboardView } {
  const step = direction === 'up' ? 1 : -1;
  let pitch = pitchedNote(names[0]!, direction === 'up' ? 4 : 5);
  const notes = names.map((_, i) => (i === 0 ? pitch : (pitch = diatonicShift(pitch, step))));
  const keys = notes.map(midiOf);
  const lowest = notes[keys.indexOf(Math.min(...keys))]!;
  return { notes, keys, view: { first: lowest, whiteKeys: 8, labels: true, lit: [] } };
}
