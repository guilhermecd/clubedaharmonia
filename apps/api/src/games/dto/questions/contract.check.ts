/**
 * The classes Swagger documents have exactly the shape of the public questions of
 * `@clube/games`: a field added, missing or of another type in either one does not compile.
 * (The app checks the other half: the generated client fits the same types.)
 */
import type {
  FindPrompt,
  IntervalClaim,
  ChordClaim,
  ChordOption,
  ChordVisual,
  IntervalOption,
  IntervalVisual,
  ListenOption,
  NameStimulus,
  PlacePrompt,
  PublicFindQuestion,
  PublicChordQuestion,
  PublicIntervalQuestion,
  PublicHeardSequenceQuestion,
  PublicKeyChoiceQuestion,
  PublicKeySequenceQuestion,
  PublicListenQuestion,
  PublicNameQuestion,
  PublicNamesSequenceQuestion,
  PublicPairsQuestion,
  PublicPlaceQuestion,
  PublicQuestion,
  PublicSameNoteQuestion,
  PublicSoundSequenceQuestion,
  PublicSpotQuestion,
  PublicStaffQuestion,
  PublicStaffSequenceQuestion,
  PublicStaffTextQuestion,
  PublicStatementQuestion,
  PublicRhythmQuestion,
  PublicRhythmSpotQuestion,
  PublicRhythmPairsQuestion,
  PublicFillQuestion,
  PublicRhythmSequenceQuestion,
  PublicMeterQuestion,
  MeterOption,
  MeterVisual,
  PublicPitchQuestion,
  PublicNotePairsQuestion,
  PublicPathSequenceQuestion,
  PublicScaleSequenceQuestion,
  PublicKeySignatureQuestion,
  PublicKeyPairsQuestion,
  KeyCard,
  KeyStaff,
  ScaleItem,
  PitchOption,
  PitchVisual,
  PitchClaim,
  RhythmOption,
  RhythmPrompt,
  RhythmSpotCard,
} from '@clube/games';
import type { ListenOptionDto } from './parts.dto.js';
import type { FindPromptDto, NameStimulusDto, PlacePromptDto } from './prompts.dto.js';
import type * as Q from './questions.dto.js';
import type * as P from './pitch.dto.js';
import type * as R from './rhythm.dto.js';
import type * as S from './scale.dto.js';
import type * as K from './keysig.dto.js';
import type * as I from './interval.dto.js';
import type * as C from './chord.dto.js';
import type { KeyStaffDto } from './parts.dto.js';

type DeepMutable<T> = T extends readonly (infer U)[]
  ? DeepMutable<U>[]
  : T extends object
    ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
    : T;
/** True only when A and B are the same type (readonly aside). */
type Same<A, B> =
  (<T>() => T extends DeepMutable<A> ? 1 : 2) extends <T>() => T extends DeepMutable<B> ? 1 : 2 ? true : false;

