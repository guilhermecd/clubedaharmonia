/**
 * T6 · Compasso simples: what its questions show and ask (sheet
 * `docs/trilha/T6-compasso-simples/FICHA.md`). The theory (bars, accents, ties, dots) is in
 * `@clube/theory` (`meter.ts`); here only the shapes the API draws and the app draws again.
 *
 * - `meter` (Relâmpago and Ache o erro of T6): a written bar, a pulse diagram or a time signature,
 *   and 2 to 4 options; one right answer, nothing partial;
 * - by ear, `listen` (`t6…` prompts, with `score` and `meter`);
 * - Monte o compasso is the `fill` of T5 with a time signature and a fixed start (`time`, `prefix`);
 * - Monte a sequência by ear is the `rhythmSequence` of T5 with a time signature (O6).
 */
import type {
  Accent,
  Clef,
  KeySignSymbol,
  MeterNote,
  MeterSign,
  RhythmSymbol,
  TimeSignature,
} from '@clube/theory';
import type { NoteName } from '../pitch/questions';

/**
 * A written stretch: notes on a rhythm line (no clef) or on a staff, a time signature at the start
 * (or none, F4), bar lines after the notes counted in `bars`, and how it ends. What a question
 * points at is marked on it, never by a size or a color that tells the answer.
 */
export interface MeterScore {
  /** The time signature written at the start; none when the question is to find it. */
  readonly time?: TimeSignature;
  /** C or C cortado instead of the numbers (F9). */
  readonly sign?: MeterSign;
  /** A staff with this clef; absent: a rhythm line. */
  readonly clef?: Clef;
  readonly notes: readonly MeterNote[];
  /** A single bar line after this many notes (2 is after the second); in order. */
  readonly bars: readonly number[];
  /** A final bar line at the end, or nothing (a bar alone, a stretch going on). */
  readonly end: 'final' | 'none';
  /**
   * Colcheias joined by a beam, by their places (E5 asks which grouping keeps the beats); absent:
   * the usual one, each beat apart (`beatBeams`), or each flag alone without a time signature.
   */
  readonly beams?: readonly (readonly number[])[];
  /** The tied pair asked about (L1, L4, P7), by the place of its first note: outlined. */
  readonly pair?: number;
  /** A "?" before the note at this place (at the end when it is the number of notes): M2, P6. */
  readonly gap?: number;
  /** The bar line asked about (B1), by its place among `bars`, or `end` for the last one. */
  readonly markedBar?: number | 'end';
  /** Places between notes marked 1 to 4 (E4: "Onde fica a barra?"), after this many notes. */
  readonly slots?: readonly number[];
  /**
   * E6: the only note is the rest of a whole bar, hung from the 4th line in the middle of an empty
   * bar: silence for the whole bar, whatever the time signature (not the 4 beats of its name).
   */
  readonly fullRest?: boolean;
  /** T7.6: the note asked about, by its place, outlined (never by its size or its color). */
  readonly marked?: number;
  /**
   * T9: the key signature after the clef (an empty list draws no sign; absent: none, as before T9).
   * It holds for every octave of its names in the whole stretch; the bars never change it.
   */
  readonly key?: readonly KeySignSymbol[];
  /** T9 (AC53, AC55): a name under each note (null: none), and each note numbered from 1 over it. */
  readonly labels?: readonly (NoteName | null)[];
}

/** One mark of a pulse diagram: its weight (forte, meio-forte, fraco) or no weight at all. */
export type PulseMark = Accent | 'plain';

/**
 * Marks of the pulse, all the same width: the weights by size, symbol and text, never by color
 * alone (T6.2, T6.8). `group` separates the marks in groups of that many (a bar line between
 * them, or only a gap with `numbers`); `numbers` counts each group from 1 again; `slots` marks
 * places between marks (B3), after this many marks, numbered 1 to 4.
 */
export interface PulseDiagram {
  readonly marks: readonly PulseMark[];
  readonly group?: number;
  readonly bars?: boolean;
  readonly numbers?: boolean;
  readonly slots?: readonly number[];
}

/** What a `meter` question shows above the options. */
export type MeterVisual =
  | { readonly type: 'score'; readonly score: MeterScore }
  | { readonly type: 'pulses'; readonly diagram: PulseDiagram }
  /** A time signature alone (F1, F7, F9). */
  | { readonly type: 'meter'; readonly time: TimeSignature; readonly sign?: MeterSign };

/** Words that answer a question of T6, each with its own text. */
export const METER_WORDS = ['singleBar', 'finalBar', 'binary', 'ternary', 'quaternary'] as const;
export type MeterWord = (typeof METER_WORDS)[number];

