/**
 * Questions of the trail games played on a keyboard or with note names (stage T2), and the
 * shared shapes every trail question has. The API draws them from a seed, sends them without
 * the right answer, and grades each answer here.
 */

import {
  type Clef,
  type IntervalClass,
  type KeySignSymbol,
  type Letter,
  type PitchedNote,
  type PrintedSign,
  type ScaleMode,
  accidentalOfSign,
  keyboard,
  keyOfSymbols,
  midiOf,
  noteAtStep,
  pathStepsRight,
  resolveBars,
  sameNote,
  whiteKeyNote,
  type WrittenNote,
} from '@clube/theory';
import type { ListenQuestion, Sound } from '../listen/questions';
import {
  type NoteName,
  type NotePairsQuestion,
  type PathSequenceQuestion,
  type PitchQuestion,
  gradePathSequence,
  gradePitchPath,
} from '../pitch/questions';
import {
  type FillQuestion,
  type RhythmPairsQuestion,
  type RhythmQuestion,
  type RhythmSequenceQuestion,
  type RhythmSpotQuestion,
  fillExample,
  gradeFill,
  gradeRhythmSequence,
} from '../rhythm/questions';
import type { IntervalQuestion } from '../interval/questions';
import type { ChordQuestion, ChordSymbol, PlacedNote, SymbolContext } from '../chord/questions';
import type { MeterQuestion, MeterScore } from '../rhythm/meter-questions';
import { type ScaleSequenceQuestion, gradeScaleSequence, scaleSequenceFits } from '../scale/questions';
import {
  type KeyPairsQuestion,
  type KeySignatureQuestion,
  type KeyStaff,
  gradeKeySignature,
  keySignatureFits,
} from '../keysig/questions';

/** A keyboard on screen: where it starts, how many white keys, and what shows on it. */
export interface KeyboardView {
  /** First (lowest) white key. */
  readonly first: PitchedNote;
  /** 7 = one octave, 14 = two. */
  readonly whiteKeys: number;
  /** Note names written on the white keys. */
  readonly labels: boolean;
  /** Keys lit before the answer (MIDI numbers): the key of the question, never the answer. */
  readonly lit: readonly number[];
  /**
   * T4 v2.0: a small map of the whole keyboard with this stretch marked and the Dó central, for a
   * stretch without the Dó central (the octave of the lit key must be told). No numbers.
   */
  readonly minimap?: boolean;
  /**
   * T3 v2.0: a white key (MIDI) marked with a dot as the reference of register (the Dó central,
   * the Sol of the 2nd line, the Dó of the 3rd space); never a key asked for.
   */
  readonly reference?: number;
}

/** What a "find" question asks; the screen turns it into words. */
export type FindPrompt =
  /** "Toque num grupo de 2 teclas pretas": any key of a group of that size. */
  | { readonly type: 'group'; readonly size: 2 | 3 }
  /** "Toque a branca logo à esquerda do grupo de 2". */
  | { readonly type: 'neighbor'; readonly side: 'left' | 'right'; readonly size: 2 | 3 }
  /**
   * "Toque a branca entre as 2 pretas"; T2 v2.0 also in the group of 3, between its 1st and 2nd
   * black keys (`gap` 1) or its 2nd and 3rd (`gap` 2).
   */
  | { readonly type: 'inside'; readonly size: 2 }
  | { readonly type: 'inside'; readonly size: 3; readonly gap: 1 | 2 }
  /** "Toque a branca logo depois do Dó" (up) or "logo antes" (down). */
  | { readonly type: 'step'; readonly letter: Letter; readonly direction: 'up' | 'down' }
  /** "Toque a nota que fica entre o Ré e o Fá". */
  | { readonly type: 'between'; readonly low: Letter; readonly high: Letter }
  /** "Toque o Mi". */
  | { readonly type: 'note'; readonly letter: Letter }
  /** "Toque todos os Dós": every key with that name on the keyboard. */
  | { readonly type: 'allNotes'; readonly letter: Letter }
  /** A key is lit: "Toque outro Sol, mais agudo" (or "mais grave"). */
  /**
   * "Toque outro Dó, mais agudo". T2 v2.0 (R1, `nearest`): "o próximo Dó", the one 7 white keys
   * away; a farther one with the same name is wrong.
   */
  | { readonly type: 'octave'; readonly letter: Letter; readonly direction: 'up' | 'down'; readonly nearest?: true }
  /**
   * A note on the staff: "Toque esta nota no teclado". The octave counts, unless the question
   * has two right keys (T4.7, level 1). Without `clefSign`, the treble clef.
   */
  | { readonly type: 'staff'; readonly note: PitchedNote; readonly clefSign?: Clef }
  /** Two notes on the staff: "Toque a mais grave" (down) or "a mais aguda" (up). */
  | {
      readonly type: 'staffPair';
      readonly notes: readonly PitchedNote[];
      readonly direction: 'up' | 'down';
      readonly clefSign?: Clef;
    }
  /**
   * T7: from the lit key, "Toque um semitom mais agudo" (`distance` 1) or "um tom mais grave" (2).
   * `from` is the name of the lit key, when the question tells it (M2: "a partir do Fá♯").
   */
  | {
      readonly type: 'move';
      readonly distance: 1 | 2;
      readonly direction: 'up' | 'down';
      readonly from?: PitchedNote;
    }
  /**
   * T7: "Toque o Mi♭". With a lit key, it is the natural of the same letter, the reference of the
   * region ("A tecla acesa é o Sol. Toque o Sol♭"); the pitch counts, never the spelling.
   */
  | { readonly type: 'spelled'; readonly note: PitchedNote }
  /** T7 (A5): the lit key is this altered note: "Toque a nota depois do bequadro". */
  | { readonly type: 'cancel'; readonly note: PitchedNote }
  /**
   * T7.10, Caminho das notas (`pitch_path`): from the lit key, one key per step, each step measured
   * from the key chosen before; a key may come again. Semitones, + going up.
   */
  | {
      readonly type: 'path';
      readonly steps: readonly number[];
      /** T8 (EM26, EM33): the scale the steps come from ("Em Sol maior"), told as context. */
      readonly scale?: NoteName;
      /** T11: the mode of `scale`; without it, major. */
      readonly mode?: ScaleMode;
    }
  /** T7.6: written bars with one note outlined (`score.marked`): "Toque a nota marcada". */
  | { readonly type: 'measure'; readonly score: MeterScore }
  /**
   * T8 (`pitch_path` without the steps told): "Construa Ré maior subindo a partir do Ré". The lit
   * keys are the given ones, the start last (EM15: a beginning already built); one key per place,
   * each step measured from the key chosen before, as the `path` of T7.10. The steps are the answer:
   * they come from the secret targets, never shown.
   */
  | {
      readonly type: 'scalePath';
      readonly scale: NoteName;
      readonly mode?: ScaleMode;
      readonly direction: 'up' | 'down';
    }
  /**
   * T8 (EM60): "Depois da tecla acesa, toque qualquer nota de Dó maior mais aguda, até o Sol":
   * every key of the scale between the lit one and the limit is right (the targets, all of them).
   */
  | {
      readonly type: 'inScale';
      readonly scale: NoteName;
      readonly direction: 'up' | 'down';
      readonly limit: PitchedNote;
    }
  /**
   * T9: notes written under a key signature (AC06, AC38, AC47: one; AC41: three to five, tapped in
   * order). Each tap is the pitch the note sounds, in its register: the key signature and the signs
   * of the bar decide it, never the place alone. With several notes, every place is graded in order
   * (`gradeKeyStaffRow`).
   */
  | { readonly type: 'keyStaff'; readonly staff: KeyStaff }
  /** T10 (IN14): "A partir do Lá (tecla acesa), toque 3 semitons abaixo". Any spelling: the key counts. */
  | {
      readonly type: 'semitones';
      readonly from: PitchedNote;
      readonly value: number;
      readonly direction: 'up' | 'down';
    }
  /**
   * T10 (IN22, IN43, IN44): "A partir do Mi, toque uma 6ª menor acima". Without a direction, the
   * perfect unison: the lit key itself.
   */
  | {
      readonly type: 'interval';
      readonly from: PitchedNote;
      readonly interval: IntervalClass;
      readonly direction?: 'up' | 'down';
    }
  /**
   * T10 (IN72): "Começa no Ré (tecla acesa). Ouça e toque a segunda nota": the sound has the two
   * notes; the key tapped stays silent until the answer (`confirm`).
   */
  | { readonly type: 'heard'; readonly from: PitchedNote; readonly sound: Sound }
  /**
   * T11 (EMN46): "Toque o grau 3 de Mi menor (tecla acesa: o grau 1)"; degree 8 is the upper tonic.
   * One exact key: the lit key fixes the register.
   */
  | { readonly type: 'scaleDegree'; readonly scale: NoteName; readonly mode: ScaleMode; readonly degree: number }
  /**
   * Monte o acorde (TR16, TR24, TR30, TR36, TR73): "Monte Dm": the root is the lit key, never chosen; the
   * other notes are selected in any order, in the first octave above it. The keys count, never a
   * spelling. `anyOctave` (TR54): the lit key is the bass of the symbol, and each of the other notes may
   * be in any octave shown above it.
   */
  | {
      readonly type: 'chord';
      readonly symbol: ChordSymbol;
      readonly from: PitchedNote;
      readonly anyOctave?: boolean;
      readonly context?: SymbolContext;
    }
  /** TR58: a chord heard from its lit root: select the other two keys, silent until the answer. */
  | { readonly type: 'heardChord'; readonly from: PitchedNote; readonly sound: Sound };

