/**
 * T7 · Tom e semitom: what its questions show and ask (sheet
 * `docs/trilha/T7-tom-e-semitom/FICHA.md`). The music (distances, signs, enharmonic spellings, the
 * state of a bar) is in `@clube/theory` (`accidentals.ts`); here only the shapes the API draws and
 * the app draws again.
 *
 * - `pitch` (Relâmpago and Ache o erro of T7): keys, names, isolated staff cards, written bars or a
 *   path, and 2 or 4 options; one right answer, nothing partial;
 * - `notePairs` (Pares): three names linked to the three of the same pitch;
 * - `pathSequence` (Monte a sequência): the arrivals of a path put in order from a bank of names;
 * - Ache no instrumento, Caminho das notas (`pitch_path`) and Ponha na pauta with signs are the
 *   `find` and `place` of earlier stages (`keyboard/questions.ts`); Ouça e responda is `listen`.
 */
import {
  type Clef,
  type KeySignSymbol,
  type PitchedNote,
  type PrintedSign,
  type ScaleMode,
  type WrittenNote,
  pathStepsRight,
} from '@clube/theory';
import type { KeyboardView } from '../keyboard/questions';
import type { MeterScore } from '../rhythm/meter-questions';
import type { KeyStaff } from '../keysig/questions';

/**
 * Two notes shown as names, in the order they are read: the second is in the next written octave
 * when its octave is higher (Si–Dó, "o Dó seguinte"). Octaves are never shown as numbers.
 */
export type PitchPair = readonly PitchedNote[];

/**
 * The two notes of a pair. A pair always has two (the drawing makes it so and the stored copy is
 * read with exactly two); it is an array, not a tuple, because the contract goes through Swagger,
 * which has no tuples.
 */
export function pairNotes(pair: PitchPair): readonly [PitchedNote, PitchedNote] {
  const [first, second] = pair;
  if (!first || !second || pair.length !== 2) throw new Error('a pair has two notes');
  return [first, second];
}

/** A name of T7: the letter and the sign shown after it ("Lá♭"; `natural`: "Lá♮", Lá bequadro). */
export interface NoteName {
  readonly letter: PitchedNote['note']['letter'];
  readonly sign: PrintedSign;
}

/** What a `pitch` question shows above the options. */
export type PitchVisual =
  /** A keyboard with keys lit (two for a distance, one for a name); `names` the names of the two, when told. */
  | { readonly type: 'keys'; readonly keyboard: KeyboardView; readonly names?: PitchPair }
  /** Two names only, no keyboard ("De Lá até Si"). */
  | { readonly type: 'names'; readonly pair: PitchPair }
  /** One or two isolated notes, each on its own small staff (no time signature, no bar: not a melody). */
  | { readonly type: 'staff'; readonly clef: 'treble' | 'bass'; readonly notes: readonly WrittenNote[] }
  /** Complete bars (T7.6): the signs as printed, the note asked about outlined (`score.marked`). */
  | { readonly type: 'measure'; readonly score: MeterScore }
  /**
   * A path of T7.10: the start, the steps (semitones, + going up) and the names of the arrivals; a
   * `null` is the name asked for.
   */
  | {
      readonly type: 'path';
      readonly start: PitchedNote;
      readonly steps: readonly number[];
      readonly names: readonly (PitchedNote | null)[];
    }
  /**
   * T8: names in a row, read from left to right (a scale, a segment, a melody); a `null` is an empty
   * place. The octaves are kept for the sound after the answer, never shown as numbers.
   */
  | { readonly type: 'run'; readonly notes: readonly (PitchedNote | null)[] }
  /** T8: the steps of a run, 1 a semitone (ST) and 2 a tone (T); a `null` is an empty place. */
  | { readonly type: 'steps'; readonly steps: readonly (number | null)[] }
  /**
   * T8: notes side by side on one staff, each a whole note with its own sign, no time signature
   * and no bar (isolated cards, not a melody in time); a `null` is an empty place, `marked` the
   * note outlined.
   */
  | {
      readonly type: 'staffRun';
      readonly clef: 'treble' | 'bass';
      readonly notes: readonly (WrittenNote | null)[];
      readonly marked?: number;
    }
  /**
   * T9: a staff with its header (clef, key signature, the time signature when told) and isolated
   * notes (`KeyStaff`): the key signature alone, a note to read under it, numbered notes.
   */
  | ({ readonly type: 'keyStaff' } & KeyStaff)
  /** T9 (AC39): the same written note under two key signatures, side by side. */
  | {
      readonly type: 'keyPair';
      readonly clef: Clef;
      readonly note: WrittenNote;
      readonly keys: readonly (readonly KeySignSymbol[])[];
    }
  /** T11: scales to compare, each by its name and, when told, its notes in a row. */
  | { readonly type: 'scales'; readonly scales: readonly NamedScale[] };
