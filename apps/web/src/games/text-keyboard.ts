import type { KeyboardView, NameStimulus } from '@clube/games';
import { type Letter, midiOf, pitchedNote } from '@clube/theory';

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
    default:
      return shown(key(right, 4), []);
  }
}
