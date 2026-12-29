/**
 * T5.7 Ouça o ritmo (T5-O15 to T5-O17): the families of the sheet
 * `docs/trilha/T5-figuras-e-pausas/FICHA.md` (T5-P05).
 *
 * - every sound: 80 BPM, 4 clicks, the line's 4 beats and one more of pulse, the same for all of
 *   them; a Lá4 sustained; heard to the end with the sound on (`soundRequired`);
 * - the banks of the YAML (M mínima, S semínima, B two colcheias, R pausa de semínima);
 * - two lines that sound alike are never two options (the signature of `@clube/theory`);
 * - RS: 3 or 4 places, the bank of 4 cards, each one usable many times, one internal rest.
 */
import { type Figure, rhythmSignature } from '@clube/theory';
import { type DrawState, evenly, insertedAt, pickNew, pickVaried } from '../drawing';
import { listenQuestion, twoSounds } from '../listen/listen-question';
import type { ListenOption } from '../listen/questions';
import { pick, shuffle } from '../random';
import { eachPlaceOnce } from '../recipe';
import type { Family } from '../v2/rounds';
import { cardsLine, type RhythmCard, type RhythmSequenceQuestion, T5_RHYTHM_CARDS } from './questions';
import { rhythmSound } from './sounds';
import { group } from './t5-common';

/** Every sound of T5.7 has this window after the clicks: the 4 beats of a line and one more. */
export const LINE_WINDOW = 5;

type CardCode = 'M' | 'S' | 'B' | 'R';
/** The cards of T5.7 (T6 adds colcheia and pausa de colcheia, never offered here). */
type T5Card = Extract<RhythmCard, 'half' | 'quarter' | 'eighthPair' | 'quarterRest'>;
const CARD_OF: Readonly<Record<CardCode, T5Card>> = { M: 'half', S: 'quarter', B: 'eighthPair', R: 'quarterRest' };
const bank = (lines: string): T5Card[][] =>
  lines.split(' ').map((line) => [...line].map((code) => CARD_OF[code as CardCode]));

/** `details.O15.bank`: lines of 4 beats with mínimas and semínimas. */
export const O15_BANK = bank('MM MSS SMS SSM SSSS');
/** `details.O16.bank`: the 24 lines with at least one pair of colcheias. */
export const O16_BANK = bank(
  'MSB MBS MBB SMB SSSB SSBS SSBB SBM SBSS SBSB SBBS SBBB BMS BMB BSM BSSS BSSB BSBS BSBB BBM BBSS BBSB BBBS BBBB',
);
/** `details.O16.distractorBank`: the 29 lines distractors come from. */
export const O16_DISTRACTORS = bank(
  'MM MSS MSB MBS MBB SMS SMB SSM SSSS SSSB SSBS SSBB SBM SBSS SBSB SBBS SBBB BMS BMB BSM BSSS BSSB BSBS BSBB BBM BBSS BBSB BBBS BBBB',
);
/** `details.O17.bank`: the 20 lines with one internal pausa de semínima. */
export const O17_BANK = bank(
  'MRS MRB SSRS SSRB SBRS SBRB SRM SRSS SRSB SRBS SRBB BSRS BSRB BBRS BBRB BRM BRSS BRSB BRBS BRBB',
);

export const lineSignature = (cards: readonly RhythmCard[]) => rhythmSignature(cardsLine(cards));
const lineSound = (cards: readonly RhythmCard[]) => rhythmSound(cardsLine(cards), LINE_WINDOW);
const lineKey = (cards: readonly RhythmCard[]) => `line:${cards.join()}`;

/**
 * Distractors of a line: other lines of the pool that sound different from it and from each
 * other; half of them keep the number of cards when they can (T5-P05).
 */
function distractorsOf(state: DrawState, target: readonly RhythmCard[], pool: readonly RhythmCard[][], n: number) {
  const others = pool.filter((line) => lineSignature(line) !== lineSignature(target));
  const sameCount = others.filter((line) => line.length === target.length);
  const preferSame = evenly(state, 'sameCount', [true, false]) && sameCount.length >= n;
  const chosen: RhythmCard[][] = [];
  for (const line of [...shuffle(state.random, preferSame ? sameCount : []), ...shuffle(state.random, others)]) {
    if (chosen.length === n) break;
    if (!chosen.some((c) => lineSignature(c) === lineSignature(line))) chosen.push(line);
  }
  return chosen;
}

