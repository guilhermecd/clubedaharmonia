/**
 * What the device gets of a question: everything the student needs to answer, nothing that
 * tells the answer. The one place where a question loses its secrets (`publicQuestion`), and the
 * contract the API documents in Swagger and the app receives (CLAUDE.md, "Contratos das perguntas").
 *
 * The sound of a listening question and the notes of a reading question go as they are: they are
 * the stimulus (the student hears or reads them to answer), so they are not secrets.
 */
import type { Clef, Letter, PitchedNote } from '@clube/theory';
import type {
  FindQuestion,
  KeyChoiceQuestion,
  KeySequenceQuestion,
  NameQuestion,
  PairsQuestion,
  PlaceQuestion,
  SameNoteQuestion,
  SequenceQuestion,
  SoundSequenceQuestion,
  SpotQuestion,
  StaffQuestion,
  StaffTextQuestion,
  StatementQuestion,
  TrailQuestion,
} from '../keyboard/questions';
import type { ListenQuestion, Sound } from '../listen/questions';
import type { MeterQuestion } from '../rhythm/meter-questions';
import type { NotePairsQuestion, PathSequenceQuestion, PitchQuestion } from '../pitch/questions';
import type { ScaleSequenceQuestion } from '../scale/questions';
import type { KeyPairsQuestion, KeySignatureQuestion } from '../keysig/questions';
import type { IntervalQuestion } from '../interval/questions';
import type { ChordQuestion } from '../chord/questions';
import type {
  FillQuestion,
  RhythmPairsQuestion,
  RhythmQuestion,
  RhythmSequenceQuestion,
  RhythmSpotQuestion,
} from '../rhythm/questions';

/** Ache no instrumento. `octaveIsPartial` is how the API grades, not something to show. */
export type PublicFindQuestion = Omit<FindQuestion, 'targets' | 'octaveIsPartial'>;
export type PublicKeyChoiceQuestion = Omit<KeyChoiceQuestion, 'correctIndex'>;
export type PublicNameQuestion = Omit<NameQuestion, 'correctIndex'>;
export type PublicStaffQuestion = Omit<StaffQuestion, 'correctIndex'>;
export type PublicStaffTextQuestion = Omit<StaffTextQuestion, 'correctIndex'>;
export type PublicListenQuestion = Omit<ListenQuestion, 'correctIndex' | 'correctSet'>;
export type PublicSpotQuestion = Omit<SpotQuestion, 'correctIndex'>;
export type PublicSameNoteQuestion = Omit<SameNoteQuestion, 'correctIndex'>;
/** Ponha na pauta. T8: the sign of the right note (`targetSign`) is part of the answer. */
export type PublicPlaceQuestion = Omit<PlaceQuestion, 'targets' | 'targetSign' | 'targetSigns'>;
export type PublicPairsQuestion = Omit<PairsQuestion, 'matches'>;
export type PublicKeySequenceQuestion = Omit<KeySequenceQuestion, 'targets'>;
export type PublicStatementQuestion = Omit<StatementQuestion, 'correctIndex'>;
export type PublicSoundSequenceQuestion = Omit<SoundSequenceQuestion, 'answer'>;
/** T5 · Relâmpago and Ache o erro about durations. */
export type PublicRhythmQuestion = Omit<RhythmQuestion, 'correctIndex'>;
export type PublicRhythmSpotQuestion = Omit<RhythmSpotQuestion, 'correctIndex'>;
export type PublicRhythmPairsQuestion = Omit<RhythmPairsQuestion, 'matches'>;
/** T5 · Complete os tempos: every right way is graded by the API; nothing to hide. */
export type PublicFillQuestion = FillQuestion;
/** T5 · Monte a sequência by ear: the rhythm is heard, its cards are the answer. */
export type PublicRhythmSequenceQuestion = Omit<RhythmSequenceQuestion, 'answer'>;
/** T6 · Relâmpago and Ache o erro about the bar: the options are shown, the right one is not. */
export type PublicMeterQuestion = Omit<MeterQuestion, 'correctIndex'>;
/** T7 · Relâmpago and Ache o erro about distances, signs and spellings. */
export type PublicPitchQuestion = Omit<PitchQuestion, 'correctIndex' | 'correctSet'>;
/** T7 · Pares of names of the same pitch. */
export type PublicNotePairsQuestion = Omit<NotePairsQuestion, 'matches'>;
/** T7.10 · Monte a sequência of a path: the start, the steps and the bank; the order is the answer. */
export type PublicPathSequenceQuestion = Omit<PathSequenceQuestion, 'answer'>;
/** T8 · Monte a sequência of names and steps: the places, the given items and the bank; the order is the answer. */
export type PublicScaleSequenceQuestion = Omit<ScaleSequenceQuestion, 'answer' | 'partialFromOne'>;
/** T9 · a key signature to write: the clef, the scale or the source, the given sign; the signs are the answer. */
export type PublicKeySignatureQuestion = Omit<KeySignatureQuestion, 'answer'>;
/** T9 · Pares of key signatures, counts, scales and functions. */
export type PublicKeyPairsQuestion = Omit<KeyPairsQuestion, 'matches'>;
/** T10 · Relâmpago and Ache o erro about intervals. */
export type PublicIntervalQuestion = Omit<IntervalQuestion, 'correctIndex'>;
/** T12 · Relâmpago and Ache o erro about chords. */
export type PublicChordQuestion = Omit<ChordQuestion, 'correctIndex'>;