export type PitchVisualType = PitchVisual['type'];

/** A scale named on the screen ("Ré menor natural"), with its notes when they are shown. */
export interface NamedScale {
  readonly tonic: NoteName;
  readonly mode: ScaleMode;
  readonly notes?: readonly PitchedNote[];
}

/** Words that answer a question of T7, each with its own text. */
export const PITCH_WORDS = [
  'semitone',
  'tone',
  'same', // "Mesma altura"
  'more', // "Mais de um tom"
  'sharp',
  'flat',
  'natural',
  'noSign', // "Sem sinal"
  'raises', // "Sobe um semitom"
  'lowers', // "Desce um semitom"
  'lower', // "Mais grave"
  'higher', // "Mais agudo"
  'up', // "Sobe"
  'down', // "Desce"
  'chromatic',
  'diatonic',
  'oneDegree', // T8 (EM23): "Um grau só"
  'twoDegrees', // T8 (EM23): "Dois graus diferentes"
  // T9 (AC02): where the alteration of a note comes from
  'fromKey', // "Da armadura (fixa)"
  'fromLocal', // "De um acidente local"
  'noChange', // "Não está alterada"
  // T9 (AC39): the same written place under two key signatures
  'sameSound', // "Soa igual"
  'differentSound', // "Soa diferente"
  // T9 (AC10, AC17): the place of a sign, counted from the bottom as taught ("5ª linha", "3º espaço")
  'line1',
  'line2',
  'line3',
  'line4',
  'line5',
  'space1',
  'space2',
  'space3',
  'space4',
  'spaceAbove', // "Espaço acima da pauta"
  // T11 (EMN13): how two scales are related
  'relative', // "Relativas"
  'parallel', // "Homônimas"
  'otherRelation', // "Outra relação"
  // T11 (EMN26): the form of a minor scale; going down, natural and classical melodic are one answer
  'formNatural', // "Natural"
  'formHarmonic', // "Harmônica"
  'formMelodic', // "Melódica clássica"
  'formNaturalOrMelodic', // "Natural ou melódica clássica"
  // T11 (EMN45): which of the degrees 6 and 7 come both natural and raised
  'onlySixth', // "Só o grau 6"
  'onlySeventh', // "Só o grau 7"
  'sixthAndSeventh', // "O 6 e o 7"
  'noDegree', // "Nenhum dos dois"
] as const;
export type PitchWord = (typeof PITCH_WORDS)[number];

/** What an Ache o erro card says about what it shows: a name, a word (a size, a kind of semitone), or nothing. */
export type PitchClaim =
  | { readonly type: 'name'; readonly name: NoteName }
  | { readonly type: 'word'; readonly value: PitchWord }
  /** T11: the scale the card says it follows, and the way it goes. */
  | {
      readonly type: 'scale';
      readonly tonic: NoteName;
      readonly mode: ScaleMode;
      readonly direction?: 'up' | 'down';
    }
  /** T11: the degrees the card says it shows, in the order read ("graus 5 a 8"). */
  | { readonly type: 'degrees'; readonly from: number; readonly to: number }
  | { readonly type: 'none' };