/** Ache no instrumento: tap a key, a group, or every key with a name. */
export interface FindQuestion {
  readonly kind: 'find';
  readonly index: number;
  readonly keyboard: KeyboardView;
  readonly prompt: FindPrompt;
  /** Taps that answer the question: 1, or the number of keys asked for ("todos os Dós"). */
  readonly taps: number;
  /**
   * Right keys (MIDI numbers). Secret until the answer. With more keys than `taps`, any one is
   * right: a group question, or the two Fás of T4.7 (the note on the staff comes first).
   */
  readonly targets: readonly number[];
  /**
   * T4 v2.0: one right key, and a key with the same name in another octave is ~ (the name read
   * right, the register not). T9 (AC06, AC38, AC47): the same pitch class in another octave.
   */
  readonly octaveIsPartial?: boolean;
  /**
   * T3 v2.0: a tap chooses a key without a sound and another tap changes it; "Pronto" sends the
   * answer, and only then the right key sounds.
   */
  readonly confirm?: boolean;
  /**
   * T2 v2.0: the question asks for a natural note. A black key tapped is wrong, and the feedback
   * says to look among the white keys: the black ones have names too, seen later (sheet §3).
   */
  readonly naturalOnly?: boolean;
  /**
   * T2 v2.0 (G1, sheet §5): each whole group of black keys also has a bigger area to tap, above
   * the keyboard, never over a white key; any of them may be tapped, so none tells the answer.
   */
  readonly groupArea?: boolean;
  /**
   * T2 v2.0 (R3): select every key asked for. A tap selects or unselects, in silence; "Pronto"
   * sends a selection that is not empty. Nothing tells how many: `taps` is 1 and not used. The
   * exact set is ✓, some of it with no wrong key ~, any wrong key ✗.
   */
  readonly multiSelect?: boolean;
  /** T10 (IN72): heard to its end, with the sound on, before the key is sent. */
  readonly mustHear?: boolean;
  readonly soundRequired?: boolean;
}

/**
 * T4 v2.0 · Monte a sequência no teclado: a melody on the staff, its keys tapped in order. A key
 * may come again (a repeated note). All the notes are on the keyboard shown.
 */
export interface KeySequenceQuestion {
  readonly kind: 'keySequence';
  readonly index: number;
  /** Clef of the staff; without it, treble. */
  readonly clefSign?: Clef;
  readonly notes: readonly PitchedNote[];
  readonly keyboard: KeyboardView;
  /** The key of each note, in order (MIDI numbers). Secret until the answer. */
  readonly targets: readonly number[];
  /** T3 v2.0: the keys tapped make no sound before "Pronto"; then the melody sounds. */
  readonly silentTaps?: boolean;
}

/** What a name question shows. */
export type NameStimulus =
  /** A key lights up and sounds: "Que nota é esta?" */
  | { readonly type: 'key'; readonly keyboard: KeyboardView }
  /**
   * Only text: "Que nota vem depois do Mi?". T2 v2.0 (`inOrder`): "Na ordem das notas naturais,
   * qual vem depois do Mi?", the order of the names going up said in the question.
   */
  | { readonly type: 'after' | 'before'; readonly letter: Letter; readonly inOrder?: true }
  /**
   * "Que nota fica entre o Ré e o Fá?". T2 v2.0 (`direction`): the way is said, so the answer is
   * one ("em direção ao grave, entre o Ré e o Si" is the Dó, never the long way round).
   */
  | { readonly type: 'between'; readonly low: Letter; readonly high: Letter; readonly direction?: 'up' | 'down' }
  /**
   * A run of names with a gap, going up or down: "Dó, Ré, __, Fá". `null` is the gap. T2 v2.0
   * (`direction`): the way is said in the question.
   */
  | { readonly type: 'gap'; readonly sequence: readonly (Letter | null)[]; readonly direction?: 'up' | 'down' };

/** Relâmpago without a staff: 4 names, always neighbours of the right one. */
export interface NameQuestion {
  readonly kind: 'name';
  readonly index: number;
  readonly stimulus: NameStimulus;
  readonly options: readonly Letter[];
  readonly correctIndex: number;
}

/** What a question about lit keys asks, answered with buttons. */
export const KEY_ASKS = [
  'countBlacks', // a group lights up: "Quantas pretas tem este grupo?"
  'countNotes', // "Quantos Dós tem este teclado?"
  'whichKey', // two keys light up: "Qual delas é o Mi?"
  'isKey', // one key lights up: "Esta tecla é o Dó?"
] as const;
export type KeyAsk = (typeof KEY_ASKS)[number];

/** Words that answer it. "Tecla 1" is always the one on the left. */
export const KEY_ANSWERS = ['2', '3', 'key1', 'key2', 'yes', 'no'] as const;
export type KeyAnswer = (typeof KEY_ANSWERS)[number];

/** A keyboard to look at, not to tap, with 2 answers. */
export interface KeyChoiceQuestion {
  readonly kind: 'keyChoice';
  readonly index: number;
  readonly ask: KeyAsk;
  readonly keyboard: KeyboardView;
  /** The note asked about (all but `countBlacks`). */
  readonly letter?: Letter;
  readonly options: readonly KeyAnswer[];
  readonly correctIndex: number;
}

/** Relâmpago on the staff: 4 names (stages T3 and T4). */
export interface StaffQuestion {
  readonly kind: 'staff';
  readonly index: number;
  readonly note: PitchedNote;
  /** Clef of the staff; without it, treble (every question before T4). */
  readonly clefSign?: Clef;
  /**
   * T4 v2.0 (VIZ): the question is the name of the place right above or below the note shown,
   * "Qual nota fica logo acima desta?"; without it, the name of the note shown.
   */
  readonly neighbour?: 'above' | 'below';
  readonly options: readonly Letter[];
  readonly correctIndex: number;
}

/** What a question with words as answers asks about the staff (T3.1 to T3.5, T4.1 to T4.4). */
export const STAFF_TEXT_ASKS = [
  'lineOrSpace', // "A nota está numa linha ou num espaço?"
  'whichLine', // "Em que linha está a nota?"
  'whichSpace', // "Em que espaço está a nota?"
  'whichPlace', // "Onde está a nota?"
  'noteAt', // two notes: "Qual está na 2ª linha?" (`place`)
  'higher', // two notes: "Qual nota é mais aguda?"
  'lower', // two notes: "Qual nota é mais grave?"
  'compare', // two notes: "A Nota 2 é mais grave ou mais aguda que a Nota 1?"
  'whichNote', // two notes: "Qual delas é o Ré?" (`letter`)
  'whichClef', // a staff without its clef, with the name under the note: "Qual é a clave?"
  'whichLedger', // "Em que linha suplementar está a nota?"
  'whichOutside', // T4 v2.0 (SUP): "Onde está a nota?", lines and spaces outside the staff (`aboveSpace1`)
  'movement', // T4 v2.0 (REL): three notes, "Como a melodia andou?" (`upUp`, `downSame`...); T3 v2.0 (TR): also four (`upSameDown`)
  'direction', // T3 v2.0 (DR): two notes, "A melodia sobe ou desce?" (`ascending`, `descending`)
  'compareSame', // T3 v2.0 (CI): two notes on the same clef, "A Nota 2 é igual, mais grave ou mais aguda que a Nota 1?"
  'keyOrder', // T3 v2.0 (CT): two notes, "Qual teclado mostra as notas na mesma ordem?" (two keyboards as options)
  'clefLine', // T3 v2.0 (SG): a staff with the clef and no note, "Em que linha a clave de sol marca o Sol?"
  'whichRegister', // T3 v2.0 (RG): two notes with the same name (`letter`), "Qual delas é o Mi mais agudo?" (`register`)
  'compareClefs', // Nota 1 on `clefSign`, Nota 2 on the other clef: "A Nota 2 é igual, mais grave ou mais aguda…?"
  'isNote', // "Esta nota é o Mi?" (`letter`)
  'isG', // `isNote` of the Sol, as rounds before 2026-12-14 stored it
] as const;
export type StaffTextAsk = (typeof STAFF_TEXT_ASKS)[number];