/** Monte a sequência on the staff: the notes are read to answer. */
export interface PublicStaffSequenceQuestion {
  readonly kind: 'sequence';
  readonly index: number;
  readonly clefSign?: Clef;
  readonly notes: readonly PitchedNote[];
  readonly cards: readonly Letter[];
  readonly reusableCards?: boolean;
}

/**
 * T2 v2.0 (V5): names only, no staff. The notes would be the answer, so only how many places
 * there are (the given first name counts as one).
 */
export interface PublicNamesSequenceQuestion {
  readonly kind: 'sequence';
  readonly index: number;
  readonly given: Letter;
  readonly direction: 'up' | 'down';
  readonly places: number;
  readonly cards: readonly Letter[];
}

/** T2 v2.0 (A4): the melody heard from the given first name, rebuilt with the bank of the 7 names. */
export interface PublicHeardSequenceQuestion {
  readonly kind: 'sequence';
  readonly index: number;
  readonly given: Letter;
  readonly heard: Sound;
  readonly places: number;
  readonly cards: readonly Letter[];
  readonly reusableCards?: boolean;
  readonly soundRequired?: boolean;
}

export type PublicSequenceQuestion =
  PublicStaffSequenceQuestion | PublicNamesSequenceQuestion | PublicHeardSequenceQuestion;

/** A question as the device gets it, one shape for each kind. */
export type PublicQuestion =
  | PublicFindQuestion
  | PublicKeyChoiceQuestion
  | PublicNameQuestion
  | PublicStaffQuestion
  | PublicStaffTextQuestion
  | PublicListenQuestion
  | PublicSpotQuestion
  | PublicSameNoteQuestion
  | PublicPlaceQuestion
  | PublicPairsQuestion
  | PublicSequenceQuestion
  | PublicKeySequenceQuestion
  | PublicStatementQuestion
  | PublicSoundSequenceQuestion
  | PublicRhythmQuestion
  | PublicRhythmSpotQuestion
  | PublicRhythmPairsQuestion
  | PublicFillQuestion
  | PublicRhythmSequenceQuestion
  | PublicMeterQuestion
  | PublicPitchQuestion
  | PublicNotePairsQuestion
  | PublicPathSequenceQuestion
  | PublicScaleSequenceQuestion
  | PublicKeySignatureQuestion
  | PublicKeyPairsQuestion
  | PublicIntervalQuestion
  | PublicChordQuestion;

/** The kinds of question, as the device gets them. */
export type PublicKind = PublicQuestion['kind'];

