/**
 * What makes two questions the same for the student (Fase 11.1, from the repetition audit:
 * `docs/auditorias/repetitividade/`). Two levels:
 *
 * - `arranged`: the same question, maybe arranged in another way. The cards, the bank, the
 *   options or the pairs in another order are not a new question (pedagogical contract v1.3,
 *   item 3: "não considerar nova questão só por decoração/embaralhamento"). Indices are read as
 *   the values they point to; what the student never sees (index, flags of sound) is left out.
 * - `musical`: the same stimulus, the same operation and the same right answer, whatever the
 *   wrong options. Similar, not the same: a round avoids it when it can, never forbids it.
 *
 * What stays a difference at both levels, by the audit's review: the region of the keyboard shown
 * (T2: finding Dó in another stretch is the objective), the sounds or notes compared by label
 * ("Som 1", "nota 1": the other one is half of the comparison), and the wrong options of a choice
 * between two (a binary comparison is its two sides) or of a choice whose options are the
 * stimulus (Ache o erro, three scales to pick the ordered one).
 */
import { hasOptions, type TrailQuestion } from '../keyboard/questions';
import { hasManyAnswers } from '../scale/questions';

/** The two signatures of a question. */
export interface QuestionSignatures {
  readonly arranged: string;
  readonly musical: string;
}

type Plain = Record<string, unknown>;

/** Fields the student never sees or that only say how the round is played. */
const HIDDEN = new Set(['index', 'soundRequired', 'mustHear', 'confirm', 'evenTiming', 'reviewOf']);

/** Fields that are the question's own stimulus, besides its options. */
const STIMULUS = [
  'visual',
  'notes',
  'note',
  'stimulus',
  'keyboard',
  'staff',
  'keyStaff',
  'score',
  'written',
  'prompt',
  'gapNames',
  'heard',
  'triad',
  'chord',
];

const SOUND_LABEL = /^sound(\d)$/;
const NOTE_LABEL = /^note(\d)$/;

/** An object with its fields in key order; arrays (sequences, sounds, cards) keep their order. */
const sortedFields = (_key: string, value: unknown): unknown => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const sorted: Plain = {};
  for (const key of Object.keys(value).sort()) sorted[key] = (value as Plain)[key];
  return sorted;
};

/**
 * The text of a value, with the fields of every object, at any depth, in key order. A question
 * read back from `game_sessions.questions` does not keep the order the generator wrote: Postgres
 * `jsonb` reorders the fields and the stored reader (zod) writes them in its schema's order, and
 * the memory of the last rounds (Fase 11.2) compares those with questions just drawn
 * (`signature-stability.e2e.test.ts`). The order of the items of an array is kept: in a sequence,
 * a rhythm or the sounds of a question it is part of the music.
 */
export const stableText = (value: unknown): string => JSON.stringify(value, sortedFields) ?? 'undefined';

/** A collection in which the order is only the arrangement: compared as a set (with repeats). */
const unordered = (values: readonly unknown[]): string[] => values.map(stableText).sort();

const labelOf = (option: unknown): string | undefined =>
  typeof option === 'string'
    ? option
    : option && typeof option === 'object' && (option as Plain).kind === 'text'
      ? String((option as Plain).value)
      : undefined;

/** The values the indices of a question point to, kind by kind. */
function arrangedOf(question: TrailQuestion): Plain {
  const o: Plain = {};
  for (const [key, value] of Object.entries(question)) if (!HIDDEN.has(key)) o[key] = value;
  // options that only name a place ("Som 1", "nota 1"): the sound or note they name
  if (Array.isArray(o.options)) {
    const labels = (o.options as unknown[]).map(labelOf);
    const sounds = Array.isArray(o.sounds) ? (o.sounds as unknown[]) : undefined;
    const notes = Array.isArray(o.notes) ? (o.notes as unknown[]) : undefined;
    if (question.kind === 'listen' && sounds && labels.every((l) => l !== undefined && SOUND_LABEL.test(l))) {
      // one sound more than the options: the first is the reference
      const offset = sounds.length === labels.length + 1 ? 1 : 0;
      o.options = labels.map((l) => ({ sound: sounds[offset + Number(SOUND_LABEL.exec(l!)![1]) - 1] }));
      o.sounds = offset ? [sounds[0]] : [];
      o.compared = true;
    } else if (notes && labels.every((l) => l !== undefined && NOTE_LABEL.test(l))) {
      o.options = labels.map((l) => ({ note: notes[Number(NOTE_LABEL.exec(l!)![1]) - 1] }));
      o.notes = unordered(notes);
      o.compared = true;
    }
  }
  if (hasOptions(question) && Array.isArray(o.options) && typeof o.correctIndex === 'number') {
    const options = o.options as unknown[];
    o.right = Array.isArray(o.correctSet)
      ? unordered((o.correctSet as number[]).map((i) => options[i]))
      : options[o.correctIndex];
    o.options = unordered(options);
    delete o.correctIndex;
    delete o.correctSet;
  }
  const answer = answerValues(question);
  switch (question.kind) {
    case 'soundSequence':
      o.answer = answer;
      if (question.ask === 'path') o.arrows = unordered(question.arrows ?? []);
      else o.sounds = unordered(question.sounds);
      break;
    case 'sequence':
      o.cards = unordered(question.cards);
      break;
    case 'pathSequence':
    case 'rhythmSequence':
      o.answer = answer;
      o.cards = unordered(question.cards);
      break;
    case 'scaleSequence':
      o.answer = answer;
      o.bank = unordered(question.bank);
      break;
    case 'fill':
      o.bank = unordered(question.bank);
      break;
    case 'pairs':
    case 'rhythmPairs':
    case 'notePairs':
    case 'keyPairs':
      for (const key of ['cards', 'names', 'partners', 'left', 'right', 'degrees', 'matches', 'run']) delete o[key];
      o.pairs = answer;
      if (question.kind === 'notePairs' && question.run) o.run = question.run;
      break;
    case 'find':
      if (question.multiSelect) o.targets = [...question.targets].sort((a, b) => a - b);
      break;
  }
  return o;
}

