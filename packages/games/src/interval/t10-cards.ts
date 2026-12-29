/**
 * T10 · the solved example of each card is never a question of its level (sheet, every "Cartão inicial":
 * "Não reutilizar como questão pontuada o exemplo resolvido"). The examples are the ones of the YAML
 * (`levels[].card`); the texts of the cards are in `packages/i18n` (`pitch.cards.T10_…`).
 */
import type { PitchedNote } from '@clube/theory';
import { noteAtStep } from '@clube/theory';
import type { TrailQuestion } from '../keyboard/questions';
import { pairName } from './t10-common';

/** The names in order of the pairs solved on each card: "C>E" is Dó–Mi, in any register. */
export const T10_CARD_PAIRS: Readonly<Record<string, readonly string[]>> = {
  'T10.1.N1': ['C>E up'],
  'T10.1.N2': ['G>E down', 'E>G up', 'E>E still'],
  'T10.2.N1': ['E>G up', 'E>E still'],
  'T10.2.N2': ['C>C up', 'A>F down'],
  'T10.3.N1': ['C>E up'],
  'T10.3.N2': ['C>E up', 'C>Eb up'],
  'T10.4.N1': ['C>F up', 'C>G up'],
  'T10.4.N2': ['F>B up', 'B>E up'],
  'T10.5.N1': ['C>E up', 'C>Eb up'],
  'T10.5.N2': ['C>A up', 'C>B up', 'C>Bb up'],
  'T10.6.N1': ['C>D# up'],
  'T10.6.N2': ['C>F# up', 'C>Gb up'],
  'T10.6.N3': ['Ab>B up', 'C#>Db up'],
  'T10.7.N1': ['D>B down'],
  'T10.7.N2': ['C>Eb up'],
  'T10.7.N3': ['C>G up', 'C>F# up'],
  'T10.8.N1': ['C>E up'],
  'T10.10.N1': ['C>E up', 'D>F up'],
  'T10.11.N1': ['D>A up'],
};

const SIGN: Readonly<Record<string, string>> = { '-1': 'b', '0': '', '1': '#' };
const written = (p: PitchedNote) => `${p.note.letter}${SIGN[p.note.accidental]}`;

/** A pair as the table above writes it. */
export function cardPair(from: PitchedNote, to: PitchedNote): string {
  const steps = Number(pairName({ from, to }).split(':')[1]);
  const way = steps > 0 ? 'up' : steps < 0 ? 'down' : written(from) === written(to) ? 'still' : 'up';
  return `${written(from)}>${written(to)} ${way}`;
}

/** The pair a question asks about: the one shown, the right one among the options, or the one to make. */
export function askedPair(q: TrailQuestion): string | undefined {
  if (q.kind === 'noteInterval') {
    if (q.spot) return undefined;
    const right = q.options[q.correctIndex];
    if (right?.kind === 'pair' && !q.visual) return cardPair(right.pair[0]!, right.pair[1]!);
    const v = q.visual;
    if (v?.type === 'names' || v?.type === 'staff') return cardPair(v.pair[0]!, v.pair[1]!);
    if (v?.type === 'scale') return cardPair(v.notes[v.from]!, v.notes[v.to]!);
    return undefined;
  }
  if (q.kind === 'scaleSequence' && q.pair) return cardPair(q.pair[0]!, q.pair[1]!);
  if (q.kind === 'place' && 'from' in q.prompt) {
    const at = noteAtStep(q.targets[0]!, q.clefSign ?? 'treble');
    const accidental = q.targetSign === 'sharp' ? 1 : q.targetSign === 'flat' ? -1 : 0;
    return cardPair(q.prompt.from, { ...at, note: { ...at.note, accidental } });
  }
  return undefined;
}

/** True when no question of the round is the solved example of the level's card. */
export const cardExampleFree = (level: string, questions: readonly TrailQuestion[]): boolean => {
  const solved = T10_CARD_PAIRS[level];
  return !solved || questions.every((q) => !solved.includes(askedPair(q) ?? ''));
};