/** An option of a `meter` question. */
export type MeterOption =
  | { readonly kind: 'word'; readonly value: MeterWord }
  /** A plain number (compassos, tempos de um grupo). */
  | { readonly kind: 'count'; readonly value: number }
  /** A length in sixteenths, shown in beats of the semínima ("1 tempo e meio"). */
  | { readonly kind: 'units'; readonly value: number }
  /** A time signature, written. */
  | { readonly kind: 'meter'; readonly time: TimeSignature }
  /** A figure or rest drawn (dotted or not). */
  | { readonly kind: 'symbol'; readonly symbol: RhythmSymbol }
  /** A card: a written stretch. */
  | { readonly kind: 'score'; readonly score: MeterScore }
  /** A pulse diagram. */
  | { readonly kind: 'pulses'; readonly diagram: PulseDiagram }
  /** One of the places marked on the question's drawing (B3, E4), from 0. */
  | { readonly kind: 'slot'; readonly value: number };
export type MeterOptionKind = MeterOption['kind'];

/** What a `meter` question asks; each has its own text (and the family in brackets). */
export const METER_ASKS = [
  'whichBar', // [B1] "Que barra é esta?"
  'countMeasures', // [B2] "Quantos compassos há aqui?"
  'whichSlot', // [B3] "Qual marca separa o 1º e o 2º compasso?" (`between`)
  'startsStrong', // [A3] "Qual desenho mostra o início do compasso como tempo forte?"
  'beatsPerGroup', // [A6] "Quantos tempos há em cada grupo?"
  'whichHasMedium', // [A6] "Em qual há também um tempo meio-forte?"
  'beatsOfMeter', // [F1] "Quantos tempos tem cada compasso?"
  'meterOfPulses', // [F2] "Qual fórmula combina?" (semínima = 1 tempo)
  'meterKind', // [F3] "Que tipo de compasso é este?"
  'meterOfBars', // [F4] "Qual fórmula combina com estes compassos?"
  'barOfMeter', // [F5] "Qual compasso cabe nesta fórmula?"
  'splitsBeat', // [F6 a] "Qual desenho divide um tempo em duas partes iguais?"
  'eighthsInBeat', // [F6 b] "Qual grupo de colcheias ocupa 1 tempo?"
  'denominatorFigure', // [F6 c] "Qual figura o 4 indica?"
  'beatFigure', // [F7] "Qual figura vale um tempo neste compasso simples?"
  'fillsMeasure', // [F8] "Qual grupo preenche o compasso inteiro?"
  'figureFillsMeasure', // [F8] "Qual figura preenche o compasso inteiro?"
  'signMeans', // [F9] "Que fórmula este sinal indica?"
  'meterFromWords', // [F9] "Três tempos, colcheia como unidade: qual fórmula?" (`beats`, `figure`)
  'missingFigure', // [M2, P6] "Qual figura falta?"
  'missingRest', // [M2] "Qual pausa falta?"
  'howMuchMissing', // [M3, E3] "Quanto tempo falta para completar?"
  'barWrong', // [E1] "Qual compasso não fecha?"
  'howMuchExtra', // [E2] "Quantos tempos sobraram?"
  'whereBar', // [E4] "Onde inserir a barra?"
  'whichBeaming', // [E5] "Qual escrita mostra as duas colcheias de cada tempo com sua barra?"
  'fullRestBeats', // [E6] "Quantos tempos de silêncio neste compasso inteiro?"
  'tiedLength', // [L1, L4] "Quanto dura esse som?"
  'tiedSpan', // [L4] "Quantos tempos dura a nota, do início até o fim da ligadura?"
  'notATie', // [L3, L6] "Qual NÃO pode ser uma ligadura de prolongamento?"
  'dotAdds', // [P1] "Quanto o ponto acrescenta?"
  'dottedLength', // [P2] "Quantos tempos dura a figura inteira?"
  'sameSoundWriting', // [P3, P7] "Qual escrita representa o mesmo som contínuo?"
  'sameSoundFigure', // [P3, P7] "Qual figura dura o mesmo que as notas ligadas?"
] as const;
export type MeterAsk = (typeof METER_ASKS)[number];

/**
 * Relâmpago (and Ache o erro) of T6: what is asked, what is shown, the options and the right one.
 * `between` (B3: the bars on each side of the place, 1 for "o 1º e o 2º"), `beats` and `figure`
 * (F9 in words), `units` (the asked length when the text says it) fill the text.
 */
export interface MeterQuestion {
  readonly kind: 'meter';
  readonly index: number;
  readonly ask: MeterAsk;
  readonly visual?: MeterVisual;
  readonly options: readonly MeterOption[];
  readonly correctIndex: number;
  readonly between?: number;
  readonly beats?: number;
  readonly figure?: RhythmSymbol['figure'];
  /** E4: the place is chosen first (it can change, showing the bar there) and sent with "Pronto". */
  readonly confirm?: boolean;
  /** Ache o erro (E1, L3, L6): four cards, one wrong; the game shown is Ache o erro. */
  readonly spot?: boolean;
}
