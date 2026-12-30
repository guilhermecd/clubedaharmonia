/**
 * T9 · Armaduras de clave: the words of its questions, drawings and feedback (sheet
 * `docs/trilha/T9-armaduras-de-clave/FICHA.md`). Names are Dó-Ré-Mi with the sign after them; a
 * sign of a key signature is said by its place ("sustenido na 5ª linha"), never by its name, so a
 * screen reader hears what is drawn and not what it means (the meaning is often the question).
 *
 * Imports no text that imports it: `pitch-text`, `scale-text` and `meter-text` use this module for the
 * drawings, options and sequences of T9.
 */
import type {
  FindPrompt,
  KeyCard,
  KeyStaff,
  ListenQuestion,
  NoteName,
  PitchOption,
  PitchVisual,
  PlacePrompt,
  PublicKeyPairsQuestion,
  PublicKeySignatureQuestion,
  PublicPitchQuestion,
  PublicScaleSequenceQuestion,
} from '@clube/games';
import {
  type Clef,
  type KeySign,
  type KeySignSymbol,
  type WrittenNote,
  keyOfSymbols,
  otherClef,
  signOfAccidental,
} from '@clube/theory';
import type { TFunction } from 'i18next';
import { minorKeyLine, relativesLine } from './minor-scale-text';
import { noteName, pitchName, spelledName } from './note-name';
import { scaleName } from './scale-name';
import { chordPairsTitle, isChordPairs, letterText, symbolText } from './chord-text';
import { className, isIntervalPairs, semitonesText } from './interval-text';

type Translate = (key: string, values?: Record<string, unknown>) => string;
const tr = (t: TFunction) => t as unknown as Translate;
type Result = 'correct' | 'partial' | 'wrong';

/** "sol", "fá": the clef in a sentence ("na clave de sol"). */
export const clefWord = (t: TFunction, clef: Clef): string => tr(t)(`keysig.clefs.${clef}`);

/** "5ª linha", "3º espaço": a place counted from the bottom. */
export const placeWord = (t: TFunction, step: number): string => tr(t)(`keysig.places.${step}`);

/** "sustenido na 5ª linha": a sign by its place. */
export const signPlaceWords = (t: TFunction, s: KeySignSymbol): string =>
  tr(t)('keysig.labels.sign', { sign: tr(t)(`keysig.signName.${s.sign}`), place: placeWord(t, s.step) });

/** A key signature said by its places ("armadura com sustenido na 5ª linha e …", or without signs). */
export function keyWords(t: TFunction, signs: readonly KeySignSymbol[]): string {
  const f = tr(t);
  if (signs.length === 0) return f('keysig.labels.emptyKey');
  return f('keysig.labels.key', { signs: signs.map((s) => signPlaceWords(t, s)).join(f('keysig.labels.and')) });
}

/** "Fá♯ e Dó♯": the names a key signature alters, read from its places on a clef. */
export const keyNamesText = (t: TFunction, signs: readonly KeySignSymbol[], clef: Clef): string =>
  keyOfSymbols(signs, clef)
    .map((n) => noteName(n))
    .join(tr(t)('keysig.labels.and'));

const writtenName = (n: WrittenNote): string => spelledName({ letter: n.letter, sign: n.sign });

/** What a staff of T9 shows, for screen readers: the clef, the key signature by places, the notes as written. */
export function keyStaffLabel(t: TFunction, staff: KeyStaff): string {
  const f = tr(t);
  const clef = clefWord(t, staff.clef);
  const key = keyWords(t, staff.signs);
  const time = staff.time ? `, ${f('keysig.labels.time', { beats: staff.time.beats, unit: staff.time.unit })}` : '';
  const regions = staff.regions
    ? `. ${f('keysig.labels.regions', { numbers: Object.values(staff.regions).sort().join(', ') })}`
    : '';
  if (staff.notes.length === 0) return `${f('keysig.labels.staff', { clef, key })}${time}${regions}`;
  const notes = staff.notes
    .map((n, i) => {
      const name = writtenName(n);
      if (staff.numbered) return f('keysig.labels.numbered', { number: i + 1, name });
      return i === staff.marked ? f('keysig.labels.marked', { name }) : name;
    })
    .join(', ');
  return `${f('keysig.labels.staffNotes', { clef, key, notes })}${time}${regions}`;
}

/** What a T9 drawing of a `pitch` question shows. */
export function keysigVisualLabel(t: TFunction, v: Extract<PitchVisual, { type: 'keyStaff' | 'keyPair' }>): string {
  if (v.type === 'keyStaff') return keyStaffLabel(t, v);
  const [first, second] = v.keys.map((signs) => keyStaffLabel(t, { clef: v.clef, signs, notes: [v.note] }));
  return tr(t)('keysig.labels.keyPair', { first, second });
}

