/**
 * The question types about stems (today part T4.8). They stand alone, on a level of their own:
 * moving them to another part is moving the line `[part]: [STEM_TYPES]` and its texts.
 *
 * Rules from the sheet of T4:
 * - treble clef, from C4 to A5, without the 3rd line: there the stem may go either way;
 * - a wrong stem goes the wrong way, or is on the wrong side of the note; never both.
 */
import { type PitchedNote, type Stem, stemOf } from '@clube/theory';
import { type DrawState, type QuestionType, MAX_LONG_MAIN, half } from '../drawing';
import type { StaffAnswer, StemCard, StemSpotQuestion } from '../keyboard/questions';
import { pick, randomInt, shuffle } from '../random';
import { drawNote, notesBetween, staffText } from './t3';

/** Below and above the 3rd line. */
const LOW = notesBetween('C4', 'A4');
const HIGH = notesBetween('C5', 'A5');
/** On these, a stem going the wrong way still fits the drawing: the ones inside the staff. */
const INSIDE = new Set([...notesBetween('E4', 'A4'), ...notesBetween('C5', 'F5')].map(keyOf));

function keyOf(note: PitchedNote): string {
  return `${note.note.letter}${note.octave}`;
}

const right = (note: PitchedNote): Stem => stemOf(note, 'treble');
const flip = (side: Stem['side']): Stem['side'] => (side === 'left' ? 'right' : 'left');

/** A note with a wrong stem: half of them go the wrong way, half are on the wrong side. */
function wrongStem(state: DrawState, key: string): StemCard {
  const wrongWay = half(state, `${key}:way`);
  const pool = half(state, `${key}:low`) ? LOW : HIGH;
  const note = drawNote(state, wrongWay ? pool.filter((n) => INSIDE.has(keyOf(n))) : pool);
  const { direction, side } = right(note);
  // turned the other way, the stem keeps the side of that way: only one mistake
  return wrongWay
    ? { note, stem: { direction: direction === 'up' ? 'down' : 'up', side: flip(side) } }
    : { note, stem: { direction, side: flip(side) } };
}

const rightCard = (note: PitchedNote): StemCard => ({ note, stem: right(note) });

/** Ache o erro, "Qual haste está errada?": among the right cards there are stems up and down. */
function spotStem(state: DrawState): StemSpotQuestion {
  const wrong = wrongStem(state, 'spotStem');
  const others = (pool: readonly PitchedNote[]) =>
    shuffle(
      state.random,
      pool.filter((n) => keyOf(n) !== keyOf(wrong.note)),
    );
  const [low, high] = [others(LOW), others(HIGH)];
  const third = randomInt(state.random, 2) === 0 ? low[1]! : high[1]!;
  const options = shuffle(state.random, [low[0]!, high[0]!, third].map(rightCard));
  const correctIndex = randomInt(state.random, 4);
  options.splice(correctIndex, 0, wrong);
  return { kind: 'stemSpot', index: state.index, options, correctIndex };
}

/** A note below the 3rd line half of the time, above it the other half. */
const eitherHalf = (state: DrawState) => drawNote(state, half(state, 'stemLow') ? LOW : HIGH);

const WAYS: readonly StaffAnswer[] = ['up', 'down'];
const SIDES: readonly StaffAnswer[] = ['left', 'right'];

export const STEM_TYPES: readonly QuestionType[] = [
  { limit: { key: 'spot', max: MAX_LONG_MAIN }, draw: spotStem },
  {
    game: 'lightning',
    // "Para onde vai a haste?": the note has no stem until the answer
    draw: (state) => {
      const note = eitherHalf(state);
      return staffText(state, 'stemDirection', [note], WAYS, right(note).direction);
    },
  },
  {
    game: 'lightning',
    // two notes: "Qual está com a haste certa?"
    draw: (state) => {
      const wrong = wrongStem(state, 'whichStem');
      const good = rightCard(
        pick(
          state.random,
          [...LOW, ...HIGH].filter((n) => keyOf(n) !== keyOf(wrong.note)),
        ),
      );
      const first = half(state, 'whichStem');
      const cards = first ? [good, wrong] : [wrong, good];
      const stems = cards.map((card) => card.stem);
      return staffText(
        state,
        'whichStem',
        cards.map((card) => card.note),
        ['note1', 'note2'],
        first ? 'note1' : 'note2',
        { stems },
      );
    },
  },
  {
    game: 'lightning',
    // "A haste vai para cima. De que lado ela fica?"
    draw: (state) => {
      const note = eitherHalf(state);
      const { direction, side } = right(note);
      return staffText(state, 'stemSide', [note], SIDES, side, { direction });
    },
  },
];