/**
 * Words that answer a staff question; lines and spaces are counted from the bottom, ledger
 * lines (`above1`, `below2`) from the staff.
 */
export type StaffAnswer =
  | 'line'
  | 'space'
  | `line${1 | 2 | 3 | 4 | 5}`
  | `space${1 | 2 | 3 | 4}`
  | `${'above' | 'below'}${1 | 2}`
  | OutsidePlace
  | Movement
  | Movement3
  | 'ascending'
  | 'descending'
  | KeyOrder
  | Clef
  | 'note1'
  | 'note2'
  | 'same'
  | 'lower'
  | 'higher'
  | 'yes'
  | 'no';

/**
 * A place outside the staff, counted from it: `belowSpace1` is right under the 1st line, with no
 * ledger line; `belowLine1` the 1st ledger line; `belowSpace2` under it; `belowLine2` the 2nd.
 */
export type OutsidePlace = `${'above' | 'below'}${'Line' | 'Space'}${1 | 2}`;

/** The two moves of three notes: up, down or the same, the first move then the second (never both the same). */
export type Movement = Exclude<`${'up' | 'same' | 'down'}${'Up' | 'Same' | 'Down'}`, 'sameSame'>;

/** The three moves of four notes (T3 v2.0, TR), never all the same note. */
export type Movement3 = Exclude<
  `${'up' | 'same' | 'down'}${'Up' | 'Same' | 'Down'}${'Up' | 'Same' | 'Down'}`,
  'sameSameSame'
>;

/**
 * T3 v2.0 (CT): a keyboard with the keys of the two notes marked "1" and "2". `note1Left`: the
 * "1" on the left key (Nota 1 is the lower one); `note1Right`: on the right key.
 */
export type KeyOrder = 'note1Left' | 'note1Right';

const ways = ['up', 'same', 'down'] as const;
const Ways = ['Up', 'Same', 'Down'] as const;

/**
 * Every word that answers a staff question, for the contract and the check of stored rounds.
 * Built from the same parts as `StaffAnswer`; `staff-answers.test.ts` checks it is the whole type.
 */
export const STAFF_ANSWERS: readonly StaffAnswer[] = [
  'line',
  'space',
  ...([1, 2, 3, 4, 5] as const).map((n) => `line${n}` as const),
  ...([1, 2, 3, 4] as const).map((n) => `space${n}` as const),
  ...(['above', 'below'] as const).flatMap((side) => ([1, 2] as const).map((n) => `${side}${n}` as const)),
  ...(['above', 'below'] as const).flatMap((side) =>
    (['Line', 'Space'] as const).flatMap((what) => ([1, 2] as const).map((n) => `${side}${what}${n}` as const)),
  ),
  ...ways.flatMap((a) => Ways.map((b) => `${a}${b}` as const)).filter((m): m is Movement => m !== 'sameSame'),
  ...ways
    .flatMap((a) => Ways.flatMap((b) => Ways.map((c) => `${a}${b}${c}` as const)))
    .filter((m): m is Movement3 => m !== 'sameSameSame'),
  'ascending',
  'descending',
  'note1Left',
  'note1Right',
  'treble',
  'bass',
  'note1',
  'note2',
  'same',
  'lower',
  'higher',
  'yes',
  'no',
];

/** Relâmpago on the staff with words as answers. */
export interface StaffTextQuestion {
  readonly kind: 'staffText';
  readonly index: number;
  readonly ask: StaffTextAsk;
  /** False when no clef is drawn: before it is taught (T3.1), or because it is the question (`whichClef`). */
  readonly clef: boolean;
  /** Which clef; without it, treble (every question before T4). */
  readonly clefSign?: Clef;
  /**
   * One note, or two side by side ("1" and "2"). `whichClef`: the place of the note, as the
   * treble clef reads it whatever the answer, since the octave would give the clef away.
   */
  readonly notes: readonly PitchedNote[];
  /** noteAt: the line or space asked for. */
  readonly place?: StaffAnswer;
  /** whichNote, isNote: the note asked for; whichClef: the name written under the note. */
  readonly letter?: Letter;
  /**
   * T3 v2.0: nothing sounds, not even after the answer. A staff without a clef shows places, not
   * pitches (sheet T3 v2.0, §3: "não reproduzir uma altura arbitrária").
   */
  readonly silent?: boolean;
  /** keyOrder: the keyboard both options draw, the same in both; `lit` has the keys of the notes, low first. */
  readonly keyboard?: KeyboardView;
  /** whichRegister: the one asked for, the lower or the higher of the two. */
  readonly register?: 'lower' | 'higher';
  readonly options: readonly StaffAnswer[];
  readonly correctIndex: number;
}

/** A card of Ache o erro: a note on a small staff and the name written under it. */
export interface SpotCard {
  readonly note: PitchedNote;
  readonly letter: Letter;
}

/** Ache o erro: 4 cards, 3 with the right name and 1 with the wrong one, which is the answer. */
export interface SpotQuestion {
  readonly kind: 'spot';
  readonly index: number;
  /** Clef of the 4 staves; without it, treble. */
  readonly clefSign?: Clef;
  readonly options: readonly SpotCard[];
  readonly correctIndex: number;
}

/**
 * "Qual pauta mostra a mesma nota?": a note on one clef and 2 small staves on the other. Without
 * `clefSign`, the note on the treble clef (version 1.0 always).
 */
export interface SameNoteQuestion {
  readonly kind: 'sameNote';
  readonly index: number;
  /** Clef of the note; the 2 staves are on the other clef. */
  readonly clefSign?: Clef;
  readonly note: PitchedNote;
  readonly options: readonly PitchedNote[];
  readonly correctIndex: number;
}

/** What a Ponha na pauta asks the student to write. */
export type PlacePrompt =
  /**
   * "Ponha o Lá" (any octave on the staff), or "Ponha o Lá em cima da pauta" (`side`). T3 v2.0,
   * with a reference of register (`register`, one exact place): "Ponha o Mi mais agudo",
   * "Ponha o Dó central".
   */
  | {
      readonly type: 'note';
      readonly letter: Letter;
      readonly side?: 'above' | 'below';
      readonly register?: 'lower' | 'higher' | 'middleC';
    }
  /** "Ponha a nota desta tecla": the lit key; the octave counts, told by the marked Dó central. */
  | { readonly type: 'key'; readonly keyboard: KeyboardView }
  /** "Ponha a nota logo acima desta" (up) or "logo abaixo" (down). */
  | { readonly type: 'step'; readonly direction: 'up' | 'down'; readonly reference: PitchedNote }
  /** "Escreva esta mesma nota na outra clave": `reference` is written on the clef the question is not on. */
  | { readonly type: 'otherClef'; readonly reference: PitchedNote }
  /**
   * T7 (P4): "Escreva o Lá♭": the letter and the sign to write, in the stretch of the staff the note
   * moves on (`minStep` to `maxStep`), where only one place has that letter. No octave is told.
   */
  | { readonly type: 'spelled'; readonly letter: Letter; readonly sign: PrintedSign }
  /**
   * T8 (EM40): "Escreva o grau 7 de Sol maior": the tonic is written as a fixed note (`context`), and
   * the note moves between it and its octave, where each letter has one place; the name is the
   * answer (letter and sign), never told.
   */
  | {
      readonly type: 'scaleDegree';
      readonly scale: NoteName;
      readonly degree: number;
      /** T11 (EMN32): the form and the way it goes, under the key signature of the staff (`key`). */
      readonly mode?: ScaleMode;
      readonly direction?: 'up' | 'down';
    }
  /**
   * T8 (EM46): "Corrija o grau 7 de Dó maior": the note starts where it is written wrong, with the
   * sign it has (`written`); the student moves it and/or changes its sign.
   */
  | { readonly type: 'fixWritten'; readonly scale: NoteName; readonly degree: number; readonly written: WrittenNote }
  /**
   * T9 (AC45): "Escreva Ré, Mi, Fá♯ em ordem, sem repetir os sinais da armadura": three to five notes,
   * each moved to its place; only the places are written (the key signature gives the signs), and
   * the answer is the place of each note, in order (`{ steps }`).
   */
  | { readonly type: 'row'; readonly names: readonly NoteName[] }
  /**
   * T10 (IN24, IN33, IN41, IN46, IN47, IN75): "A partir do Fá, escreva uma 3ª menor acima". The start is
   * the fixed note (`context`); the name and the sign are the answer, never told. IN75 also shows the
   * scale the note belongs to. Isolated notes: no sign goes from one to the other.
   */
  | {
      readonly type: 'interval';
      readonly from: PitchedNote;
      readonly interval: IntervalClass;
      readonly direction?: 'up' | 'down';
      readonly scale?: NoteName;
    }
  /** T10 (IN12): "A partir do Mi, escreva a 6ª acima, sem alteração": the number alone. */
  | {
      readonly type: 'number';
      readonly from: PitchedNote;
      readonly number: number;
      readonly direction: 'up' | 'down';
    }
  /** T10 (IN35, IN49): "Dó–Lá: mude a chegada para formar uma 6ª menor": it starts as written (`to`). */
  | {
      readonly type: 'change';
      readonly from: PitchedNote;
      readonly to: PitchedNote;
      readonly interval: IntervalClass;
    }
  /** T10 (IN54): "Mantenha o Fá e escreva o Dó uma oitava acima": `kept` is the fixed note. */
  | {
      readonly type: 'invert';
      readonly kept: PitchedNote;
      readonly moved: PitchedNote;
      readonly direction: 'up' | 'down';
    }
  /**
   * TR43: "Escreva a terça e a quinta de D(♯5)": the root is the fixed note (`context`) and the other two are
   * written on the same column, each with its place and its sign; the answer is `{ notes }`.
   */
  | { readonly type: 'chord'; readonly symbol: ChordSymbol };