// ---- the `pitch` questions of T9

const KEYSIG_ASKS = new Set<PublicPitchQuestion['ask']>([
  'whereKey',
  'whereChange',
  'keyAffects',
  'affectedNotes',
  'whichSharps',
  'whichFlats',
  'signPlace',
  'sameKeyOtherClef',
  'orderGap',
  'wrongKey',
  'scaleAlterations',
  'keyOfScale',
  'scaleOfKey',
  'stepsOfRun',
  'breaksMajor',
  'sameOrDifferent',
  'signToWrite',
  'wrongContext',
]);

/** True for a drawing of T9: a staff with its key signature, or bars written under one. */
const showsKeySignature = (v: PitchVisual | undefined): boolean =>
  v?.type === 'keyStaff' || v?.type === 'keyPair' || (v?.type === 'measure' && v.score.key !== undefined);

/**
 * A `pitch` question of T9: its own asks, and the asks of T7 it shares (`soundsHere`,
 * `wrongSounding`) when what they show has a key signature.
 */
export const isKeysigPitch = (q: Pick<PublicPitchQuestion, 'ask' | 'visual' | 'options'>): boolean =>
  KEYSIG_ASKS.has(q.ask) ||
  showsKeySignature(q.visual) ||
  q.options.some((o) => o.kind === 'card' && showsKeySignature(o.visual));

/** AC05: every option right, chosen together. */
export const choosesMany = (q: Pick<PublicPitchQuestion, 'ask'>): boolean => q.ask === 'affectedNotes';

/** Title and help line of a T9 `pitch` question. */
export function keysigPitchText(t: TFunction, q: PublicPitchQuestion): { title: string; hint?: string } {
  const f = tr(t);
  const v = q.visual;
  const title = f(`keysig.asks.${q.ask}`, {
    note: q.note ? pitchName(q.note) : '',
    clef: v?.type === 'keyStaff' ? clefWord(t, otherClef(v.clef)) : '',
    sign: q.sign === 'sharp' || q.sign === 'flat' ? f(`keysig.signsPlural.${q.sign}`) : '',
  });
  const hint = choosesMany(q)
    ? f('keysig.hints.choose')
    : q.ask === 'orderGap'
      ? f('keysig.hints.order')
      : v?.type === 'measure'
        ? f('keysig.hints.context')
        : v?.type === 'run'
          ? f('keysig.hints.run')
          : v?.type === 'keyStaff' && v.notes.length > 0
            ? f('keysig.hints.key')
            : undefined;
  return hint ? { title, hint } : { title };
}

/** The words of a T9 option: a key signature (by places) or numbers marked on the staff. */
export function keysigOptionText(
  t: TFunction,
  option: Extract<PitchOption, { kind: 'key' | 'marks' }>,
  index: number,
  ask?: PublicPitchQuestion['ask'],
): string {
  const f = tr(t);
  if (option.kind === 'key') return `${f('pitch.labels.card', { number: index + 1 })}: ${keyWords(t, option.signs)}`;
  const values = option.values.join(f('keysig.labels.and'));
  return ask === 'whereKey' ? f('keysig.labels.mark', { value: values }) : f('keysig.labels.marks', { values });
}

/** The line of the feedback of a T9 `pitch` question: what is right, and why. */
export function keysigPitchFeedbackLine(
  t: TFunction,
  q: PublicPitchQuestion,
  answer: string,
  rightIndex: number,
): string {
  const f = tr(t);
  const right = q.options[rightIndex];
  const v = q.visual;
  switch (q.ask) {
    case 'whereChange':
    case 'sameOrDifferent':
      return right?.kind === 'word' ? f(`keysig.feedback.${right.value}`) : f('keysig.feedback.answer', { answer });
    case 'affectedNotes':
      return `${f('keysig.feedback.answer', { answer })} ${f('keysig.feedback.affected')}`;
    case 'signPlace':
      return v?.type === 'keyStaff' && q.note
        ? f('keysig.feedback.place', { clef: clefWord(t, v.clef), note: pitchName(q.note), place: answer })
        : f('keysig.feedback.answer', { answer });
    case 'soundsHere':
      return `${f('keysig.feedback.sounds', { note: answer })} ${f(v?.type === 'measure' ? 'keysig.hints.context' : 'keysig.hints.key')}`;
    case 'wrongKey':
      return f('keysig.feedback.convention', { number: rightIndex + 1 });
    case 'wrongSounding':
    case 'breaksMajor':
    case 'wrongContext':
      return f('keysig.feedback.card', { number: rightIndex + 1 });
    case 'orderGap':
      return q.sign === 'sharp' || q.sign === 'flat'
        ? `${f('keysig.feedback.answer', { answer })} ${f('keysig.feedback.order', {
            sign: f(`keysig.signsPlural.${q.sign}`),
            names: orderStart(q.sign),
          })}`
        : f('keysig.feedback.answer', { answer });
    default:
      return f('keysig.feedback.answer', { answer });
  }
}

