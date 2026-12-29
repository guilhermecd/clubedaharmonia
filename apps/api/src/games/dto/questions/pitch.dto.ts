/**
 * T7 · Tom e semitom: the questions `pitch` (Relâmpago and Ache o erro), `notePairs` (Pares) and
 * `pathSequence` (Monte a sequência), with the pieces they are made of. Each class has the shape
 * of its type in `@clube/games` (contract.check.ts).
 */
import { PITCH_ASKS, PITCH_WORDS, type PitchAsk, type PitchWord } from '@clube/games';
import { PRINTED_SIGNS, type PrintedSign, SCALE_MODES, type ScaleMode } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  KeySignSymbolDto,
  KeyStaffDto,
  KeyboardDto,
  MeterScoreDto,
  PitchDto,
  SpelledNameDto,
  WrittenNoteDto,
  oneOfBy,
} from './parts.dto.js';

const INDEX = { example: 0, description: 'Position in the round, from 0' };
const SIGN = { enum: PRINTED_SIGNS, description: 'The sign printed after the letter: none, ♯, ♭ or ♮' };
const PAIR = {
  type: [PitchDto],
  minItems: 2,
  maxItems: 2,
  description: 'Two notes, in the order they are read',
} as const satisfies { type: [typeof PitchDto]; minItems: number; maxItems: number; description: string };

export { SpelledNameDto, WrittenNoteDto };

// ---- what a question shows

export class KeysVisualDto {
  @ApiProperty({ enum: ['keys'], description: 'A keyboard with keys lit' }) readonly type: 'keys';
  @ApiProperty({ type: KeyboardDto }) readonly keyboard: KeyboardDto;
  @ApiPropertyOptional({ ...PAIR, description: 'The names of the two lit keys, when told' })
  readonly names?: readonly PitchDto[];
}
export class NamesVisualDto {
  @ApiProperty({ enum: ['names'], description: 'Two names, no keyboard' }) readonly type: 'names';
  @ApiProperty(PAIR) readonly pair: readonly PitchDto[];
}
export class StaffVisualDto {
  @ApiProperty({ enum: ['staff'], description: 'Isolated notes, each on its own small staff' }) readonly type: 'staff';
  @ApiProperty({ enum: ['treble', 'bass'] }) readonly clef: 'treble' | 'bass';
  @ApiProperty({ type: [WrittenNoteDto] }) readonly notes: readonly WrittenNoteDto[];
}
export class MeasureVisualDto {
  @ApiProperty({ enum: ['measure'], description: 'Whole bars, the note asked about outlined' })
  readonly type: 'measure';
  @ApiProperty({ type: MeterScoreDto }) readonly score: MeterScoreDto;
}
export class PathVisualDto {
  @ApiProperty({ enum: ['path'], description: 'A path of tones and semitones from a start' }) readonly type: 'path';
  @ApiProperty({ type: PitchDto }) readonly start: PitchDto;
  @ApiProperty({ type: [Number], example: [2, -1], description: 'Semitones of each step, + going up' })
  readonly steps: readonly number[];
  @ApiProperty({
    type: 'array',
    items: { allOf: [{ $ref: '#/components/schemas/PitchDto' }], nullable: true },
    description: 'The arrival of each step; null is the one asked for',
  })
  readonly names: readonly (PitchDto | null)[];
}
export class RunVisualDto {
  @ApiProperty({ enum: ['run'], description: 'T8: names in a row (a scale or a part of it); null is a gap' })
  readonly type: 'run';
  @ApiProperty({
    type: 'array',
    items: { allOf: [{ $ref: '#/components/schemas/PitchDto' }], nullable: true },
    description: 'The names in order, with their octave (for the sound after the answer; never shown)',
  })
  readonly notes: readonly (PitchDto | null)[];
}
export class StepsVisualDto {
  @ApiProperty({ enum: ['steps'], description: 'T8: a row of steps (1 ST, 2 T); null is a gap' })
  readonly type: 'steps';
  @ApiProperty({ type: 'array', items: { type: 'number', nullable: true } }) readonly steps: readonly (number | null)[];
}
export class StaffRunVisualDto {
  @ApiProperty({ enum: ['staffRun'], description: 'T8: written notes in a row on one staff (no bar); null is a gap' })
  readonly type: 'staffRun';
  @ApiProperty({ enum: ['treble', 'bass'] }) readonly clef: 'treble' | 'bass';
  @ApiProperty({
    type: 'array',
    items: { allOf: [{ $ref: '#/components/schemas/WrittenNoteDto' }], nullable: true },
  })
  readonly notes: readonly (WrittenNoteDto | null)[];
  @ApiPropertyOptional({ description: 'The note outlined, by its place' }) readonly marked?: number;
}
export class KeyStaffVisualDto extends KeyStaffDto {
  @ApiProperty({ enum: ['keyStaff'], description: 'T9: a staff with clef, key signature and notes' })
  readonly type: 'keyStaff';
}
export class KeyPairVisualDto {
  @ApiProperty({ enum: ['keyPair'], description: 'T9 (AC39): one written note under two key signatures' })
  readonly type: 'keyPair';
  @ApiProperty({ enum: ['treble', 'bass'] }) readonly clef: 'treble' | 'bass';
  @ApiProperty({ type: WrittenNoteDto }) readonly note: WrittenNoteDto;
  @ApiProperty({
    type: 'array',
    items: { type: 'array', items: { $ref: '#/components/schemas/KeySignSymbolDto' } },
    description: 'The two key signatures',
  })
  readonly keys: readonly (readonly KeySignSymbolDto[])[];
}
export class NamedScaleDto {
  @ApiProperty({ type: SpelledNameDto }) readonly tonic: SpelledNameDto;
  @ApiProperty({ enum: SCALE_MODES }) readonly mode: ScaleMode;
  @ApiPropertyOptional({ type: [PitchDto], description: 'Its notes in a row, when shown' })
  readonly notes?: readonly PitchDto[];
}
export class ScalesVisualDto {
  @ApiProperty({ enum: ['scales'], description: 'T11: scales to compare, by their names' }) readonly type: 'scales';
  @ApiProperty({ type: [NamedScaleDto] }) readonly scales: readonly NamedScaleDto[];
}
export const PITCH_VISUALS = {
  keys: KeysVisualDto,
  names: NamesVisualDto,
  staff: StaffVisualDto,
  measure: MeasureVisualDto,
  path: PathVisualDto,
  run: RunVisualDto,
  steps: StepsVisualDto,
  staffRun: StaffRunVisualDto,
  keyStaff: KeyStaffVisualDto,
  keyPair: KeyPairVisualDto,
  scales: ScalesVisualDto,
} as const;
export type PitchVisualDto = InstanceType<(typeof PITCH_VISUALS)[keyof typeof PITCH_VISUALS]>;