/** Ponha na pauta: the student moves a note up and down the staff. Places are steps above the bottom line. */
export interface PlaceQuestion {
  readonly kind: 'place';
  readonly index: number;
  /** Clef of the staff to write on; without it, treble. */
  readonly clefSign?: Clef;
  readonly prompt: PlacePrompt;
  /** Where the note starts: never a right place. */
  readonly start: number;
  /** The lowest and the highest place the note goes to. */
  readonly minStep: number;
  readonly maxStep: number;
  /** Right places, from the lowest. Secret until the answer. */
  readonly targets: readonly number[];
  /**
   * T7 (P4): the sign is chosen apart (Sem sinal · ♯ · ♭ · ♮), kept while the note moves, and sent
   * with the place. The answer is `{ step, sign }`.
   */
  readonly signs?: boolean;
  /**
   * T7 (P4 with ♮): a note written before it in the same bar, fixed, with its sign: the bequadro is
   * asked only with an alteration still in force. T11 (`bar`): a bar line after it, which ends its
   * sign.
   */
  readonly context?: { readonly step: number; readonly sign: PrintedSign; readonly bar?: boolean };
  /**
   * T8 (EM40, EM46): the sign of the right note, when the prompt does not tell it. Secret until the
   * answer. A natural is written without a sign; a ♮ there is a sign of courtesy, never a mistake.
   */
  readonly targetSign?: PrintedSign;
  /**
   * T9 (AC43–AC45): the key signature of the staff written on. Only places are written: the
   * question says not to repeat the key signature's signs, and the note has no sign of its own.
   * T11 (EMN32), with `signs`: the note may need a sign of its own against it.
   */
  readonly key?: readonly KeySignSymbol[];
  /** The signs of several notes written together, one for each of `targets`. Secret until the answer. */
  readonly targetSigns?: readonly PrintedSign[];
  /** T9 (AC44): only the exact place is right (the same letter in another octave is ✗, not ~). */
  readonly exact?: boolean;
}

/** A note of Pares, on its own small staff. */
export interface PairCard {
  readonly note: PitchedNote;
  /** Without it, treble. */
  readonly clefSign?: Clef;
}

/** Pares: link each of 3 notes to its name, or to the same note on the other clef (`partners`). */
export interface PairsQuestion {
  readonly kind: 'pairs';
  readonly index: number;
  readonly cards: readonly PairCard[];
  /** The 3 names, in another order; empty with `partners`. */
  readonly names: readonly Letter[];
  /** The same 3 notes on the other clef, in another order. */
  readonly partners?: readonly PairCard[];
  /** For each card, the position of its name or partner. Secret until the answer. */
  readonly matches: readonly number[];
}

/** What every Monte a sequência has: the notes, the cards and the names in order. */
interface SequenceBase {
  readonly kind: 'sequence';
  readonly index: number;
  readonly notes: readonly PitchedNote[];
  /** The names to choose from, shuffled; one of them does not fit (or the bank of the 7). */
  readonly cards: readonly Letter[];
  /** The names in order. Secret until the answer. */
  readonly answer: readonly Letter[];
  /**
   * T4 v2.0: ~ with at least one name right in its place (not all). Without it (rounds of
   * version 1.0), ~ with half of them or more.
   */
  readonly partialFromOne?: boolean;
}

/**
 * Monte a sequência on a staff: one empty place for each note and cards with names, one more
 * than the places. The student puts the names in order.
 */
export interface StaffSequenceQuestion extends SequenceBase {
  /** Clef of the staff; without it, treble. */
  readonly clefSign?: Clef;
  /**
   * T3 v2.0 (SN): the cards are a bank of names (the 7, in order), each one usable as many times
   * as needed; without it, each card goes to one place only.
   */
  readonly reusableCards?: boolean;
}

/**
 * T2 v2.0 (V5): no staff. The first name is given and fixed in the first place (`answer[0]`);
 * it is no evidence and does not count, so the grade is over the other places. `notes` are the
 * sounds, played only after the answer.
 */
export interface NamesSequenceQuestion extends SequenceBase {
  readonly given: Letter;
  /** The way the names go, said in the question. */
  readonly direction: 'up' | 'down';
}

/**
 * T2 v2.0 (A4): the melody heard, from the given first note; the cards are the bank of the 7
 * names (`reusableCards`), silent until "Pronto". The answers wait until it has played to its
 * end once (a sound that failed is never a mistake). The given name does not count, as in V5.
 */
export interface HeardSequenceQuestion extends SequenceBase {
  readonly given: Letter;
  readonly heard: Sound;
  readonly reusableCards?: boolean;
  /** The melody counts only with the app's sound on (see `ListenQuestion.soundRequired`). */
  readonly soundRequired?: boolean;
}

/** Monte a sequência, in one of its three shapes. */
export type SequenceQuestion = StaffSequenceQuestion | NamesSequenceQuestion | HeardSequenceQuestion;

/**
 * T1 v2.0 (CC, Relâmpago): two sentences about sounds, one of them right. Conceptual knowledge
 * (C15), never evidence of listening: no sound plays.
 */
export interface StatementQuestion {
  readonly kind: 'statement';
  readonly index: number;
  /** The ids of the two sentences; their words are in `packages/i18n` (`statements.<id>`). */
  readonly options: readonly string[];
  readonly correctIndex: number;
}

/** Any question of a trail round. */
/** The orders of a Monte a sequência with sounds. */
export const SOUND_SEQUENCE_ASKS = ['pitchOrder', 'lengthOrder', 'path'] as const;
export type SoundSequenceAsk = (typeof SOUND_SEQUENCE_ASKS)[number];

/** T1 v2.0: the ways a sound goes from one note to the next, on the arrows of DO. */
export const MOVES = ['up', 'same', 'down'] as const;
export type Move = (typeof MOVES)[number];

/**
 * T1 v2.0, Monte a sequência with sounds:
 * - `pitchOrder` (ATO) and `lengthOrder` (TO): cards that look the same, each one a sound (the
 *   card `i` plays `sounds[i]`), put from the lowest (shortest) to the highest (longest); every card
 *   goes to one place, there is no extra one;
 * - `path` (DO): the melody (`sounds[0]`) and a bank of arrows, each usable many times: an arrow
 *   for each move from one note to the next. The first note is not named; distances are not graded.
 * ✓ every place right, ~ at least one (not all), ✗ none; the API records x/n.
 */