/** "Fá, Dó, Sol…": the order of the signs, as a reference (only the first two are assessed). */
function orderStart(sign: KeySign): string {
  const letters = sign === 'sharp' ? (['F', 'C', 'G'] as const) : (['B', 'E', 'A'] as const);
  return `${letters.map((letter) => noteName({ letter, accidental: sign === 'sharp' ? 1 : -1 })).join(', ')}…`;
}

// ---- Ponha na pauta of T9: a key signature written (`keySignature`)

/** Title and help line of a key signature to write. */
export function keySignatureText(t: TFunction, q: PublicKeySignatureQuestion): { title: string; hint: string } {
  const f = tr(t);
  const title = f(`keysig.write.${q.ask}`, {
    scale: q.scale ? scaleName(t, q.scale, q.mode) : '',
    clef: clefWord(t, q.clef),
  });
  return { title, hint: f(q.ask === 'complete' ? 'keysig.write.hintComplete' : 'keysig.write.hint') };
}

/** The feedback of a key signature written: what was wrong, and the right one by its names. */
export function keySignatureFeedback(
  t: TFunction,
  q: PublicKeySignatureQuestion,
  result: Result,
  written: readonly KeySignSymbol[],
  right: readonly KeySignSymbol[],
): { title: string; line: string } {
  const f = tr(t);
  const title = f(`keysig.feedback.${result}`);
  const names = keyNamesText(t, right, q.clef);
  const rightLine =
    q.scale && q.mode && q.mode !== 'major'
      ? minorKeyLine(t, q.scale)
      : q.scale
        ? right.length === 0
          ? f('keysig.feedback.emptyKey', { scale: scaleName(t, q.scale) })
          : f('keysig.feedback.key', { scale: scaleName(t, q.scale), names })
        : right.length === 0
          ? f('keysig.write.rightEmpty')
          : f('keysig.write.rightKey', { signs: right.map((s) => signPlaceWords(t, s)).join(f('keysig.labels.and')) });
  if (result === 'correct') return { title, line: rightLine };
  if (right.length === 0) return { title, line: rightLine };
  if (written.length === 0) return { title, line: `${f('keysig.write.wrongEmpty')} ${rightLine}` };
  if (result === 'partial') {
    const reason = written.length + (q.given?.length ?? 0) < right.length ? 'partialOne' : 'partialOrder';
    return { title, line: `${f(`keysig.write.${reason}`)} ${rightLine}` };
  }
  return { title, line: rightLine };
}

// ---- Pares of T9 (`keyPairs`)

/** The words of a card of Pares (a key signature by its places, for screen readers). */
export function keyCardWords(t: TFunction, card: KeyCard): string {
  const f = tr(t);
  switch (card.kind) {
    case 'key':
      return keyWords(t, card.signs);
    case 'count':
      return f('keysig.pairs.count', { count: card.value });
    case 'scale':
      return scaleName(t, card.tonic, card.mode);
    case 'mark':
      return f('keysig.labels.mark', { value: card.value });
    case 'function':
      return f(`keysig.pairs.functions.${card.value}`);
    // T10: a class or a distance
    case 'interval':
      return className(t, card.interval);
    case 'semitones':
      return semitonesText(t, card.value);
    // a note, a letter or a symbol
    case 'name':
      return spelledName(card.name);
    case 'letter':
      return letterText(card.name);
    case 'symbol':
      return symbolText(card.symbol);
  }
}

export const keyPairsTitle = (t: TFunction, q: Pick<PublicKeyPairsQuestion, 'ask'>): string =>
  isChordPairs(q)
    ? chordPairsTitle(t, q)
    : tr(t)(isIntervalPairs(q) ? `interval.pairs.${q.ask}` : `keysig.pairs.${q.ask}`);

export function keyPairsFeedback(
  t: TFunction,
  q: Pick<PublicKeyPairsQuestion, 'ask' | 'left'>,
  result: Result,
): { title: string; line: string } {
  const f = tr(t);
  if (q.ask === 'relatives') return { title: f(`keysig.feedback.${result}`), line: relativesLine(t, q.left) };
  return {
    title: f(`keysig.feedback.${result}`),
    line: f(result === 'correct' ? 'keysig.pairs.right' : 'keysig.pairs.some'),
  };
}

// ---- Ache no instrumento of T9 (prompt `keyStaff`)

