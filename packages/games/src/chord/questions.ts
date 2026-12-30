/**
 * Chords of three notes: what their questions show and ask. The music (the triads, their spelling,
 * inversions and symbols) is in `@clube/theory` (`triads.ts`); here only the shapes the API draws and
 * the app draws again.
 *
 * - `chord` (Relâmpago, or Ache o erro with `spot`): notes by their names or on a staff, a symbol, a
 *   scale or a stretch of symbols, and 2 to 4 options; one right answer, nothing partial.
 * - The other games are the kinds of earlier stages: `find` (the keys of a chord), `place` (its two
 *   notes above the root), `scaleSequence` (its names), `keyPairs` (letters and symbols) and `listen`.
 *
 * The root is always said by the spelling or told: never read from the lowest note, nor from a sound
 * alone (an augmented triad heard has no root of its own). The bass is kept apart from the root.
 */
import type {
  ChordMark,
  Clef,
  IntervalClass,
  Inversion,
  PitchedNote,
  PrintedSign,
  ScaleMode,
  TriadPart,
  TriadQuality,
} from '@clube/theory';
import type { NoteName } from '../pitch/questions';
import type { MeterScore } from '../rhythm/meter-questions';

/** A symbol as the student sees it: `mark` is the way the quality is written, `bass` what is after the slash. */
export interface ChordSymbol {
  readonly root: NoteName;
  readonly mark: ChordMark;
  readonly bass?: NoteName;
}

/** A triad told by its name ("Ré maior"). */
export interface NamedTriad {
  readonly root: NoteName;
  readonly quality: TriadQuality;
}

/**
 * What the material around a symbol says of `°` and `dim`. It is part of the question: the same symbol
 * is read otherwise with and without it.
 * - `threeNotes`: "Neste material, ° e dim indicam acordes de três notas.";
 * - `unexplained`: "O material não explica este símbolo".
 */
export const SYMBOL_CONTEXTS = ['threeNotes', 'unexplained'] as const;
export type SymbolContext = (typeof SYMBOL_CONTEXTS)[number];

/** What a `chord` question shows above the options (or a card of Ache o erro shows). */
export type ChordVisual =
  /** Names from the lowest note to the highest; `marked` the one asked about. */
  | { readonly type: 'names'; readonly notes: readonly PitchedNote[]; readonly marked?: number }
  /** The same notes on a staff in one instant, each with its own sign: no key signature, no bar. */
  | {
      readonly type: 'staff';
      readonly clef: Clef;
      readonly notes: readonly PitchedNote[];
      readonly marked?: number;
    }
  /** Points in time, no names: how high each one is (0 the lowest) and if they start together. */
  | { readonly type: 'attacks'; readonly heights: readonly number[]; readonly together: boolean }
  | { readonly type: 'symbol'; readonly symbol: ChordSymbol }
  /** A letter with its sign ("B♭"), before any quality is taught. */
  | { readonly type: 'letter'; readonly name: NoteName }
  /** The name of a note ("Sol"). */
  | { readonly type: 'note'; readonly name: NoteName }
  /** A symbol to turn into another. */
  | { readonly type: 'change'; readonly from: ChordSymbol; readonly to: ChordSymbol }
  /** A scale going up by its names, from the tonic; `marked` the places asked about. */
  | {
      readonly type: 'scale';
      readonly tonic: NoteName;
      readonly mode: ScaleMode;
      readonly notes: readonly PitchedNote[];
      readonly marked: readonly number[];
    }
  /** Some symbols of a stretch in a key, one of them marked. */
  | {
      readonly type: 'excerpt';
      readonly tonic: NoteName;
      readonly mode: ScaleMode;
      readonly symbols: readonly ChordSymbol[];
      readonly marked: number;
    };