export interface SoundSequenceQuestion {
  /** T1 v2.0 (O21, O22): the part whose skill this review item takes up again (set by the API). */
  readonly reviewOf?: string;
  readonly kind: 'soundSequence';
  readonly index: number;
  readonly ask: SoundSequenceAsk;
  readonly sounds: readonly Sound[];
  /** `path`: the arrows of the bank, in this order on the screen. */
  readonly arrows?: readonly Move[];
  /** How many places there are to fill. */
  readonly places: number;
  /** Secret until the answer: the card (order) or the arrow (path) of each place, by position. */
  readonly answer: readonly number[];
  /** Heard to its end before answering, only with the sound on (as the listen questions of T1 v2.0). */
  readonly mustHear?: boolean;
  readonly soundRequired?: boolean;
  readonly evenTiming?: boolean;
}

export type TrailQuestion =
  | FindQuestion
  | KeyChoiceQuestion
  | NameQuestion
  | StaffQuestion
  | StaffTextQuestion
  | ListenQuestion
  | SpotQuestion
  | SameNoteQuestion
  | PlaceQuestion
  | PairsQuestion
  | SequenceQuestion
  | KeySequenceQuestion
  | StatementQuestion
  | SoundSequenceQuestion
  // T5
  | RhythmQuestion
  | RhythmSpotQuestion
  | RhythmPairsQuestion
  | FillQuestion
  | RhythmSequenceQuestion
  // T6
  | MeterQuestion
  // T7
  | PitchQuestion
  | NotePairsQuestion
  | PathSequenceQuestion
  // T8
  | ScaleSequenceQuestion
  // T9
  | KeySignatureQuestion
  | KeyPairsQuestion
  // T10
  | IntervalQuestion
  // T12
  | ChordQuestion;

/** The kinds of question the app draws and shows (content 2.0). */
export const QUESTION_KINDS = [
  'find',
  'keyChoice',
  'name',
  'staff',
  'staffText',
  'listen',
  'spot',
  'sameNote',
  'place',
  'pairs',
  'sequence',
  'keySequence',
  'statement',
  'soundSequence',
  'rhythm',
  'rhythmSpot',
  'rhythmPairs',
  'fill',
  'rhythmSequence',
  'meter',
  'pitch',
  'notePairs',
  'pathSequence',
  'scaleSequence',
  'keySignature',
  'keyPairs',
  'noteInterval',
  'chord',
] as const satisfies readonly TrailQuestion['kind'][];

// every kind of TrailQuestion is in the list
const allKinds: Exclude<TrailQuestion['kind'], (typeof QUESTION_KINDS)[number]> extends never ? true : false = true;
void allKinds;

/**
 * Asks only version 1.0 had: the stems of T4.8 (staff questions with words) and the melody up or
 * down of T2.7 (by ear). Stored in the history, never shown again.
 */
const ASKS_OF_V1: Readonly<Record<string, readonly string[]>> = {
  staffText: ['stemDirection', 'stemSide', 'whichStem'],
  listen: ['melodyDirection', 'whichMelody'],
};

/**
 * False for a stored question of a game or ask that left the app; its shape is checked apart
 * (`readStoredQuestion`, `@clube/games/stored`). True for one the app can still show and grade. Questions kept from version 1.0
 * whose kind or ask left the app (the stems of T4.8, the melody up or down of T2.7) stay
 * in the history as they were, but are never offered again (Revisão, the teacher's lists).
 */
export function isCurrentQuestion(q: unknown): boolean {
  if (typeof q !== 'object' || q === null) return false;
  const kind = 'kind' in q ? q.kind : undefined;
  if (!(QUESTION_KINDS as readonly unknown[]).includes(kind)) return false;
  // a listening question keeps what it asks in `prompt`; a staff question, in `ask`
  const asked = kind === 'listen' ? ('prompt' in q ? q.prompt : undefined) : 'ask' in q ? q.ask : undefined;
  return !ASKS_OF_V1[String(kind)]?.includes(String(asked));
}

/** The kinds answered otherwise than by choosing one option. */
const NOT_OPTIONS = [
  'find',
  'place',
  'pairs',
  'sequence',
  'keySequence',
  'soundSequence',
  'rhythmPairs',
  'fill',
  'rhythmSequence',
  'notePairs',
  'pathSequence',
  'scaleSequence',
  'keySignature',
  'keyPairs',
] as const;

/** The questions answered by choosing one of the options. */
export type OptionQuestion = Exclude<TrailQuestion, { kind: (typeof NOT_OPTIONS)[number] }>;

/** True for a question answered by choosing one of its options. */
export const hasOptions = (q: TrailQuestion): q is OptionQuestion =>
  !(NOT_OPTIONS as readonly string[]).includes(q.kind);

/**
 * An answer: the option chosen, the keys tapped in order, the place on the staff, the
 * position of the name linked to each card, or the names in order.
 */
export type TrailAnswer =
  | { readonly optionIndex: number }
  | { readonly keys: readonly number[] }
  /** T7 (P4): the place and the sign chosen apart. Before `{ step }`, so a stored one keeps its sign. */
  | { readonly step: number; readonly sign: PrintedSign }
  | { readonly step: number }
  | { readonly pairs: readonly number[] }
  | { readonly names: readonly Letter[] }
  /**
   * T1 v2.0 (soundSequence): the card or the arrow put in each place, by position. T5: the piece
   * of the bank (fill) or the card (rhythmSequence) of each place.
   */
  | { readonly order: readonly number[] }
  /** T1 v2.0 (X2): the options chosen together, in any order. */
  | { readonly optionIndexes: readonly number[] }
  /** T9 (AC45): the place of each note written, in order. */
  | { readonly steps: readonly number[] }
  /** T9 (AC31–AC36): the signs written, in order, after the given one (none: an empty key signature). */
  | { readonly keySigns: readonly KeySignSymbol[] }
  /** The notes written together on one column, in any order (`place` of a chord). */
  | { readonly notes: readonly PlacedNote[] };

/** ✓ right, ~ part of it (some of the keys, the name in another octave, some pairs), ✗ wrong. */
export type GradeResult = 'correct' | 'partial' | 'wrong';

/** The grade of one answer and what the screen needs to explain it. */
export interface TrailGrade {
  readonly result: GradeResult;
  /** Option questions: the right option. */
  readonly correctIndex?: number;
  /** Key questions: the right keys (a group question: the group the student should have found). */
  readonly correctKeys?: readonly number[];
  /** Ponha na pauta: the right places. */
  readonly correctSteps?: readonly number[];
  /** T7 (P4): the sign to write. */
  readonly correctSign?: PrintedSign;
  /** Pares: the position of the name of each card. */
  readonly correctPairs?: readonly number[];
  /** Monte a sequência: the names in order. */
  readonly correctNames?: readonly Letter[];
  /**
   * T1 v2.0 (soundSequence): the card or the arrow of each place. T5: the cards of the rhythm
   * heard (rhythmSequence); a right way to fill the length, the nearest to the answer (fill).
   */
  readonly correctOrder?: readonly number[];
  /** T1 v2.0 (X2): the right options, together. */
  readonly correctIndexes?: readonly number[];
  /** T9 (AC31–AC36): the key signature written by the convention, the given sign included. */
  readonly correctSigns?: readonly KeySignSymbol[];
  /** The notes of a chord to write, from the lowest. */
  readonly correctNotes?: readonly PlacedNote[];
}