/** An option of a `pitch` question. */
export type PitchOption =
  | { readonly kind: 'word'; readonly value: PitchWord }
  /** A name; `register` says "logo acima" or "logo abaixo" (Si♯ is the Dó right above the Si). */
  | { readonly kind: 'name'; readonly name: NoteName; readonly register?: 'above' | 'below' }
  /**
   * A keyboard card with keys lit; `names` the names of the two keys, when told (M3); `from` the
   * lit key a way starts on, drawn as an arrow to the other lit key (T6: "setas de percurso").
   */
  | { readonly kind: 'keys'; readonly keyboard: KeyboardView; readonly names?: PitchPair; readonly from?: number }
  /** A card with two names. */
  | { readonly kind: 'pair'; readonly pair: PitchPair }
  /** An Ache o erro card: what it shows and what it says about it. */
  | { readonly kind: 'card'; readonly visual: PitchVisual; readonly claim: PitchClaim }
  /** T8: names in a row (a scale, a melody), from left to right. */
  | { readonly kind: 'run'; readonly notes: readonly PitchedNote[] }
  /** T8: the steps of a run, 1 a semitone and 2 a tone ("T T ST T T T ST"). */
  | { readonly kind: 'steps'; readonly steps: readonly number[] }
  /** T8: a degree of a scale (1 to 7). */
  | { readonly kind: 'degree'; readonly value: number }
  /** T8 (EM12): where the semitones are, by the degree each starts on: [3, 7] is "3–4 e 7–8". */
  | { readonly kind: 'semitones'; readonly at: readonly number[] }
  /** T8 (EM22): the name of a scale, by its tonic ("Sol maior"); T11: of the mode told ("Lá menor"). */
  | { readonly kind: 'scale'; readonly tonic: NoteName; readonly mode?: ScaleMode }
  /** T11 (EMN04): a degree and how far it moves ("grau 3, 1 semitom abaixo": -1). */
  | { readonly kind: 'degreeChange'; readonly degree: number; readonly semitones: number }
  /** T11 (EMN30): a note and its distance to the note next to it ("Sol, 2 semitons"). */
  | { readonly kind: 'noteStep'; readonly name: NoteName; readonly semitones: number }
  /** T9: a key signature drawn on a small staff of its clef (no signs: an empty one). */
  | { readonly kind: 'key'; readonly clef: Clef; readonly signs: readonly KeySignSymbol[] }
  /** T9: numbers marked on the staff shown ("1 e 3"; one number for one place). */
  | { readonly kind: 'marks'; readonly values: readonly number[] };
export type PitchOptionKind = PitchOption['kind'];