/** The answers in words; each has its own text. */
export const CHORD_WORDS = [
  'root', // "Fundamental"
  'third', // "Terça"
  'fifth', // "Quinta"
  'rootPosition', // "Estado fundamental"
  'firstInversion', // "1ª inversão"
  'secondInversion', // "2ª inversão"
  'major', // "Maior"
  'minor', // "Menor"
  'dim', // "Diminuta"
  'aug', // "Aumentada"
  'lowerThird', // "Abaixar a terça"
  'raiseThird', // "Elevar a terça"
  'lowerFifth', // "Abaixar a quinta"
  'raiseFifth', // "Elevar a quinta"
  'twoTogether', // "Duas notas juntas"
  'twoInARow', // "Duas notas, uma depois da outra"
  'threeTogether',
  'threeInARow',
  // what can be said of a symbol
  'isMajor', // "É a tríade maior"
  'isMinor',
  'isDim',
  'isAug',
  'threeOrFour', // "Pode ser a tríade ou um acorde de quatro notas"
  'alwaysThree', // "É sempre a tríade diminuta"
  'alwaysFour', // "É sempre um acorde de quatro notas"
] as const;
export type ChordWord = (typeof CHORD_WORDS)[number];

/** What a statement says of the marked chord of a stretch. */
export const CHORD_FACTS = [
  'rootIs', // "A fundamental de Am é Lá"
  'tonicIs', // "A tônica do trecho é Dó"
  'qualityIs', // "Am é uma tríade menor"
  'setsKey', // "Am faz o trecho mudar para Lá menor" (never true)
] as const;
export type ChordFact = (typeof CHORD_FACTS)[number];

/** What a card of Ache o erro says about what it shows. */
export type ChordClaim =
  /** "= Dm" */
  | { readonly type: 'symbol'; readonly symbol: ChordSymbol }
  /** "fundamental Dó♯" */
  | { readonly type: 'rootIs'; readonly name: NoteName }
  /** "Sol aumentado" */
  | { readonly type: 'triad'; readonly triad: NamedTriad }
  /** "o mesmo que Dm" */
  | { readonly type: 'sameAs'; readonly symbol: ChordSymbol };

/** An option of a `chord` question. */
export type ChordOption =
  | { readonly kind: 'word'; readonly value: ChordWord }
  | { readonly kind: 'name'; readonly name: NoteName }
  /** A letter with its sign ("E♭"). */
  | { readonly kind: 'letter'; readonly name: NoteName }
  | { readonly kind: 'symbol'; readonly symbol: ChordSymbol }
  /** Names from the lowest note to the highest ("Dó – Sol – Mi"). */
  | { readonly kind: 'names'; readonly notes: readonly PitchedNote[] }
  | { readonly kind: 'staff'; readonly clef: Clef; readonly notes: readonly PitchedNote[] }
  /** From the root to the other two notes ("3ª maior e 5ª justa"). */
  | { readonly kind: 'intervals'; readonly third: IntervalClass; readonly fifth: IntervalClass }
  /** The two thirds from the root up, in semitones ("4 + 3"). */
  | { readonly kind: 'thirds'; readonly semitones: readonly number[] }
  /** A written bar with the chord at each attack. */
  | { readonly kind: 'score'; readonly score: MeterScore }
  | {
      readonly kind: 'fact';
      readonly fact: ChordFact;
      readonly name?: NoteName;
      readonly quality?: TriadQuality;
    }
  | { readonly kind: 'card'; readonly visual: ChordVisual; readonly claim: ChordClaim };
export type ChordOptionKind = ChordOption['kind'];