/** True when the answer has the shape the question expects. */
export function answerFits(question: TrailQuestion, answer: TrailAnswer): boolean {
  if (question.kind === 'find') {
    if (!('keys' in answer)) return false;
    // T7.10 and T8 (pitch_path): one key per step, all on the keyboard, a key may come again
    if (question.prompt.type === 'path' || question.prompt.type === 'scalePath') {
      const onKeyboard = new Set(keyboard(question.keyboard.first, question.keyboard.whiteKeys).map((k) => k.midi));
      return answer.keys.length === question.taps && answer.keys.every((k) => onKeyboard.has(k));
    }
    if (!question.multiSelect) return answer.keys.length === question.taps;
    // R3: one key or more, each once, all on the keyboard
    const onKeyboard = new Set(keyboard(question.keyboard.first, question.keyboard.whiteKeys).map((k) => k.midi));
    return (
      answer.keys.length > 0 &&
      new Set(answer.keys).size === answer.keys.length &&
      answer.keys.every((k) => onKeyboard.has(k))
    );
  }
  if (question.kind === 'keySequence') return 'keys' in answer && answer.keys.length === question.notes.length;
  if (question.kind === 'soundSequence') {
    if (!('order' in answer) || answer.order.length !== question.places) return false;
    if (question.ask === 'path') {
      const arrows = question.arrows?.length ?? 0;
      return answer.order.every((a) => Number.isInteger(a) && a >= 0 && a < arrows);
    }
    // each card once: the order is a permutation of the cards
    return [...answer.order].sort((a, b) => a - b).join() === question.sounds.map((_, i) => i).join();
  }
  if (question.kind === 'place' && question.prompt.type === 'row') {
    const { minStep, maxStep } = question;
    return (
      'steps' in answer &&
      answer.steps.length === question.targets.length &&
      answer.steps.every((s) => Number.isInteger(s) && s >= minStep && s <= maxStep)
    );
  }
  if (question.kind === 'place' && question.prompt.type === 'chord') {
    const { minStep, maxStep, targets } = question;
    return (
      'notes' in answer &&
      answer.notes.length === targets.length &&
      new Set(answer.notes.map((n) => n.step)).size === targets.length &&
      answer.notes.every(({ step }) => Number.isInteger(step) && step >= minStep && step <= maxStep)
    );
  }
  if (question.kind === 'keySignature') return 'keySigns' in answer && keySignatureFits(answer.keySigns);
  if (question.kind === 'keyPairs') {
    return 'pairs' in answer && [...answer.pairs].sort().join() === question.matches.map((_, i) => i).join();
  }
  if (question.kind === 'place') {
    // T7 (P4): the sign is part of the answer
    if (question.signs && !('sign' in answer)) return false;
    return 'step' in answer && answer.step >= question.minStep && answer.step <= question.maxStep;
  }
  // T8: a bank item for every empty place (each card once, unless the bank is reusable)
  if (question.kind === 'scaleSequence') return 'order' in answer && scaleSequenceFits(question, answer.order);
  // T7.10 (Q2, Q5): a card for every place, each card once
  if (question.kind === 'pathSequence') {
    return (
      'order' in answer &&
      answer.order.length === question.steps.length &&
      new Set(answer.order).size === answer.order.length &&
      answer.order.every((i) => Number.isInteger(i) && i >= 0 && i < question.cards.length)
    );
  }
  // T5: a piece of the bank or a card for every place, each usable many times; never fewer
  if (question.kind === 'fill' || question.kind === 'rhythmSequence') {
    const places = question.kind === 'fill' ? question.pieces : question.places;
    const choices = question.kind === 'fill' ? question.bank.length : question.cards.length;
    return (
      'order' in answer &&
      answer.order.length === places &&
      answer.order.every((i) => Number.isInteger(i) && i >= 0 && i < choices)
    );
  }
  if (question.kind === 'pairs' || question.kind === 'rhythmPairs') {
    // each name or partner linked to one card
    return 'pairs' in answer && [...answer.pairs].sort().join() === question.cards.map((_, i) => i).join();
  }
  if (question.kind === 'notePairs') {
    // T8 (EM20): the degrees instead of names on the left
    return 'pairs' in answer && [...answer.pairs].sort().join() === question.matches.map((_, i) => i).join();
  }
  if (question.kind === 'sequence') {
    if (!('names' in answer) || answer.names.length !== question.notes.length) return false;
    // V5 and A4: the given name stays in the first place; the cards fill the others
    const given = 'given' in question;
    if (given && answer.names[0] !== question.given) return false;
    const placed = given ? answer.names.slice(1) : answer.names;
    if ('reusableCards' in question && question.reusableCards)
      return placed.every((name) => question.cards.includes(name));
    // each card goes to one place only
    const left = [...question.cards];
    return placed.every((name) => {
      const at = left.indexOf(name);
      if (at >= 0) left.splice(at, 1);
      return at >= 0;
    });
  }
  // T9 (AC05): one or more options, each once (how many is the student's to decide)
  if (question.kind === 'pitch' && question.correctSet) {
    if (!('optionIndexes' in answer)) return false;
    const chosen = answer.optionIndexes;
    return (
      chosen.length >= 1 &&
      new Set(chosen).size === chosen.length &&
      chosen.every((i) => Number.isInteger(i) && i >= 0 && i < question.options.length)
    );
  }
  // T1 v2.0 (X2): exactly `choose` options, each once
  if (question.kind === 'listen' && question.correctSet) {
    if (!('optionIndexes' in answer)) return false;
    const chosen = answer.optionIndexes;
    return (
      chosen.length === question.correctSet.length &&
      new Set(chosen).size === chosen.length &&
      chosen.every((i) => Number.isInteger(i) && i >= 0 && i < question.options.length)
    );
  }
  return 'optionIndex' in answer && answer.optionIndex >= 0 && answer.optionIndex < question.options.length;
}

/** Grades one answer. The answer must fit the question (see `answerFits`). */
export function gradeAnswer(question: TrailQuestion, answer: TrailAnswer): TrailGrade {
  if (question.kind === 'place' && question.prompt.type === 'row') {
    const result = gradeOrdered(question.targets, 'steps' in answer ? answer.steps : []);
    return { result, correctSteps: question.targets };
  }
  if (question.kind === 'keySignature') {
    const result = gradeKeySignature(question, 'keySigns' in answer ? answer.keySigns : []);
    return { result, correctSigns: question.answer };
  }
  if (question.kind === 'place' && question.prompt.type === 'chord') {
    return gradeWrittenChord(question, 'notes' in answer ? answer.notes : []);
  }
  if (question.kind === 'place') {
    if (question.signs) return gradeSpelledPlace(question, answer);
    return gradePlace(question, 'step' in answer ? answer.step : undefined);
  }
  if (question.kind === 'pathSequence') {
    const result = gradePathSequence(question, 'order' in answer ? answer.order : []);
    return { result, correctOrder: question.answer };
  }
  if (question.kind === 'scaleSequence') {
    const result = gradeScaleSequence(question, 'order' in answer ? answer.order : []);
    return { result, correctOrder: question.answer };
  }
  if (question.kind === 'fill') {
    const order = 'order' in answer ? answer.order : [];
    return { result: gradeFill(question, order), correctOrder: fillExample(question, order) };
  }
  if (question.kind === 'rhythmSequence') {
    const { result } = gradeRhythmSequence(question, 'order' in answer ? answer.order : []);
    return { result, correctOrder: question.answer };
  }
  // T5 (EP, RP): the 3 links of a bijection, so 2 right is impossible: 3 ✓, 1 ~, 0 ✗
  if (
    question.kind === 'pairs' ||
    question.kind === 'rhythmPairs' ||
    question.kind === 'notePairs' ||
    question.kind === 'keyPairs'
  ) {
    const linked = 'pairs' in answer ? answer.pairs : [];
    const right = question.matches.filter((name, card) => linked[card] === name).length;
    const result = right === question.matches.length ? 'correct' : right > 0 ? 'partial' : 'wrong';
    return { result, correctPairs: question.matches };
  }
  if (question.kind === 'sequence') {
    const names = 'names' in answer ? answer.names : [];
    // V5 and A4: the given first name is not graded
    const from = 'given' in question ? 1 : 0;
    const right = question.answer.filter((name, i) => i >= from && names[i] === name).length;
    const length = question.answer.length - from;
    const partial = question.partialFromOne ? right >= 1 : right >= length / 2;
    const result = right === length ? 'correct' : partial ? 'partial' : 'wrong';
    return { result, correctNames: question.answer };
  }
  if (question.kind === 'soundSequence') {
    const order = 'order' in answer ? answer.order : [];
    const right = soundSequenceRight(question, order);
    const result = right === question.places ? 'correct' : right > 0 ? 'partial' : 'wrong';
    return { result, correctOrder: question.answer };
  }
  if (question.kind === 'keySequence') {
    const keys = 'keys' in answer ? answer.keys : [];
    const { exact, named } = keySequenceCounts(question.targets, keys);
    const result = exact === question.targets.length ? 'correct' : named > 0 ? 'partial' : 'wrong';
    return { result, correctKeys: question.targets };
  }
  // T9 (AC05): ✓ the exact set; anything else ✗ (no partial)
  if (question.kind === 'pitch' && question.correctSet) {
    const chosen = 'optionIndexes' in answer ? answer.optionIndexes : [];
    const exact =
      chosen.length === question.correctSet.length && optionSetRight(question.correctSet, chosen) === chosen.length;
    return {
      result: exact ? 'correct' : 'wrong',
      correctIndex: question.correctIndex,
      correctIndexes: question.correctSet,
    };
  }
  // T1 v2.0 (X2): ✓ the two, ~ one of them, ✗ none
  if (question.kind === 'listen' && question.correctSet) {
    const right = optionSetRight(question.correctSet, 'optionIndexes' in answer ? answer.optionIndexes : []);
    const result = right === question.correctSet.length ? 'correct' : right > 0 ? 'partial' : 'wrong';
    return { result, correctIndex: question.correctIndex, correctIndexes: question.correctSet };
  }
  if (question.kind !== 'find') {
    const chosen = 'optionIndex' in answer ? answer.optionIndex : -1;
    return { result: chosen === question.correctIndex ? 'correct' : 'wrong', correctIndex: question.correctIndex };
  }
  const keys = 'keys' in answer ? answer.keys : [];
  // T7.10 and T8 (pitch_path): each step from the key chosen before
  const path = pathOf(question);
  if (path) {
    const result = gradePitchPath(path.start, path.steps, keys);
    return { result, correctKeys: question.targets };
  }
  // T9 (AC41): every note of the row, in order, its exact key
  if (question.prompt.type === 'keyStaff' && question.targets.length > 1) {
    return { result: gradeOrdered(question.targets, keys), correctKeys: question.targets };
  }
  if (question.octaveIsPartial) {
    const [tapped] = keys;
    const [target] = question.targets;
    const result = tapped === target ? 'correct' : samePitchClass(tapped, target!) ? 'partial' : 'wrong';
    return { result, correctKeys: question.targets };
  }
  if (question.prompt.type === 'chord' && question.prompt.anyOctave) return gradeAnyOctave(question.targets, keys);
  const targets = new Set(question.targets);
  if (question.multiSelect) {
    // R3: any wrong key ✗; the whole set ✓; some of it and nothing wrong ~
    const wrong = keys.some((k) => !targets.has(k));
    const hits = keys.filter((k) => targets.has(k)).length;
    const result = wrong ? 'wrong' : hits === targets.size ? 'correct' : 'partial';
    return { result, correctKeys: question.targets };
  }
  if (question.prompt.type === 'group') {
    // any key of a group of the right size; the whole group is the answer to show
    const tapped = keys[0];
    const hit = tapped !== undefined && targets.has(tapped);
    const groups = groupsOf(question.targets);
    const group = hit ? groups.find((g) => g.includes(tapped)) : groups[0];
    return { result: hit ? 'correct' : 'wrong', correctKeys: group ?? [] };
  }
  const right = new Set(keys.filter((k) => targets.has(k)));
  // any of the right keys will do: the one tapped, or all of them after a mistake
  if (targets.size > question.taps) {
    const hit = right.size === question.taps;
    return { result: hit ? 'correct' : 'wrong', correctKeys: hit ? keys : question.targets };
  }
  const result = right.size === targets.size ? 'correct' : right.size > 0 ? 'partial' : 'wrong';
  return { result, correctKeys: question.targets };
}