// ---- what an Ache o erro card says

export class NameClaimDto {
  @ApiProperty({ enum: ['name'] }) readonly type: 'name';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
}
export class WordClaimDto {
  @ApiProperty({ enum: ['word'] }) readonly type: 'word';
  @ApiProperty({ enum: PITCH_WORDS }) readonly value: PitchWord;
}
export class NoClaimDto {
  @ApiProperty({ enum: ['none'] }) readonly type: 'none';
}
export class ScaleClaimDto {
  @ApiProperty({ enum: ['scale'], description: 'T11: the scale the card says it follows' }) readonly type: 'scale';
  @ApiProperty({ type: SpelledNameDto }) readonly tonic: SpelledNameDto;
  @ApiProperty({ enum: SCALE_MODES }) readonly mode: ScaleMode;
  @ApiPropertyOptional({ enum: ['up', 'down'] }) readonly direction?: 'up' | 'down';
}
export class DegreesClaimDto {
  @ApiProperty({ enum: ['degrees'], description: 'T11: the degrees the card says it shows, in order' })
  readonly type: 'degrees';
  @ApiProperty({ example: 5 }) readonly from: number;
  @ApiProperty({ example: 8 }) readonly to: number;
}
export const PITCH_CLAIMS = {
  name: NameClaimDto,
  word: WordClaimDto,
  scale: ScaleClaimDto,
  degrees: DegreesClaimDto,
  none: NoClaimDto,
} as const;
export type PitchClaimDto = InstanceType<(typeof PITCH_CLAIMS)[keyof typeof PITCH_CLAIMS]>;

// ---- the options