/** What a `chord` question asks; each has its own text (the families in brackets). */
export const CHORD_ASKS = [
  'stacksInThirds', // [TR02] "Qual grupo pode ser ordenado em fundamental, terça e quinta?"
  'presentation', // [TR03] "Qual descrição combina com o desenho?"
  'markedPart', // [TR04] "A nota marcada é a fundamental, a terça ou a quinta?"
  'noteOfPart', // [TR06] "Qual nota é a quinta deste acorde?" (`part`)
  'letterOfNote', // [TR08, TR11] "Qual letra representa esta nota?"
  'noteOfLetter', // [TR09, TR10] "Que nota é esta?"
  'intervals', // [TR13, TR21, TR26, TR32] "Quais são os intervalos da fundamental às outras notas?"
  'notesOfTriad', // [TR14, TR27, TR33] "Quais são as notas de Ré maior?" (`triad`)
  'notesOfSymbol', // [TR18, TR53] "Quais notas correspondem à cifra?"
  'symbolOfNotes', // [TR17, TR23, TR29, TR35, TR52] "Qual é a cifra deste acorde?"
  'newThird', // [TR20] "Qual é a nova terça para o acorde virar menor?"
  'quality', // [TR37] "Qual é a qualidade desta tríade?"
  'wrongLabel', // [TR38] "Qual cartão tem a cifra errada?"
  'thirdsOfSymbol', // [TR39] "Qual sequência de terças forma este acorde?"
  'operation', // [TR41] "O que fazer para chegar à outra cifra?"
  'spellPart', // [TR42] "Como se escreve a quinta deste acorde?" (`part`)
  'whatItTells', // [TR71] "O que dá para afirmar sobre esta cifra?"
  'wrongReading', // [TR72] "Qual cartão lê a cifra errado?"
  'staffOfSymbol', // [TR44] "Qual pauta mostra esta cifra?"
  'wrongStaff', // [TR45] "Em qual cartão a escrita não combina com a cifra?"
  'rootOfNotes', // [TR46] "Qual é a fundamental desta tríade?"
  'bassOfNotes', // [TR47] "Qual nota está no baixo?"
  'sameState', // [TR48] "Qual tem a mesma fundamental e o mesmo baixo?"
  'state', // [TR49] "Em que estado está esta tríade?"
  'bassOfInversion', // [TR51] "Qual nota fica no baixo?" (`inversion`)
  'qualityInScale', // [TR65] "Que tríade formam as notas marcadas?"
  'symbolInScale', // [TR66] "Qual é a cifra da tríade que começa na nota marcada?"
  'realization', // [TR68] "Qual pauta mostra este acorde com esta duração?" (`beats`)
  'factOfExcerpt', // [TR69] "Qual frase está certa?"
] as const;
export type ChordAsk = (typeof CHORD_ASKS)[number];

/** Relâmpago and Ache o erro about chords. */
export interface ChordQuestion {
  readonly kind: 'chord';
  readonly index: number;
  readonly ask: ChordAsk;
  readonly visual?: ChordVisual;
  readonly options: readonly ChordOption[];
  readonly correctIndex: number;
  /** The part of the chord asked for (`noteOfPart`, `spellPart`). */
  readonly part?: TriadPart;
  /** The triad asked for by its name (`notesOfTriad`). */
  readonly triad?: NamedTriad;
  /** The state asked for (`bassOfInversion`). */
  readonly inversion?: Inversion;
  /** How long the chord lasts, in beats (`realization`). */
  readonly beats?: number;
  /** What the material says of the symbols shown. */
  readonly context?: SymbolContext;
  /** Ache o erro: four cards, one wrong. */
  readonly spot?: boolean;
}

/**
 * What a listening question tells of the chord heard, never its answer: the root (an inversion is only
 * heard against it), the quality or the state when given, and the bar asked about, from 1.
 */
export interface HeardChord {
  readonly root: NoteName;
  readonly quality?: TriadQuality;
  readonly inversion?: Inversion;
  readonly bar?: number;
}

/** A note written on the staff: its place and its sign (a type, not an interface: it is stored as JSON). */
export type PlacedNote = {
  readonly step: number;
  readonly sign: PrintedSign;
};

/** The key of a symbol: what is written. */
export const chordSymbolKey = ({ root, mark, bass }: ChordSymbol): string =>
  `${root.letter}${root.sign}:${mark}${bass ? `/${bass.letter}${bass.sign}` : ''}`;

/** The key of an option that repeats itself (a word, a name, a symbol); undefined for a drawn one. */
export function chordOptionKey(option: ChordOption): string | undefined {
  switch (option.kind) {
    case 'word':
      return `word:${option.value}`;
    case 'name':
    case 'letter':
      return `${option.kind}:${option.name.letter}${option.name.sign}`;
    case 'symbol':
      return `symbol:${chordSymbolKey(option.symbol)}`;
    case 'intervals':
      return `intervals:${option.third.quality}:${option.fifth.quality}`;
    case 'thirds':
      return `thirds:${option.semitones.join('+')}`;
    case 'fact':
      return `fact:${option.fact}`;
    case 'names':
    case 'staff':
    case 'score':
    case 'card':
      return undefined;
  }
}