/** Every field that may tell the answer, by kind. `answer-protection.test.ts` checks none goes out. */
export const SECRET_FIELDS = {
  find: ['targets', 'octaveIsPartial'],
  keyChoice: ['correctIndex'],
  name: ['correctIndex'],
  staff: ['correctIndex'],
  staffText: ['correctIndex'],
  listen: ['correctIndex', 'correctSet'],
  spot: ['correctIndex'],
  sameNote: ['correctIndex'],
  place: ['targets', 'targetSign', 'targetSigns'],
  pairs: ['matches'],
  sequence: ['answer', 'partialFromOne'],
  keySequence: ['targets'],
  statement: ['correctIndex'],
  soundSequence: ['answer'],
  rhythm: ['correctIndex'],
  rhythmSpot: ['correctIndex'],
  rhythmPairs: ['matches'],
  fill: [],
  rhythmSequence: ['answer'],
  meter: ['correctIndex'],
  pitch: ['correctIndex', 'correctSet'],
  notePairs: ['matches'],
  pathSequence: ['answer'],
  scaleSequence: ['answer', 'partialFromOne'],
  keySignature: ['answer'],
  keyPairs: ['matches'],
  noteInterval: ['correctIndex'],
  chord: ['correctIndex'],
} as const satisfies { readonly [K in TrailQuestion['kind']]: readonly string[] };

/** Drops the named fields (the secrets of the kind). */
function without<Q extends object, F extends keyof Q>(question: Q, fields: readonly F[]): Omit<Q, F> {
  const rest: Partial<Q> = { ...question };
  for (const field of fields) delete rest[field];
  return rest as Omit<Q, F>;
}

function publicSequence(q: SequenceQuestion): PublicSequenceQuestion {
  const { kind, index, cards } = q;
  // the notes would tell the answer when there is no staff: only how many places there are
  if ('heard' in q) {
    const reusable = q.reusableCards ? { reusableCards: true } : {};
    const sound = q.soundRequired ? { soundRequired: true } : {};
    return { kind, index, given: q.given, heard: q.heard, places: q.notes.length, cards, ...reusable, ...sound };
  }
  if ('given' in q) return { kind, index, given: q.given, direction: q.direction, places: q.notes.length, cards };
  const clef = q.clefSign ? { clefSign: q.clefSign } : {};
  const reusable = q.reusableCards ? { reusableCards: true } : {};
  return { kind, index, notes: q.notes, cards, ...clef, ...reusable };
}

/**
 * Removes everything that tells the answer: the only way a question goes to the device. A new
 * kind of question adds its case here; the TypeScript points to the kind without one.
 */
export function publicQuestion(q: TrailQuestion): PublicQuestion {
  switch (q.kind) {
    case 'find':
      return without(q, SECRET_FIELDS.find);
    case 'keyChoice':
      return without(q, SECRET_FIELDS.keyChoice);
    case 'name':
      return without(q, SECRET_FIELDS.name);
    case 'staff':
      return without(q, SECRET_FIELDS.staff);
    case 'staffText':
      return without(q, SECRET_FIELDS.staffText);
    case 'listen':
      return without(q, SECRET_FIELDS.listen);
    case 'spot':
      return without(q, SECRET_FIELDS.spot);
    case 'sameNote':
      return without(q, SECRET_FIELDS.sameNote);
    case 'place':
      return without(q, SECRET_FIELDS.place);
    case 'pairs':
      return without(q, SECRET_FIELDS.pairs);
    case 'sequence':
      return publicSequence(q);
    case 'keySequence':
      return without(q, SECRET_FIELDS.keySequence);
    case 'statement':
      return without(q, SECRET_FIELDS.statement);
    case 'soundSequence':
      return without(q, SECRET_FIELDS.soundSequence);
    case 'rhythm':
      return without(q, SECRET_FIELDS.rhythm);
    case 'rhythmSpot':
      return without(q, SECRET_FIELDS.rhythmSpot);
    case 'rhythmPairs':
      return without(q, SECRET_FIELDS.rhythmPairs);
    case 'fill':
      return without(q, SECRET_FIELDS.fill);
    case 'rhythmSequence':
      return without(q, SECRET_FIELDS.rhythmSequence);
    case 'meter':
      return without(q, SECRET_FIELDS.meter);
    case 'pitch':
      return without(q, SECRET_FIELDS.pitch);
    case 'notePairs':
      return without(q, SECRET_FIELDS.notePairs);
    case 'pathSequence':
      return without(q, SECRET_FIELDS.pathSequence);
    case 'scaleSequence':
      return without(q, SECRET_FIELDS.scaleSequence);
    case 'keySignature':
      return without(q, SECRET_FIELDS.keySignature);
    case 'keyPairs':
      return without(q, SECRET_FIELDS.keyPairs);
    case 'noteInterval':
      return without(q, SECRET_FIELDS.noteInterval);
    case 'chord':
      return without(q, SECRET_FIELDS.chord);
  }
}