export class WordPitchOptionDto {
  @ApiProperty({ enum: ['word'] }) readonly kind: 'word';
  @ApiProperty({ enum: PITCH_WORDS }) readonly value: PitchWord;
}
export class NamePitchOptionDto {
  @ApiProperty({ enum: ['name'] }) readonly kind: 'name';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
  @ApiPropertyOptional({ enum: ['above', 'below'], description: '"logo acima" or "logo abaixo" (Si♯, Dó♭)' })
  readonly register?: 'above' | 'below';
}
export class KeysPitchOptionDto {
  @ApiProperty({ enum: ['keys'] }) readonly kind: 'keys';
  @ApiProperty({ type: KeyboardDto }) readonly keyboard: KeyboardDto;
  @ApiPropertyOptional({ ...PAIR, description: 'The names of the two lit keys, when told' })
  readonly names?: readonly PitchDto[];
  @ApiPropertyOptional({
    description: 'T6: the lit key the way starts on (MIDI), drawn as an arrow to the other lit key',
  })
  readonly from?: number;
}
export class PairPitchOptionDto {
  @ApiProperty({ enum: ['pair'] }) readonly kind: 'pair';
  @ApiProperty(PAIR) readonly pair: readonly PitchDto[];
}
export class CardPitchOptionDto {
  @ApiProperty({ enum: ['card'] }) readonly kind: 'card';
  @ApiProperty({ ...oneOfBy('type', PITCH_VISUALS), description: 'What the card shows' })
  readonly visual: PitchVisualDto;
  @ApiProperty({ ...oneOfBy('type', PITCH_CLAIMS), description: 'What the card says about it' })
  readonly claim: PitchClaimDto;
}
export class RunPitchOptionDto {
  @ApiProperty({ enum: ['run'] }) readonly kind: 'run';
  @ApiProperty({ type: [PitchDto], description: 'T8: names in a row' }) readonly notes: readonly PitchDto[];
}
export class StepsPitchOptionDto {
  @ApiProperty({ enum: ['steps'] }) readonly kind: 'steps';
  @ApiProperty({ type: [Number], description: 'T8: a formula of steps (1 ST, 2 T)' }) readonly steps: readonly number[];
}
export class DegreePitchOptionDto {
  @ApiProperty({ enum: ['degree'] }) readonly kind: 'degree';
  @ApiProperty({ example: 3, description: 'T8: a degree, 1 to 7' }) readonly value: number;
}
export class SemitonesPitchOptionDto {
  @ApiProperty({ enum: ['semitones'] }) readonly kind: 'semitones';
  @ApiProperty({ type: [Number], example: [3, 7], description: 'T8: the semitones between degrees 3–4 and 7–8' })
  readonly at: readonly number[];
}
export class ScalePitchOptionDto {
  @ApiProperty({ enum: ['scale'] }) readonly kind: 'scale';
  @ApiProperty({ type: SpelledNameDto, description: 'T8: a scale by its tonic' }) readonly tonic: SpelledNameDto;
  @ApiPropertyOptional({ enum: SCALE_MODES, description: 'T11: the mode of the scale; without it, major' })
  readonly mode?: ScaleMode;
}
export class DegreeChangePitchOptionDto {
  @ApiProperty({ enum: ['degreeChange'] }) readonly kind: 'degreeChange';
  @ApiProperty({ example: 3 }) readonly degree: number;
  @ApiProperty({ example: -1, description: 'T11: how far the degree moves (+ up)' }) readonly semitones: number;
}
export class NoteStepPitchOptionDto {
  @ApiProperty({ enum: ['noteStep'] }) readonly kind: 'noteStep';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
  @ApiProperty({ example: 2, description: 'T11: semitones to the degree the question tells' })
  readonly semitones: number;
}
export class KeyPitchOptionDto {
  @ApiProperty({ enum: ['key'] }) readonly kind: 'key';
  @ApiProperty({ enum: ['treble', 'bass'] }) readonly clef: 'treble' | 'bass';
  @ApiProperty({ type: [KeySignSymbolDto], description: 'T9: a key signature on a small staff (empty: no sign)' })
  readonly signs: readonly KeySignSymbolDto[];
}
export class MarksPitchOptionDto {
  @ApiProperty({ enum: ['marks'] }) readonly kind: 'marks';
  @ApiProperty({ type: [Number], description: 'T9: numbers written on the staff shown above ("2")' })
  readonly values: readonly number[];
}
export const PITCH_OPTIONS = {
  word: WordPitchOptionDto,
  name: NamePitchOptionDto,
  keys: KeysPitchOptionDto,
  pair: PairPitchOptionDto,
  card: CardPitchOptionDto,
  run: RunPitchOptionDto,
  steps: StepsPitchOptionDto,
  degree: DegreePitchOptionDto,
  semitones: SemitonesPitchOptionDto,
  scale: ScalePitchOptionDto,
  degreeChange: DegreeChangePitchOptionDto,
  noteStep: NoteStepPitchOptionDto,
  key: KeyPitchOptionDto,
  marks: MarksPitchOptionDto,
} as const;
export type PitchOptionDto = InstanceType<(typeof PITCH_OPTIONS)[keyof typeof PITCH_OPTIONS]>;