/** What a `pitch` question asks; each has its own text (the families in brackets). */
export const PITCH_ASKS = [
  'largerKeys', // [D3] "Qual par de teclas está mais distante?"
  'smallerKeys', // [D3] "Qual par de teclas está mais perto?"
  'distance', // [T1, T3, T5, M1] "Tom ou semitom?"
  'whichPairTone', // [T2, M3, M6] "Qual par tem um tom?"
  'whichPairSemitone', // [T2, M3, M6] "Qual par tem um semitom?"
  'whichPairSame', // [M6] "Qual par tem a mesma altura?"
  'whichPairMore', // [M6] "Qual par tem mais de um tom?"
  'whichMoveTone', // [T6] "Partindo da tecla acesa, qual caminho tem um tom?"
  'whichMoveSemitone', // [T6] "... um semitom?"
  'signRaises', // [A1] "Qual sinal deixa o Ré um semitom mais agudo?" (`note`)
  'signLowers', // [A1] "... mais grave?"
  'whatSignDoes', // [A1] "O que o sustenido faz com o Ré?" (`note`, `sign`)
  'soundsVsNatural', // [A3] "O Fá♯ soa mais grave ou mais agudo que o Fá natural?" (`note`)
  'cancelSign', // [A4] "No mesmo compasso, depois do Si♭: qual sinal cancela o bemol?" (`note`)
  'cancelMove', // [A6] "De Fá♯ para Fá♮, o som sobe ou desce?" (`note`)
  'nameWithFlat', // [E1] "Qual é o nome desta tecla com bemol?"
  'nameWithSharp', // [E1] "... com sustenido?"
  'sameSoundAs', // [E4] "Qual tem o mesmo som de Mi♯?" (`note`)
  'writtenNote', // [P1] "Que nota está escrita?"
  'soundsHere', // [K1, K4, K7] "Que nota soa aqui?"
  'distanceClass', // [M4] "Qual é a distância entre as alturas?"
  'semitoneKind', // [C1] "Este semitom é cromático ou diatônico?"
  'whichChromatic', // [C2] "Qual destes semitons é cromático?"
  'whichDiatonic', // [C2] "... diatônico?"
  'missingNote', // [Q3] "Qual nota falta no caminho?"
  'wrongName', // [P3] "Qual cartão está com o nome escrito errado?"
  'wrongSounding', // [K2, K5, K8] "Em qual cartão o nome não é a nota que soa?"
  'wrongClass', // [M5, C3] "Qual cartão está classificado errado?"
  'wrongPath', // [Q6] "Qual caminho tem um passo errado?"
  // T8 (sheet v1.1 candidate, families in brackets); `scale` is the tonic of the scale asked about
  'scaleOrder', // [EM01, EM29] "Qual sequência mostra Dó maior subindo?" (`direction`)
  'whichDirection', // [EM02] "Esta escala sobe ou desce?"
  'breaksOrder', // [EM03] "Qual cartão quebra a ordem de Dó maior subindo?" (`direction`)
  'missingInScale', // [EM06] "Qual nota falta?"
  'majorFormula', // [EM10] "Qual padrão forma uma escala maior subindo?"
  'whereSemitones', // [EM12] "Entre quais graus ficam os semitons da escala maior?"
  'wrongStep', // [EM13] "Qual cartão tem o passo errado?"
  'completesPattern', // [EM17] "Qual nota continua o padrão da escala maior?"
  'degreeOfNote', // [EM18, EM32] "Em Dó maior, que grau é o Lá?" (`note`)
  'noteOfDegree', // [EM19] "Em Dó maior, qual nota é o grau 4?" (`degree`)
  'whichTonic', // [EM21] "Qual é a tônica desta escala maior?"
  'whichScaleName', // [EM22] "Como se chama esta escala maior?"
  'tonicDegrees', // [EM23] "O Dó do começo e o do fim são quantos graus diferentes?" (`note`)
  'upperTonicDegree', // [EM23] "Que grau é o Dó do fim da escala?" (`note`)
  'spellDegree', // [EM24] "Em Ré maior, qual nome completa o grau 3?" (`degree`)
  'breaksScale', // [EM28] "Qual trecho tem uma nota que quebra Si♭ maior?"
  'stepsDown', // [EM30] "Qual padrão vai da tônica aguda até a grave?"
  'nextInScale', // [EM36] "Em Ré maior, partindo do Ré, qual é a próxima nota descendo?" (`note`, `direction`)
  'degreeOfWritten', // [EM38] "Em Sol maior, que grau é esta nota?"
  'spellGap', // [EM41] "Em Ré maior, qual nota completa o trecho?"
  'wrongPitchWritten', // [EM43] "Qual trecho tem uma nota errada para Fá maior?"
  'wrongSpelling', // [EM44] "Qual trecho soa certo mas está com um nome errado para Ré maior?"
  'fixMarked', // [EM45] "A nota marcada está errada em Si♭ maior. Qual é a certa?"
  'inScale', // [EM56] "Qual nota é da escala de Sol maior?"
  'outsideScale', // [EM57] "Qual cartão tem uma nota fora de Fá maior?"
  'melodyInScale', // [EM58] "Qual melodia usa só notas de Ré maior?"
  'validNext', // [EM59] "Em Dó maior, depois do Mi, qual nota sobe e é da escala?" (`note`, `direction`)
  // T9 (version 1.1 of the sheet, families in brackets); `soundsHere` and `wrongSounding` also serve T9
  'whereKey', // [AC01] "Qual número mostra a armadura?"
  'whereChange', // [AC02] "De onde vem a alteração da nota marcada?"
  'keyAffects', // [AC04] "Que nota a armadura altera?"
  'affectedNotes', // [AC05] "Quais notas a armadura altera?"
  'whichSharps', // [AC09] "Que sustenidos tem esta armadura?"
  'whichFlats', // [AC16] "Que bemóis tem esta armadura?"
  'signPlace', // [AC10, AC17] "Em que linha ou espaço está o Fá♯ desta armadura?" (`note`)
  'sameKeyOtherClef', // [AC12, AC19] "Qual é esta mesma armadura na outra clave?"
  'orderGap', // [AC14, AC21] "Olhe a ordem dos sustenidos: qual falta?" (`sign`)
  'wrongKey', // [AC15, AC22] "Qual armadura está escrita errado?"
  'scaleAlterations', // [AC23] "Que alterações tem esta escala maior?"
  'keyOfScale', // [AC24] "Qual é a armadura desta escala maior?"
  'scaleOfKey', // [AC26] "Qual é a escala maior correspondente a esta armadura?"
  'stepsOfRun', // [AC29] "Que padrão de tons e semitons tem esta sequência?"
  'breaksMajor', // [AC30] "Qual escala não segue o padrão da escala maior?"
  'sameOrDifferent', // [AC39] "A mesma nota escrita soa igual ou diferente com estas armaduras?"
  'signToWrite', // [AC48] "Que sinal escrever para esta nota soar Fá?" (`note`)
  'wrongContext', // [AC53, AC55] "Qual nome está errado?"
  // T11 (sheet v1.1, families in brackets); `mode` says the form of `scale`
  'degreeChange', // [EMN04] "O que muda de Ré maior para Ré menor natural?"
  'stepBetween', // [EMN05] "Em Lá menor natural, do grau 2 ao 3: tom ou semitom?" (`degree`, `toDegree`)
  'relativeMinor', // [EMN10] "Qual é a relativa menor de Si♭ maior?"
  'relativeMajor', // [EMN11] "Qual é a relativa maior de Si menor?"
  'scaleRelation', // [EMN13] "Qual é a relação entre estas escalas?"
  'wrongKeyOfScale', // [EMN17] "Qual cartão tem a armadura errada?"
  'raisedDegree', // [EMN18] "Qual é o grau 7 elevado?" (`degree`)
  'breaksForm', // [EMN22, EMN28] "Qual trecho não segue a escala do seu cartão?"
  'raisedDegrees', // [EMN24] "Quais são os graus 6 e 7 da melódica clássica subindo?"
  'whichForm', // [EMN26] "Que forma tem estes graus 6 e 7?" (`direction`)
  'melodicNote', // [EMN30] "Grau 7, descendo até o 6: que nota e que distância?" (`degree`, `toDegree`)
  'wrongWriting', // [EMN33] "Qual pauta tem um erro para Ré menor harmônica subindo?"
  'notInScale', // [EMN43] "Qual nota não é de Ré menor natural?"
  'variesInMotif', // [EMN45] "Quais graus aparecem das duas maneiras, natural e elevado?"
  'degreeGroup', // [EMN47] "Qual grupo tem os graus 1, 3 e 5?"
  'segmentDown', // [EMN48] "Qual trecho desce do grau 8 ao 5?" (`degree`, `toDegree`)
] as const;
export type PitchAsk = (typeof PITCH_ASKS)[number];

