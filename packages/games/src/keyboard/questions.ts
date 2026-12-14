import type { ListenQuestion } from '../listen/questions';
/**
 * Questions of the trail games played on a keyboard or with note names (stage T2), and the
 * shared shapes every trail question has. The API draws them from a seed, sends them without
 * the right answer, and grades each answer here.
 */

import type { Letter, PitchedNote } from '@clube/theory';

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
  /** "Toque o Mi". */
  | { readonly type: 'note'; readonly letter: Letter }
  /** "Toque todos os Dós": every key with that name on the keyboard. */
  | { readonly type: 'allNotes'; readonly letter: Letter }
  /** A key is lit: "Toque outro Sol, mais agudo" (or "mais grave"). */
  | { readonly type: 'octave'; readonly letter: Letter; readonly direction: 'up' | 'down' }
  /** A note on the treble staff: "Toque esta nota no teclado". The octave counts. */
  | { readonly type: 'staff'; readonly note: PitchedNote };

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

/** Relâmpago on the treble staff (stage T3). */
export interface StaffQuestion {
  readonly kind: 'staff';
  readonly index: number;
  readonly note: PitchedNote;
  readonly options: readonly Letter[];
  readonly correctIndex: number;
}

/** What a question with words as answers asks about the staff (T3.1, T3.2 and T3.3 level 1). */
export type StaffTextAsk =
  | 'lineOrSpace' // "A nota está numa linha ou num espaço?"
  | 'whichLine' // "Em que linha está a nota?"
  | 'whichPlace' // "Onde está a nota?"
  | 'higher' // two notes: "Qual nota é mais aguda?"
  | 'lower' // two notes: "Qual nota é mais grave?"
  | 'isG'; // "Esta nota é o Sol?"

/** Words that answer a staff question; lines and spaces are counted from the bottom. */
export type StaffAnswer =
  'line' | 'space' | `line${1 | 2 | 3 | 4 | 5}` | `space${1 | 2 | 3 | 4}` | 'note1' | 'note2' | 'yes' | 'no';

/** Relâmpago on the staff with words as answers. */
export interface StaffTextQuestion {
  readonly kind: 'staffText';
  readonly index: number;
  readonly ask: StaffTextAsk;
  /** False before the clef is taught (T3.1). */
  readonly clef: boolean;
  /** One note, or two side by side ("1" and "2"). */
  readonly notes: readonly PitchedNote[];
  readonly options: readonly StaffAnswer[];
  readonly correctIndex: number;
}

/** Any question of a trail round. */
export type TrailQuestion = FindQuestion | NameQuestion | StaffQuestion | StaffTextQuestion | ListenQuestion;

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
  | Omit<NameQuestion, 'correctIndex'>
  | Omit<StaffQuestion, 'correctIndex'>
  | Omit<StaffTextQuestion, 'correctIndex'>
  | Omit<ListenQuestion, 'correctIndex'>;

/** Removes the right answer from a question. */
export function publicQuestion(question: TrailQuestion): PublicQuestion {
  if (question.kind === 'find') {
    const { targets: _targets, ...rest } = question;
    return rest;
  }
  const { correctIndex: _correct, ...rest } = question;
  return rest;
}