/** The keys of each pitch class, the lowest first. */
function byPitchClass(keys: readonly number[]): number[][] {
  const classes = new Map<number, number[]>();
  for (const key of [...keys].sort((a, b) => a - b)) classes.set(key % 12, [...(classes.get(key % 12) ?? []), key]);
  return [...classes.values()];
}

/** One key for each note of a chord whose notes may be in any octave: the lowest of each. */
const oneOfEach = (targets: readonly number[]): number[] => byPitchClass(targets).map((keys) => keys[0]!);

/**
 * A chord with its notes in any octave (TR54): ✓ one key of each note and nothing more; ~ one of the
 * notes and nothing more; ✗ a key outside the chord or the same note twice.
 */
function gradeAnyOctave(targets: readonly number[], keys: readonly number[]): TrailGrade {
  const notes = byPitchClass(targets);
  const chosen = notes.map((octaves) => keys.filter((k) => octaves.includes(k)).length);
  const extra = keys.some((k) => !targets.includes(k)) || chosen.some((n) => n > 1);
  const right = chosen.filter((n) => n === 1).length;
  const result = extra || right === 0 ? 'wrong' : right === notes.length ? 'correct' : 'partial';
  // a note right in any octave stays where it was tapped; the lowest key stands for one that is missing
  const correctKeys = notes.map((octaves) => keys.find((k) => octaves.includes(k)) ?? octaves[0]!);
  return { result, correctKeys: result === 'correct' ? keys : correctKeys };
}

/** The keys of a chord with its notes in any octave, as the answer counts them: each note once. */
export function chordKeysRight(targets: readonly number[], keys: readonly number[]): { right: number; total: number } {
  const notes = byPitchClass(targets);
  return { right: notes.filter((octaves) => keys.some((k) => octaves.includes(k))).length, total: notes.length };
}

/** T1 v2.0 (soundSequence): the places with the right card or arrow. */
export const soundSequenceRight = (question: SoundSequenceQuestion, order: readonly number[]): number =>
  question.answer.filter((item, i) => order[i] === item).length;

/**
 * True when two keys sound the same pitch class in different octaves. For the white keys of T4 it is
 * the same as the same white name; T9 asks it of black keys too (Fá♯ in another octave).
 */
const samePitchClass = (a: number | undefined, b: number): boolean =>
  a !== undefined && a !== b && (((a - b) % 12) + 12) % 12 === 0;

/**
 * T9 (AC41, AC45): ✓ every place of a row right, in order; ~ at least half of them (rounded up);
 * ✗ the rest. Nothing of the row is given, so every place counts.
 */
export function gradeOrdered(targets: readonly number[], answer: readonly number[]): 'correct' | 'partial' | 'wrong' {
  const right = targets.filter((t, i) => answer[i] === t).length;
  return right === targets.length ? 'correct' : right >= Math.ceil(targets.length / 2) ? 'partial' : 'wrong';
}

/** True when two keys are white keys with the same name (in any octave). */
const sameWhiteName = (a: number | undefined, b: number): boolean => {
  const name = a === undefined ? undefined : whiteKeyNote(a)?.note.letter;
  return name !== undefined && name === whiteKeyNote(b)?.note.letter;
};

/**
 * Monte a sequência no teclado: places with the exact key, and places with the right name in
 * any octave (the exact ones too), counted apart.
 */
export function keySequenceCounts(
  targets: readonly number[],
  keys: readonly number[],
): { exact: number; named: number } {
  return {
    exact: targets.filter((key, i) => keys[i] === key).length,
    named: targets.filter((key, i) => sameWhiteName(keys[i], key)).length,
  };
}

/** The right answer of a question; on a keyboard, every right key, and on the staff the lowest right place. */
export function rightAnswerOf(question: TrailQuestion): TrailAnswer {
  if (question.kind === 'find' && question.prompt.type === 'chord' && question.prompt.anyOctave) {
    return { keys: oneOfEach(question.targets) };
  }
  if (question.kind === 'find' || question.kind === 'keySequence') return { keys: question.targets };
  if (question.kind === 'place' && question.prompt.type === 'chord') return { notes: writtenTargets(question) };
  if (question.kind === 'place' && question.prompt.type === 'row') return { steps: question.targets };
  if (question.kind === 'keySignature') return { keySigns: question.answer.slice(question.given?.length ?? 0) };
  if (question.kind === 'keyPairs') return { pairs: question.matches };
  if (question.kind === 'place') {
    if (question.signs && question.prompt.type === 'spelled')
      return { step: question.targets[0]!, sign: question.prompt.sign };
    if (question.signs && question.targetSign) return { step: question.targets[0]!, sign: question.targetSign };
    return { step: question.targets[0]! };
  }
  if (question.kind === 'pairs' || question.kind === 'rhythmPairs' || question.kind === 'notePairs') {
    return { pairs: question.matches };
  }
  if (question.kind === 'pathSequence' || question.kind === 'scaleSequence') return { order: question.answer };
  if (question.kind === 'sequence') return { names: question.answer };
  if (question.kind === 'fill') return { order: fillExample(question) };
  if (question.kind === 'rhythmSequence') return { order: question.answer };
  if (question.kind === 'soundSequence') return { order: question.answer };
  if ((question.kind === 'listen' || question.kind === 'pitch') && question.correctSet) {
    return { optionIndexes: question.correctSet };
  }
  return { optionIndex: question.correctIndex };
}

/** T1 v2.0 (X2): how many of the options chosen are right. */
export const optionSetRight = (right: readonly number[], chosen: readonly number[]): number =>
  chosen.filter((i) => right.includes(i)).length;

/** The right place is ✓; the right name in another octave is ~. */
function gradePlace({ targets, clefSign = 'treble', exact }: PlaceQuestion, step: number | undefined): TrailGrade {
  const nameAt = (at: number) => noteAtStep(at, clefSign).note.letter;
  const result =
    step === undefined
      ? 'wrong'
      : targets.includes(step)
        ? 'correct'
        : !exact && nameAt(step) === nameAt(targets[0]!)
          ? 'partial'
          : 'wrong';
  return { result, correctSteps: targets };
}