/** AI: a sound alone, "Que figura tem a duração deste som?", the figures in order. */
export function ai(set: readonly Figure[], evidence: readonly string[]): Family {
  return {
    id: 'AI',
    game: 'listen',
    options: set.length,
    modality: 'auditory',
    evidence: () => evidence,
    // O16: 3 of 4, always with the colcheia (the last one), the others turning by round; otherwise
    // each figure once before any comes again (the place of the answer is the figure)
    positions: (random, n, round) =>
      set.length === 4 && n === 3
        ? shuffle(random, [3, ...[0, 1, 2].filter((p) => p !== round % 3)])
        : eachPlaceOnce(set.length)(random, n, round),
    draw: ({ state, want }) => {
      const options: ListenOption[] = set.map((value) => ({ kind: 'figure', value }));
      return listenQuestion(state, 't5WhichFigure', [rhythmSound([group(set[want]!)], LINE_WINDOW)], options, want);
    },
  };
}

/** AS (O15): a figure written, "Qual som tem a duração desta figura?", two sounds alone. */
export function as(set: readonly Figure[], evidence: readonly string[]): Family {
  return {
    id: 'AS',
    game: 'listen',
    options: 2,
    modality: 'auditory',
    evidence: () => evidence,
    draw: ({ state, want }) => {
      const figure = pickVaried(state, set, (f) => `figure:${f}`);
      const other = pick(
        state.random,
        set.filter((f) => f !== figure),
      );
      const sounds = [figure, other].map((f) => rhythmSound([group(f)], LINE_WINDOW));
      return listenQuestion(state, 't5WhichSound', want === 0 ? sounds : [sounds[1]!, sounds[0]!], twoSounds, want, {
        rhythm: [group(figure)],
      });
    },
  };
}

/** AL: a line heard, "Qual linha rítmica você ouviu?", 2 (O15) or 3 (O16, O17) written lines. */
export function al(
  targets: readonly RhythmCard[][],
  pool: readonly RhythmCard[][],
  size: number,
  evidence: readonly string[],
): Family {
  return {
    id: 'AL',
    game: 'listen',
    options: size,
    modality: 'auditory',
    evidence: () => evidence,
    draw: ({ state, want }) => {
      const target = pickVaried(state, targets, lineKey);
      const others = distractorsOf(state, target, pool, size - 1);
      const lines = insertedAt(want, target, others);
      const options: ListenOption[] = lines.map((line) => ({ kind: 'rhythm', value: cardsLine(line) }));
      return listenQuestion(state, 't5WhichLine', [lineSound(target)], options, want);
    },
  };
}

/** LA: a line written, "Qual som é esta linha rítmica?", two sounds of the same length. */
export function la(
  targets: readonly RhythmCard[][],
  pool: readonly RhythmCard[][],
  evidence: readonly string[],
): Family {
  return {
    id: 'LA',
    game: 'listen',
    options: 2,
    modality: 'auditory',
    evidence: () => evidence,
    draw: ({ state, want }) => {
      const target = pickVaried(state, targets, lineKey);
      const [other] = distractorsOf(state, target, pool, 1);
      const sounds = [lineSound(target), lineSound(other!)];
      return listenQuestion(state, 't5SoundOfLine', want === 0 ? sounds : [sounds[1]!, sounds[0]!], twoSounds, want, {
        rhythm: cardsLine(target),
      });
    },
  };
}

/**
 * RS (O17): the rhythm heard, rebuilt with the 4 cards (each one usable many times): 3 or 4
 * places, never the same line twice in a round, both lengths in a level.
 */
export const RS: Family = {
  id: 'RS',
  game: 'sequence',
  modality: 'auditory',
  evidence: () => ['C12', 'C13', 'C10', 'C11'],
  draw: ({ state }): RhythmSequenceQuestion => {
    const places = evenly(state, 'rsPlaces', [3, 4]);
    const target = pickNew(
      state,
      O17_BANK.filter((line) => line.length === places),
      lineKey,
    );
    return {
      kind: 'rhythmSequence',
      index: state.index,
      heard: lineSound(target),
      places,
      cards: [...T5_RHYTHM_CARDS],
      answer: target.map((card) => T5_RHYTHM_CARDS.indexOf(card)),
      mustHear: true,
      soundRequired: true,
    };
  },
};