export type KeysigFindPrompt = Extract<FindPrompt, { type: 'keyStaff' }>;
export const isKeysigFind = (p: FindPrompt): p is KeysigFindPrompt => p.type === 'keyStaff';

/** Title and help line; one note is always tapped where it is written (its octave shown by the staff). */
export function keysigFindText(t: TFunction, p: KeysigFindPrompt): { title: string; hint: string } {
  const f = tr(t);
  const many = p.staff.notes.length > 1;
  return {
    title: f(many ? 'keysig.find.row' : 'keysig.find.oneRegister'),
    hint: f('keysig.hints.key'),
  };
}

export function keysigFindFeedback(
  t: TFunction,
  p: KeysigFindPrompt,
  result: Result,
  tapped: readonly number[],
  correctKeys: readonly number[],
): { title: string; line: string } {
  const f = tr(t);
  const title = f(`keysig.feedback.${result}`);
  if (p.staff.notes.length > 1) {
    const right = correctKeys.filter((k, i) => tapped[i] === k).length;
    return { title, line: f('keysig.find.rowSome', { right, total: correctKeys.length }) };
  }
  return {
    title,
    line: f(
      result === 'correct' ? 'keysig.find.right' : result === 'partial' ? 'keysig.find.octave' : 'keysig.hints.key',
    ),
  };
}

// ---- Ponha na pauta of T9 (a note under a key signature; a row of notes)

/** The title of a note to write under a key signature (AC43, AC44, AC45). */
export function keysigPlaceTitle(t: TFunction, p: PlacePrompt): string | undefined {
  const f = tr(t);
  if (p.type === 'spelled') return f('keysig.place.spelled', { note: spelledName({ letter: p.letter, sign: p.sign }) });
  if (p.type === 'key') return f('keysig.place.key');
  if (p.type === 'row') return f('keysig.place.row', { names: p.names.map(spelledName).join(', ') });
  return undefined;
}

/** "Ré, Mi, Fá♯": the names of a row to write. */
export const rowNames = (names: readonly NoteName[]): string[] => names.map(spelledName);

export function rowFeedback(t: TFunction, result: Result, right: number, total: number) {
  const f = tr(t);
  return {
    title: f(`keysig.feedback.${result}`),
    line: f(result === 'correct' ? 'keysig.place.rowRight' : 'keysig.place.rowSome', { right, total }),
  };
}

// ---- Monte a sequência of T9

const KEYSIG_SEQUENCES = new Set<PublicScaleSequenceQuestion['ask']>([
  'signOrder',
  'scaleFromKey',
  'readKeyStaff',
  'readContext',
]);
export const isKeysigSequence = (q: Pick<PublicScaleSequenceQuestion, 'ask'>): boolean => KEYSIG_SEQUENCES.has(q.ask);

/** The sign of an order to build: the one most cards of the bank have (three of the four). */
function bankSign(q: PublicScaleSequenceQuestion): KeySign {
  const sharps = q.bank.filter((item) => item.kind === 'name' && item.note.note.accidental > 0).length;
  return sharps * 2 > q.bank.length ? 'sharp' : 'flat';
}

export function keysigSequenceText(t: TFunction, q: PublicScaleSequenceQuestion): { title: string; hint: string } {
  const f = tr(t);
  const title =
    q.ask === 'signOrder'
      ? q.scale
        ? f('scale.sequence.signOrderScale_up', { scale: scaleName(t, q.scale) })
        : f('scale.sequence.signOrder_up', { sign: f(`keysig.signsPlural.${bankSign(q)}`) })
      : f(`scale.sequence.${q.ask}_up`);
  const help = f(q.reusable ? 'scale.sequence.hintBank' : 'scale.sequence.hint');
  const extra =
    q.ask === 'readContext'
      ? f('scale.sequence.hintContext')
      : q.ask === 'readKeyStaff' || q.ask === 'scaleFromKey'
        ? f(q.spelling ? 'scale.sequence.hintSpelling' : 'scale.sequence.hintKey')
        : '';
  return { title, hint: extra ? `${help} ${extra}` : help };
}

// ---- Ouça e responda of T9 (`t9…` prompts)

export function keysigListenText(t: TFunction, q: Pick<ListenQuestion, 'prompt'>): { title: string; hint: string } {
  const f = tr(t);
  const same = q.prompt === 't9SameOrDifferent' || q.prompt === 't9MatchReference';
  return { title: f(`listen.questions.${q.prompt}`), hint: f(same ? 'keysig.listen.sameHint' : 'keysig.listen.hint') };
}

/** The name of a sign said in an answer of AC61 ("Sustenido ♯"). */
export const signAnswer = (t: TFunction, accidental: number): string =>
  tr(t)(`pitch.words.${signOfAccidental(accidental) ?? 'noSign'}`);