/**
 * Relâmpago (and Ache o erro) of T7: what is asked, what is shown, the options and the right one.
 * `note` and `sign` fill the text ("O Fá♯ soa...", "O que o sustenido faz com o Ré?").
 */
export interface PitchQuestion {
  readonly kind: 'pitch';
  readonly index: number;
  readonly ask: PitchAsk;
  readonly visual?: PitchVisual;
  readonly options: readonly PitchOption[];
  readonly correctIndex: number;
  readonly note?: PitchedNote;
  readonly sign?: PrintedSign;
  /** Ache o erro: four cards, one wrong; the game shown is Ache o erro. */
  readonly spot?: boolean;
  /** T8: the tonic of the scale the question is about ("Em Sol maior"). */
  readonly scale?: NoteName;
  /** T11: the mode of `scale`; without it, major (every question before T11). */
  readonly mode?: ScaleMode;
  /** T8: the degree the question names ("o grau 4"). */
  readonly degree?: number;
  /** T11: the degree the stretch asked about goes to ("do grau 2 ao 3"). */
  readonly toDegree?: number;
  /** T8: the way the scale or the melody goes ("subindo", "descendo"). */
  readonly direction?: 'up' | 'down';
  /**
   * T9 (AC05): every right option, chosen together (`{ optionIndexes }`, sent with "Pronto"); only
   * the exact set is right. How many are right is never shown; `correctIndex` is the first.
   */
  readonly correctSet?: readonly number[];
}

