/**
 * Questions of the trail games played on a keyboard or with note names (stage T2), and the
 * shared shapes every trail question has. The API draws them from a seed, sends them without
 * the right answer, and grades each answer here.
 */

import type { Clef, Letter, PitchedNote } from '@clube/theory';
import type { ListenQuestion } from '../listen/questions';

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
}

/** What a "find" question asks; the screen turns it into words. */
export type FindPrompt =
  /** "Toque num grupo de 2 teclas pretas": any key of a group of that size. */
  | { readonly type: 'group'; readonly size: 2 | 3 }
  /** "Toque a branca logo à esquerda do grupo de 2". */
  | { readonly type: 'neighbor'; readonly side: 'left' | 'right'; readonly size: 2 | 3 }
  /** "Toque a branca entre as 2 pretas". */
  | { readonly type: 'inside'; readonly size: 2 }
  /** "Toque a branca logo depois do Dó" (up) or "logo antes" (down). */
  | { readonly type: 'step'; readonly letter: Letter; readonly direction: 'up' | 'down' }
  /** "Toque a nota que mora entre o Ré e o Fá". */
  | { readonly type: 'between'; readonly low: Letter; readonly high: Letter }
  /** "Toque o Mi". */
  | { readonly type: 'note'; readonly letter: Letter }
  /** "Toque todos os Dós": every key with that name on the keyboard. */
  | { readonly type: 'allNotes'; readonly letter: Letter }
  /** A key is lit: "Toque outro Sol, mais agudo" (or "mais grave"). */
  | { readonly type: 'octave'; readonly letter: Letter; readonly direction: 'up' | 'down' }
  /** A note on the treble staff: "Toque esta nota no teclado". The octave counts. */
  | { readonly type: 'staff'; readonly note: PitchedNote }
  /** Two notes on the staff: "Toque a mais grave" (down) or "a mais aguda" (up). */
  | { readonly type: 'staffPair'; readonly notes: readonly PitchedNote[]; readonly direction: 'up' | 'down' };

/** Ache no instrumento: tap a key, a group, or every key with a name. */
export interface FindQuestion {
  readonly kind: 'find';
  readonly index: number;
  readonly keyboard: KeyboardView;
  readonly prompt: FindPrompt;
  /** Taps that answer the question: 1, or the number of keys asked for ("todos os Dós"). */
  readonly taps: number;
  /** Right keys (MIDI numbers). Secret until the answer. On a group question, any one is right. */
  readonly targets: readonly number[];
}

/** What a name question shows. */
export type NameStimulus =
  /** A key lights up and sounds: "Que nota é esta?" */
  | { readonly type: 'key'; readonly keyboard: KeyboardView }
  /** Only text: "Que nota vem depois do Mi?" */
  | { readonly type: 'after' | 'before'; readonly letter: Letter }
  /** "Que nota mora entre o Ré e o Fá?" */
  | { readonly type: 'between'; readonly low: Letter; readonly high: Letter }
  /** A run of names with a gap, going up or down: "Dó, Ré, __, Fá". `null` is the gap. */
  | { readonly type: 'gap'; readonly sequence: readonly (Letter | null)[] };

/** Relâmpago without a staff: 4 names, always neighbours of the right one. */
export interface NameQuestion {
  readonly kind: 'name';
  readonly index: number;
  readonly stimulus: NameStimulus;
  readonly options: readonly Letter[];
  readonly correctIndex: number;
}

/** What a question about lit keys asks, answered with buttons. */
export type KeyAsk =
  | 'countBlacks' // a group lights up: "Quantas pretas tem este grupo?"
  | 'countNotes' // "Quantos Dós tem este teclado?"
  | 'whichKey' // two keys light up: "Qual delas é o Mi?"
  | 'isKey'; // one key lights up: "Esta tecla é o Dó?"

/** Words that answer it. "Tecla 1" is always the one on the left. */
export type KeyAnswer = '2' | '3' | 'key1' | 'key2' | 'yes' | 'no';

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
  readonly options: readonly Letter[];
  readonly correctIndex: number;
}