export const CONTRACT: Record<string, true> = {
  find: true satisfies Same<Q.FindQuestionDto, PublicFindQuestion>,
  keyChoice: true satisfies Same<Q.KeyChoiceQuestionDto, PublicKeyChoiceQuestion>,
  name: true satisfies Same<Q.NameQuestionDto, PublicNameQuestion>,
  staff: true satisfies Same<Q.StaffQuestionDto, PublicStaffQuestion>,
  staffText: true satisfies Same<Q.StaffTextQuestionDto, PublicStaffTextQuestion>,
  listen: true satisfies Same<Q.ListenQuestionDto, PublicListenQuestion>,
  spot: true satisfies Same<Q.SpotQuestionDto, PublicSpotQuestion>,
  sameNote: true satisfies Same<Q.SameNoteQuestionDto, PublicSameNoteQuestion>,
  place: true satisfies Same<Q.PlaceQuestionDto, PublicPlaceQuestion>,
  pairs: true satisfies Same<Q.PairsQuestionDto, PublicPairsQuestion>,
  staffSequence: true satisfies Same<Q.StaffSequenceQuestionDto, PublicStaffSequenceQuestion>,
  namesSequence: true satisfies Same<Q.NamesSequenceQuestionDto, PublicNamesSequenceQuestion>,
  heardSequence: true satisfies Same<Q.HeardSequenceQuestionDto, PublicHeardSequenceQuestion>,
  keySequence: true satisfies Same<Q.KeySequenceQuestionDto, PublicKeySequenceQuestion>,
  statement: true satisfies Same<Q.StatementQuestionDto, PublicStatementQuestion>,
  soundSequence: true satisfies Same<Q.SoundSequenceQuestionDto, PublicSoundSequenceQuestion>,
  findPrompt: true satisfies Same<FindPromptDto, FindPrompt>,
  nameStimulus: true satisfies Same<NameStimulusDto, NameStimulus>,
  placePrompt: true satisfies Same<PlacePromptDto, PlacePrompt>,
  listenOption: true satisfies Same<ListenOptionDto, ListenOption>,
  rhythm: true satisfies Same<R.RhythmQuestionDto, PublicRhythmQuestion>,
  rhythmSpot: true satisfies Same<R.RhythmSpotQuestionDto, PublicRhythmSpotQuestion>,
  rhythmPairs: true satisfies Same<R.RhythmPairsQuestionDto, PublicRhythmPairsQuestion>,
  fill: true satisfies Same<R.FillQuestionDto, PublicFillQuestion>,
  rhythmSequence: true satisfies Same<R.RhythmSequenceQuestionDto, PublicRhythmSequenceQuestion>,
  rhythmOption: true satisfies Same<R.RhythmOptionDto, RhythmOption>,
  rhythmPrompt: true satisfies Same<R.RhythmPromptDto, RhythmPrompt>,
  rhythmSpotCard: true satisfies Same<R.RhythmSpotCardDto, RhythmSpotCard>,
  meter: true satisfies Same<R.MeterQuestionDto, PublicMeterQuestion>,
  meterOption: true satisfies Same<R.MeterOptionDto, MeterOption>,
  meterVisual: true satisfies Same<R.MeterVisualDto, MeterVisual>,
  pitch: true satisfies Same<P.PitchQuestionDto, PublicPitchQuestion>,
  notePairs: true satisfies Same<P.NotePairsQuestionDto, PublicNotePairsQuestion>,
  pathSequence: true satisfies Same<P.PathSequenceQuestionDto, PublicPathSequenceQuestion>,
  pitchOption: true satisfies Same<P.PitchOptionDto, PitchOption>,
  pitchVisual: true satisfies Same<P.PitchVisualDto, PitchVisual>,
  pitchClaim: true satisfies Same<P.PitchClaimDto, PitchClaim>,
  scaleSequence: true satisfies Same<S.ScaleSequenceQuestionDto, PublicScaleSequenceQuestion>,
  scaleItem: true satisfies Same<S.ScaleItemDto, ScaleItem>,
  keySignature: true satisfies Same<K.KeySignatureQuestionDto, PublicKeySignatureQuestion>,
  keyPairs: true satisfies Same<K.KeyPairsQuestionDto, PublicKeyPairsQuestion>,
  keyCard: true satisfies Same<K.KeyCardDto, KeyCard>,
  noteInterval: true satisfies Same<I.IntervalQuestionDto, PublicIntervalQuestion>,
  intervalOption: true satisfies Same<I.IntervalOptionDto, IntervalOption>,
  intervalVisual: true satisfies Same<I.IntervalVisualDto, IntervalVisual>,
  intervalClaim: true satisfies Same<I.IntervalClaimDto, IntervalClaim>,
  chord: true satisfies Same<C.ChordQuestionDto, PublicChordQuestion>,
  chordOption: true satisfies Same<C.ChordOptionDto, ChordOption>,
  chordVisual: true satisfies Same<C.ChordVisualDto, ChordVisual>,
  chordClaim: true satisfies Same<C.ChordClaimDto, ChordClaim>,
  keyStaff: true satisfies Same<KeyStaffDto, KeyStaff>,
  // every kind has its class
  all: true satisfies Same<Q.QuestionDto, PublicQuestion>,
};