/**
 * Pares of T7 (E2, E5): three names on the left linked to the three on the right with the same
 * pitch (Dó♯ ↔ Ré♭; Mi♯ ↔ Fá). Names only, no octave on screen: the pitches are kept for the
 * sound after the answer. ✓ 3 links, ~ 1, ✗ 0 (2 cannot be in a bijection of three).
 */
export interface NotePairsQuestion {
  readonly kind: 'notePairs';
  readonly index: number;
  /** The names on the left; empty when the left column has degrees (`degrees`). */
  readonly left: readonly PitchedNote[];
  readonly right: readonly PitchedNote[];
  /**
   * T8 (EM20): degrees of a scale on the left ("grau 2", "grau 4", "grau 6"), each linked to its
   * name on the right; the scale is shown above them, its names without degrees (`run`).
   */
  readonly degrees?: readonly number[];
  /** T8 (EM20): the scale shown, from the tonic to its octave, its names without degrees. */
  readonly run?: readonly PitchedNote[];
  /** For each item on the left, the position of its partner on the right. Secret until the answer. */
  readonly matches: readonly number[];
}

/**
 * Monte a sequência of T7.10 (Q2, Q5): from a fixed start, the arrival of each step (a tone or a
 * semitone, up or down) put in its place from a bank of names, one name per pitch and one more that
 * does not fit; no pitch twice. Each card goes to one place. ✓ every place, ~ at least half of them
 * (rounded up), ✗ the rest.
 */
export interface PathSequenceQuestion {
  readonly kind: 'pathSequence';
  readonly index: number;
  readonly start: PitchedNote;
  /** Semitones of each step, + going up: [2, 1] is "T↑ · ST↑". */
  readonly steps: readonly number[];
  readonly cards: readonly PitchedNote[];
  /** The card of each place, in order. Secret until the answer. */
  readonly answer: readonly number[];
}

/** Places of a Monte a sequência of T7 right in their place. */
export const pathSequenceRight = (question: PathSequenceQuestion, order: readonly number[]): number =>
  question.answer.filter((card, i) => order[i] === card).length;

/** ✓ every place, ~ at least half of them (rounded up), ✗ the rest (T7.10, Q2 and Q5). */
export function gradePathSequence(question: PathSequenceQuestion, order: readonly number[]) {
  const right = pathSequenceRight(question, order);
  const places = question.answer.length;
  return right === places ? 'correct' : right >= Math.ceil(places / 2) ? 'partial' : 'wrong';
}

/**
 * Caminho das notas (`pitch_path`): ✓ the whole path; ~ at least half of the steps right (rounded up),
 * each measured from the key chosen before; ✗ the rest.
 */
export function gradePitchPath(start: number, steps: readonly number[], keys: readonly number[]) {
  const right = pathStepsRight(start, steps, keys).filter(Boolean).length;
  return right === steps.length ? 'correct' : right >= Math.ceil(steps.length / 2) ? 'partial' : 'wrong';
}