/** What a question with words as answers asks about the staff (T3.1 to T3.5, T4.1 to T4.4). */
export type StaffTextAsk =
  | 'lineOrSpace' // "A nota está numa linha ou num espaço?"
  | 'whichLine' // "Em que linha está a nota?"
  | 'whichSpace' // "Em que espaço está a nota?"
  | 'whichPlace' // "Onde está a nota?"
  | 'noteAt' // two notes: "Qual está na 2ª linha?" (`place`)
  | 'higher' // two notes: "Qual nota é mais aguda?"
  | 'lower' // two notes: "Qual nota é mais grave?"
  | 'compare' // two notes: "A Nota 2 é mais grave ou mais aguda que a Nota 1?"
  | 'whichNote' // two notes: "Qual delas é o Ré?" (`letter`)
  | 'whichClef' // a staff without its clef, with the name under the note: "Qual é a clave?"
  | 'whichLedger' // "Em que linha suplementar está a nota?"
  | 'isNote' // "Esta nota é o Mi?" (`letter`)
  | 'isG'; // `isNote` of the Sol, as rounds before 2026-12-14 stored it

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
  | Clef
  | 'note1'
  | 'note2'
  | 'lower'
  | 'higher'
  | 'yes'
  | 'no';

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

/** Any question of a trail round. */
export type TrailQuestion =
  FindQuestion | KeyChoiceQuestion | NameQuestion | StaffQuestion | StaffTextQuestion | ListenQuestion | SpotQuestion;

/** An answer: the option chosen, or the keys tapped in order. */
export type TrailAnswer = { readonly optionIndex: number } | { readonly keys: readonly number[] };

/** ✓ right, ~ part of it (some of the keys asked for), ✗ wrong. */
export type GradeResult = 'correct' | 'partial' | 'wrong';

/** The grade of one answer and what the screen needs to explain it. */
export interface TrailGrade {
  readonly result: GradeResult;
  /** Option questions: the right option. */
  readonly correctIndex?: number;
  /** Key questions: the right keys (a group question: the group the student should have found). */
  readonly correctKeys?: readonly number[];
}

/** True when the answer has the shape the question expects. */
export function answerFits(question: TrailQuestion, answer: TrailAnswer): boolean {
  if (question.kind === 'find') return 'keys' in answer && answer.keys.length === question.taps;
  return 'optionIndex' in answer && answer.optionIndex >= 0 && answer.optionIndex < question.options.length;
}

/** Grades one answer. The answer must fit the question (see `answerFits`). */
export function gradeAnswer(question: TrailQuestion, answer: TrailAnswer): TrailGrade {
  if (question.kind !== 'find') {
    const chosen = 'optionIndex' in answer ? answer.optionIndex : -1;
    return { result: chosen === question.correctIndex ? 'correct' : 'wrong', correctIndex: question.correctIndex };
  }
  const keys = 'keys' in answer ? answer.keys : [];
  const targets = new Set(question.targets);
  if (question.prompt.type === 'group') {
    // any key of a group of the right size; the whole group is the answer to show
    const tapped = keys[0];
    const hit = tapped !== undefined && targets.has(tapped);
    const groups = groupsOf(question.targets);
    const group = hit ? groups.find((g) => g.includes(tapped)) : groups[0];
    return { result: hit ? 'correct' : 'wrong', correctKeys: group ?? [] };
  }
  const right = new Set(keys.filter((k) => targets.has(k)));
  const result = right.size === targets.size ? 'correct' : right.size > 0 ? 'partial' : 'wrong';
  return { result, correctKeys: question.targets };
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

/** A question as the device gets it: everything but the right answer. */
export type PublicQuestion =
  | Omit<FindQuestion, 'targets'>
  | Omit<KeyChoiceQuestion, 'correctIndex'>
  | Omit<NameQuestion, 'correctIndex'>
  | Omit<StaffQuestion, 'correctIndex'>
  | Omit<StaffTextQuestion, 'correctIndex'>
  | Omit<ListenQuestion, 'correctIndex'>
  | Omit<SpotQuestion, 'correctIndex'>;

/** Removes the right answer from a question. */
export function publicQuestion(question: TrailQuestion): PublicQuestion {
  if (question.kind === 'find') {
    const { targets: _targets, ...rest } = question;
    return rest;
  }
  const { correctIndex: _correct, ...rest } = question;
  return rest;
}