// ---- the questions

/** Relâmpago and Ache o erro of T7: what is asked, what is shown and 2 or 4 options. */
export class PitchQuestionDto {
  @ApiProperty({ enum: ['pitch'] }) readonly kind: 'pitch';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: PITCH_ASKS, description: 'What the question asks' }) readonly ask: PitchAsk;
  @ApiPropertyOptional({ ...oneOfBy('type', PITCH_VISUALS), description: 'What is shown above the options' })
  readonly visual?: PitchVisualDto;
  @ApiProperty({ type: 'array', items: oneOfBy('kind', PITCH_OPTIONS) }) readonly options: readonly PitchOptionDto[];
  @ApiPropertyOptional({ type: PitchDto, description: 'The note the question names ("O Fá♯ soa...")' })
  readonly note?: PitchDto;
  @ApiPropertyOptional(SIGN) readonly sign?: PrintedSign;
  @ApiPropertyOptional({ description: 'Ache o erro: four cards, one wrong' }) readonly spot?: boolean;
  @ApiPropertyOptional({ type: SpelledNameDto, description: 'T8: the scale the question is about ("Em Sol maior")' })
  readonly scale?: SpelledNameDto;
  @ApiPropertyOptional({ enum: SCALE_MODES, description: 'T11: the mode of the scale; without it, major' })
  readonly mode?: ScaleMode;
  @ApiPropertyOptional({ example: 4, description: 'T8: the degree the question names' }) readonly degree?: number;
  @ApiPropertyOptional({ example: 5, description: 'T11: the degree the stretch asked about goes to' })
  readonly toDegree?: number;
  @ApiPropertyOptional({ enum: ['up', 'down'], description: 'T8: the way the scale is told' })
  readonly direction?: 'up' | 'down';
}

/** Pares of T7: three names linked to the three of the same pitch. */
export class NotePairsQuestionDto {
  @ApiProperty({ enum: ['notePairs'] }) readonly kind: 'notePairs';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: [PitchDto] }) readonly left: readonly PitchDto[];
  @ApiProperty({ type: [PitchDto] }) readonly right: readonly PitchDto[];
  @ApiPropertyOptional({ type: [Number], description: 'T8 (EM20): the degrees to link, instead of `left`' })
  readonly degrees?: readonly number[];
  @ApiPropertyOptional({ type: [PitchDto], description: 'T8 (EM20): the scale given, its degrees not written' })
  readonly run?: readonly PitchDto[];
}

/** Monte a sequência of T7.10: the arrival of each step from a bank of names. */
export class PathSequenceQuestionDto {
  @ApiProperty({ enum: ['pathSequence'] }) readonly kind: 'pathSequence';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: PitchDto }) readonly start: PitchDto;
  @ApiProperty({ type: [Number], example: [2, 1], description: 'Semitones of each step, + going up' })
  readonly steps: readonly number[];
  @ApiProperty({ type: [PitchDto], description: 'One name per arrival and one more' })
  readonly cards: readonly PitchDto[];
}

/** Every class of T7, for Swagger to document. */
export const PITCH_MODELS = [
  WrittenNoteDto,
  SpelledNameDto,
  KeySignSymbolDto,
  KeyStaffDto,
  NamedScaleDto,
  ...Object.values(PITCH_VISUALS),
  ...Object.values(PITCH_CLAIMS),
  ...Object.values(PITCH_OPTIONS),
];