/**
 * The right answer of a question built from cards or pairs, as values: the names, sounds, steps
 * or pairs themselves, never their places among the cards (two rounds of the same scale with the
 * bank shuffled have the same answer). Pairs come as a set. Undefined for the other kinds, and
 * for a melody, which has many right answers.
 */
export function answerValues(question: TrailQuestion): readonly unknown[] | undefined {
  switch (question.kind) {
    case 'soundSequence': {
      const from: readonly unknown[] = question.ask === 'path' ? (question.arrows ?? []) : question.sounds;
      return question.answer.map((i) => from[i]);
    }
    case 'pathSequence':
    case 'rhythmSequence':
      return question.answer.map((i) => question.cards[i]);
    case 'scaleSequence':
      return hasManyAnswers(question) ? undefined : question.answer.map((i) => question.bank[i]);
    case 'pairs': {
      const right: readonly unknown[] = question.names.length ? question.names : (question.partners ?? []);
      return unordered(question.cards.map((card, i) => [card, right[question.matches[i]!]]));
    }
    case 'rhythmPairs':
      return unordered(question.cards.map((card, i) => [card, question.partners[question.matches[i]!]]));
    case 'notePairs':
      return unordered(
        question.left.map((note, i) => [note, question.degrees?.[i], question.right[question.matches[i]!]]),
      );
    case 'keyPairs':
      return unordered(question.left.map((card, i) => [card, question.right[question.matches[i]!]]));
    default:
      return undefined;
  }
}

/** Two shapes of octave: of a pitched note and of a written one. */
const withoutOctaves = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(withoutOctaves);
  if (value && typeof value === 'object') {
    const out: Plain = {};
    for (const [key, inner] of Object.entries(value)) if (key !== 'octave') out[key] = withoutOctaves(inner);
    return out;
  }
  return value;
};

/** The question without what does not change what is asked nor its answer. */
function musicalOf(question: TrailQuestion, arranged: Plain): Plain {
  const o: Plain = { ...arranged };
  const ownStimulus = STIMULUS.some((key) => o[key] !== undefined) || (Array.isArray(o.sounds) && o.sounds.length > 0);
  const options = Array.isArray(o.options) ? o.options.length : 0;
  // the wrong options go, except in a comparison, a choice between two or a choice of stimuli
  if ('right' in o && ownStimulus && !o.compared && options > 2) delete o.options;
  if (question.kind === 'place') {
    // where the movable note starts is how it is shown, not what is asked
    delete o.start;
    delete o.minStep;
    delete o.maxStep;
  }
  if (question.kind === 'find' && question.prompt.type === 'chord') {
    // "Monte Dm" is the same chord to build in any stretch of the keyboard
    delete o.keyboard;
    delete o.targets;
    o.prompt = withoutOctaves(question.prompt);
  }
  if (question.kind === 'scaleSequence') {
    if (hasManyAnswers(question)) delete o.answer;
    else delete o.bank;
    // name cards without a staff never show an octave
    if (!question.staff && !question.keyStaff && !question.score) {
      o.slots = withoutOctaves(o.slots);
      if (o.answer) o.answer = withoutOctaves(o.answer);
    }
  }
  if (question.kind === 'sequence' || question.kind === 'pathSequence' || question.kind === 'rhythmSequence') {
    delete o.cards;
  }
  if (question.kind === 'soundSequence') {
    if (question.ask === 'path') delete o.arrows;
    else delete o.sounds;
  }
  return o;
}

/**
 * The text of an object, field by field in key order; a field equal (the same value) to one
 * already written in `known` is not written again (the musical signature shares most fields).
 */
function recordText(o: Plain, known?: { readonly source: Plain; readonly parts: Map<string, string> }) {
  const parts = new Map<string, string>();
  const keys = Object.keys(o)
    .filter((key) => o[key] !== undefined)
    .sort();
  for (const key of keys) {
    const same = known && known.source[key] === o[key] ? known.parts.get(key) : undefined;
    parts.set(key, same ?? stableText(o[key]));
  }
  return { text: `{${keys.map((key) => `${JSON.stringify(key)}:${parts.get(key)!}`).join(',')}}`, parts };
}

/** Both signatures of a question (see the top of this file). */
export function questionSignatures(question: TrailQuestion): QuestionSignatures {
  const arranged = arrangedOf(question);
  const written = recordText(arranged);
  return {
    arranged: written.text,
    musical: recordText(musicalOf(question, arranged), { source: arranged, parts: written.parts }).text,
  };
}