/**
 * T7 (P4): ✓ the place and the sign asked for; ~ the right place with another sign, the right letter
 * and sign in another octave, or another spelling of the same pitch (Sol♯ for Lá♭: it sounds the
 * same, but the name asked for was Lá♭); ✗ the rest. A ~ never passes.
 */
function gradeSpelledPlace(question: PlaceQuestion, answer: TrailAnswer): TrailGrade {
  if (question.key) return gradeUnderKey(question, question.key, answer);
  const { targets, clefSign = 'treble', prompt, context } = question;
  const target = targets[0]!;
  const asked = spelledTarget(question);
  const step = 'step' in answer ? answer.step : undefined;
  const sign = 'sign' in answer ? answer.sign : undefined;
  // T10: isolated notes, the fixed one alters nothing after it
  const inForce = isolatedPlace(prompt) ? undefined : context;
  const pitchAt = (at: number, written: PrintedSign) => {
    // no sign keeps the alteration written before it at the same place in the bar
    const held = inForce && inForce.step === at ? (accidentalOfSign(inForce.sign) ?? 0) : 0;
    return midiOf(noteAtStep(at, clefSign)) + (accidentalOfSign(written) ?? held);
  };
  const letterOf = (at: number) => noteAtStep(at, clefSign).note.letter;
  const result =
    step === undefined || sign === undefined
      ? 'wrong'
      : step === target && sameSign(sign)
        ? 'correct'
        : step === target ||
            (letterOf(step) === asked.letter && sameSign(sign)) ||
            pitchAt(step, sign) === pitchAt(target, asked.sign)
          ? 'partial'
          : 'wrong';
  return { result, correctSteps: targets, correctSign: asked.sign };

  /**
   * The sign asked for. T8: a natural needs no sign, and a ♮ written there is a sign of courtesy
   * (no alteration is in force at that place), never a mistake (sheet: "não inventar penalidade
   * por sinal de precaução"). T7 (P4) asks for the sign it names, exactly.
   */
  function sameSign(written: PrintedSign): boolean {
    if (written === asked.sign) return true;
    const courtesy = prompt.type !== 'spelled' && asked.sign === 'none' && written === 'natural';
    return courtesy && !(inForce && inForce.step === target);
  }
}

/** The notes to write of a chord, from the lowest. */
function writtenTargets({ targets, targetSigns }: PlaceQuestion): PlacedNote[] {
  if (targetSigns?.length !== targets.length) throw new Error('a chord to write has a sign for each note');
  return targets.map((step, i) => ({ step, sign: targetSigns[i]! }));
}

const accidentalWritten = (n: PlacedNote) => accidentalOfSign(n.sign) ?? 0;

/** The notes of a chord written with their exact place and sign, whichever was written first. */
export function writtenNotesRight(question: PlaceQuestion, notes: readonly PlacedNote[]): number {
  return writtenTargets(question).filter((t) =>
    notes.some((n) => n.step === t.step && accidentalWritten(n) === accidentalWritten(t)),
  ).length;
}

/**
 * The notes of a chord written on one column (TR43), whichever was written first: ✓ every place and
 * sign (a ♮ on a natural is a sign of courtesy); ~ one of them exact, or every pitch right with another
 * spelling; ✗ the rest. Isolated notes: the sign of one never alters another.
 */
function gradeWrittenChord(question: PlaceQuestion, notes: readonly PlacedNote[]): TrailGrade {
  const { clefSign = 'treble' } = question;
  const correctNotes = writtenTargets(question);
  const keys = (list: readonly PlacedNote[]) =>
    list
      .map((n) => midiOf(noteAtStep(n.step, clefSign)) + accidentalWritten(n))
      .sort((a, b) => a - b)
      .join();
  const exact = writtenNotesRight(question, notes);
  const result =
    exact === correctNotes.length ? 'correct' : exact > 0 || keys(notes) === keys(correctNotes) ? 'partial' : 'wrong';
  return { result, correctNotes };
}

/**
 * T11 (EMN32): a note written under a key signature. ✓ the place, with a sign that makes it sound
 * the note asked for (the least one, or one of precaution: never a mistake); ~ the right place
 * sounding another note, the right name in another octave, or the same pitch under another name;
 * ✗ the rest.
 */
function gradeUnderKey(question: PlaceQuestion, key: readonly KeySignSymbol[], answer: TrailAnswer): TrailGrade {
  const { targets, clefSign = 'treble', context, targetSign = 'none' } = question;
  const target = targets[0]!;
  const written = (step: number, sign: PrintedSign): WrittenNote => {
    const { note, octave } = noteAtStep(step, clefSign);
    return { letter: note.letter, octave, sign };
  };
  const names = keyOfSymbols(key, clefSign);
  const before = context ? [written(context.step, context.sign)] : [];
  const sounding = (step: number, sign: PrintedSign): PitchedNote => {
    const note = written(step, sign);
    const bars = context?.bar ? [before, [note]] : [[...before, note]];
    return resolveBars(bars, names).at(-1)!;
  };
  const asked = sounding(target, targetSign);
  if (!('step' in answer) || !('sign' in answer)) {
    return { result: 'wrong', correctSteps: targets, correctSign: targetSign };
  }
  const heard = sounding(answer.step, answer.sign);
  const samePitch = midiOf(heard) === midiOf(asked);
  const result =
    answer.step === target
      ? samePitch
        ? 'correct'
        : 'partial'
      : samePitch || sameNote(heard.note, asked.note)
        ? 'partial'
        : 'wrong';
  return { result, correctSteps: targets, correctSign: targetSign };
}

/** T10: the fixed note and the one to write are isolated, never in the same bar: each has its own sign. */
export const isolatedPlace = (prompt: PlacePrompt): boolean =>
  prompt.type === 'interval' || prompt.type === 'number' || prompt.type === 'change' || prompt.type === 'invert';

/** The letter and the sign a place with signs asks for: told by the prompt (T7) or secret (T8). */
function spelledTarget(question: PlaceQuestion): { letter: Letter; sign: PrintedSign } {
  const { prompt, targets, clefSign = 'treble', targetSign } = question;
  if (prompt.type === 'spelled') return { letter: prompt.letter, sign: prompt.sign };
  if (!targetSign) throw new Error('a place with signs has the sign of its answer');
  return { letter: noteAtStep(targets[0]!, clefSign).note.letter, sign: targetSign };
}

/** Steps of a Caminho das notas right, each measured from the key chosen before (the start first). */
export function pathStepsRightOf(question: FindQuestion, keys: readonly number[]): number {
  const path = pathOf(question);
  return path ? pathStepsRight(path.start, path.steps, keys).filter(Boolean).length : 0;
}

/**
 * The start and the steps of a Caminho das notas (`pitch_path`): T7.10 tells the steps; T8 asks
 * for the scale, so the steps are the ones of the secret targets. The start is the last lit key
 * (EM15: the keys given before it are lit too). Undefined for any other question.
 */
export function pathOf(question: FindQuestion): { start: number; steps: readonly number[] } | undefined {
  const start = question.keyboard.lit.at(-1);
  if (start === undefined) return undefined;
  if (question.prompt.type === 'path') return { start, steps: question.prompt.steps };
  if (question.prompt.type !== 'scalePath') return undefined;
  return { start, steps: question.targets.map((key, i) => key - (i === 0 ? start : question.targets[i - 1]!)) };
}

/** The first card of a Pares linked to a wrong name; with none, or no answer, the first card. */
export function missedCard(matches: readonly number[], answer?: TrailAnswer): number {
  if (!answer || !('pairs' in answer)) return 0;
  return Math.max(
    0,
    matches.findIndex((name, card) => answer.pairs[card] !== name),
  );
}

/** The first place of a Monte a sequência with a wrong name; with none, or no answer, the first place. */
export function missedNote(names: readonly Letter[], answer?: TrailAnswer): number {
  if (!answer || !('names' in answer)) return 0;
  return Math.max(
    0,
    names.findIndex((name, i) => answer.names[i] !== name),
  );
}

/** Splits group targets (black keys) into groups: keys at most 2 semitones apart belong together. */
function groupsOf(keys: readonly number[]): number[][] {
  const groups: number[][] = [];
  for (const key of [...keys].sort((a, b) => a - b)) {
    const last = groups.at(-1);
    if (last && key - last.at(-1)! <= 2) last.push(key);
    else groups.push([key]);
  }
  return groups;
}
