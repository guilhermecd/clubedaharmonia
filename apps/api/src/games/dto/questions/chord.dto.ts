/**
 * T12 · Tríades e cifras: the question `chord` (Relâmpago and Ache o erro), with the pieces it is
 * made of, and what the other games show of chords. Each class has the shape of its type in
 * `@clube/games` (contract.check.ts).
 */
import {
  CHORD_ASKS,
  CHORD_FACTS,
  CHORD_WORDS,
  type ChordAsk,
  type ChordFact,
  type ChordWord,
  SYMBOL_CONTEXTS,
  type SymbolContext,
} from '@clube/games';
import {
  type Clef,
  type Inversion,
  INVERSIONS,
  SCALE_MODES,
  type ScaleMode,
  TRIAD_PARTS,
  TRIAD_QUALITIES,
  type TriadPart,
  type TriadQuality,
} from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChordSymbolDto, CLEFS, MeterScoreDto, PitchDto, SpelledNameDto, oneOfBy } from './parts.dto.js';
import { IntervalClassDto } from './interval.dto.js';

const INDEX = { example: 0, description: 'Position in the round, from 0' };
const NOTES = {
  type: [PitchDto],
  description: 'From the lowest note to the highest (octaves are never shown)',
} as const satisfies { type: [typeof PitchDto]; description: string };

export const SYMBOL_CONTEXT = {
  enum: SYMBOL_CONTEXTS,
  description: 'What the material says of ° and dim: "acordes de três notas", or that it does not explain the symbol',
} as const;

/** A triad by its name: "Ré maior". */
export class NamedTriadDto {
  @ApiProperty({ type: SpelledNameDto }) readonly root: SpelledNameDto;
  @ApiProperty({ enum: TRIAD_QUALITIES }) readonly quality: TriadQuality;
}

/** What a listening question tells of the chord heard, never its answer. */
export class HeardChordDto {
  @ApiProperty({ type: SpelledNameDto }) readonly root: SpelledNameDto;
  @ApiPropertyOptional({ enum: TRIAD_QUALITIES }) readonly quality?: TriadQuality;
  @ApiPropertyOptional({ enum: INVERSIONS, type: Number, description: 'The state asked for' })
  readonly inversion?: Inversion;
  @ApiPropertyOptional({ example: 2, description: 'The bar asked about, from 1' }) readonly bar?: number;
}

// ---- what a question shows

const MARKED = { example: 1, description: 'The place of the note asked about, from 0' };

export class ChordNamesVisualDto {
  @ApiProperty({ enum: ['names'], description: 'Names in a row' }) readonly type: 'names';
  @ApiProperty(NOTES) readonly notes: readonly PitchDto[];
  @ApiPropertyOptional(MARKED) readonly marked?: number;
}
export class ChordStaffVisualDto {
  @ApiProperty({ enum: ['staff'], description: 'Whole notes in one instant, each with its sign' })
  readonly type: 'staff';
  @ApiProperty({ enum: CLEFS }) readonly clef: Clef;
  @ApiProperty(NOTES) readonly notes: readonly PitchDto[];
  @ApiPropertyOptional(MARKED) readonly marked?: number;
}
export class ChordAttacksVisualDto {
  @ApiProperty({ enum: ['attacks'], description: 'Points in time, without names' }) readonly type: 'attacks';
  @ApiProperty({ type: [Number], example: [0, 2, 4], description: 'How high each point is, 0 the lowest' })
  readonly heights: readonly number[];
  @ApiProperty({ description: 'They start in the same instant' }) readonly together: boolean;
}
export class ChordSymbolVisualDto {
  @ApiProperty({ enum: ['symbol'] }) readonly type: 'symbol';
  @ApiProperty({ type: ChordSymbolDto }) readonly symbol: ChordSymbolDto;
}
export class ChordLetterVisualDto {
  @ApiProperty({ enum: ['letter'], description: 'A letter with its sign: "B♭"' }) readonly type: 'letter';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
}
export class ChordNoteVisualDto {
  @ApiProperty({ enum: ['note'], description: 'The name of a note: "Sol"' }) readonly type: 'note';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
}
export class ChordChangeVisualDto {
  @ApiProperty({ enum: ['change'], description: 'A symbol to turn into another' }) readonly type: 'change';
  @ApiProperty({ type: ChordSymbolDto }) readonly from: ChordSymbolDto;
  @ApiProperty({ type: ChordSymbolDto }) readonly to: ChordSymbolDto;
}
export class ChordScaleVisualDto {
  @ApiProperty({ enum: ['scale'], description: 'A scale going up, some places marked' }) readonly type: 'scale';
  @ApiProperty({ type: SpelledNameDto }) readonly tonic: SpelledNameDto;
  @ApiProperty({ enum: SCALE_MODES }) readonly mode: ScaleMode;
  @ApiProperty(NOTES) readonly notes: readonly PitchDto[];
  @ApiProperty({ type: [Number], example: [2, 4, 6], description: 'Places from 0' }) readonly marked: readonly number[];
}
export class ChordExcerptVisualDto {
  @ApiProperty({ enum: ['excerpt'], description: 'Symbols of a stretch in a key, one marked' })
  readonly type: 'excerpt';
  @ApiProperty({ type: SpelledNameDto }) readonly tonic: SpelledNameDto;
  @ApiProperty({ enum: SCALE_MODES }) readonly mode: ScaleMode;
  @ApiProperty({ type: [ChordSymbolDto] }) readonly symbols: readonly ChordSymbolDto[];
  @ApiProperty(MARKED) readonly marked: number;
}
export const CHORD_VISUALS = {
  names: ChordNamesVisualDto,
  staff: ChordStaffVisualDto,
  attacks: ChordAttacksVisualDto,
  symbol: ChordSymbolVisualDto,
  letter: ChordLetterVisualDto,
  note: ChordNoteVisualDto,
  change: ChordChangeVisualDto,
  scale: ChordScaleVisualDto,
  excerpt: ChordExcerptVisualDto,
} as const;
export type ChordVisualDto = InstanceType<(typeof CHORD_VISUALS)[keyof typeof CHORD_VISUALS]>;

// ---- what an Ache o erro card says

export class SymbolChordClaimDto {
  @ApiProperty({ enum: ['symbol'] }) readonly type: 'symbol';
  @ApiProperty({ type: ChordSymbolDto }) readonly symbol: ChordSymbolDto;
}
export class RootChordClaimDto {
  @ApiProperty({ enum: ['rootIs'], description: '"fundamental Dó♯"' }) readonly type: 'rootIs';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
}
export class TriadChordClaimDto {
  @ApiProperty({ enum: ['triad'], description: '"Sol aumentado"' }) readonly type: 'triad';
  @ApiProperty({ type: NamedTriadDto }) readonly triad: NamedTriadDto;
}
export class SameAsChordClaimDto {
  @ApiProperty({ enum: ['sameAs'], description: '"o mesmo que Dm"' }) readonly type: 'sameAs';
  @ApiProperty({ type: ChordSymbolDto }) readonly symbol: ChordSymbolDto;
}
export const CHORD_CLAIMS = {
  symbol: SymbolChordClaimDto,
  rootIs: RootChordClaimDto,
  triad: TriadChordClaimDto,
  sameAs: SameAsChordClaimDto,
} as const;
export type ChordClaimDto = InstanceType<(typeof CHORD_CLAIMS)[keyof typeof CHORD_CLAIMS]>;

// ---- the options

export class WordChordOptionDto {
  @ApiProperty({ enum: ['word'] }) readonly kind: 'word';
  @ApiProperty({ enum: CHORD_WORDS }) readonly value: ChordWord;
}
export class NameChordOptionDto {
  @ApiProperty({ enum: ['name'] }) readonly kind: 'name';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
}
export class LetterChordOptionDto {
  @ApiProperty({ enum: ['letter'] }) readonly kind: 'letter';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
}
export class SymbolChordOptionDto {
  @ApiProperty({ enum: ['symbol'] }) readonly kind: 'symbol';
  @ApiProperty({ type: ChordSymbolDto }) readonly symbol: ChordSymbolDto;
}
export class NamesChordOptionDto {
  @ApiProperty({ enum: ['names'] }) readonly kind: 'names';
  @ApiProperty(NOTES) readonly notes: readonly PitchDto[];
}
export class StaffChordOptionDto {
  @ApiProperty({ enum: ['staff'] }) readonly kind: 'staff';
  @ApiProperty({ enum: CLEFS }) readonly clef: Clef;
  @ApiProperty(NOTES) readonly notes: readonly PitchDto[];
}
export class IntervalsChordOptionDto {
  @ApiProperty({ enum: ['intervals'], description: '"3ª maior e 5ª justa"' }) readonly kind: 'intervals';
  @ApiProperty({ type: IntervalClassDto }) readonly third: IntervalClassDto;
  @ApiProperty({ type: IntervalClassDto }) readonly fifth: IntervalClassDto;
}
export class ThirdsChordOptionDto {
  @ApiProperty({ enum: ['thirds'] }) readonly kind: 'thirds';
  @ApiProperty({ type: [Number], example: [4, 3], description: 'The two thirds from the root up, in semitones' })
  readonly semitones: readonly number[];
}
export class ScoreChordOptionDto {
  @ApiProperty({ enum: ['score'] }) readonly kind: 'score';
  @ApiProperty({ type: MeterScoreDto }) readonly score: MeterScoreDto;
}
export class FactChordOptionDto {
  @ApiProperty({ enum: ['fact'] }) readonly kind: 'fact';
  @ApiProperty({ enum: CHORD_FACTS }) readonly fact: ChordFact;
  @ApiPropertyOptional({ type: SpelledNameDto }) readonly name?: SpelledNameDto;
  @ApiPropertyOptional({ enum: TRIAD_QUALITIES }) readonly quality?: TriadQuality;
}
export class CardChordOptionDto {
  @ApiProperty({ enum: ['card'] }) readonly kind: 'card';
  @ApiProperty(oneOfBy('type', CHORD_VISUALS)) readonly visual: ChordVisualDto;
  @ApiProperty(oneOfBy('type', CHORD_CLAIMS)) readonly claim: ChordClaimDto;
}
export const CHORD_OPTIONS = {
  word: WordChordOptionDto,
  name: NameChordOptionDto,
  letter: LetterChordOptionDto,
  symbol: SymbolChordOptionDto,
  names: NamesChordOptionDto,
  staff: StaffChordOptionDto,
  intervals: IntervalsChordOptionDto,
  thirds: ThirdsChordOptionDto,
  score: ScoreChordOptionDto,
  fact: FactChordOptionDto,
  card: CardChordOptionDto,
} as const;
export type ChordOptionDto = InstanceType<(typeof CHORD_OPTIONS)[keyof typeof CHORD_OPTIONS]>;

/** Relâmpago and Ache o erro about chords: what is asked, what is shown and 3 or 4 options. */
export class ChordQuestionDto {
  @ApiProperty({ enum: ['chord'] }) readonly kind: 'chord';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: CHORD_ASKS, description: 'What the question asks' }) readonly ask: ChordAsk;
  @ApiPropertyOptional({ ...oneOfBy('type', CHORD_VISUALS), description: 'What is shown above the options' })
  readonly visual?: ChordVisualDto;
  @ApiProperty({ type: 'array', items: oneOfBy('kind', CHORD_OPTIONS) }) readonly options: readonly ChordOptionDto[];
  @ApiPropertyOptional({ enum: TRIAD_PARTS, description: 'The part asked for (TR06, TR42)' }) readonly part?: TriadPart;
  @ApiPropertyOptional({ type: NamedTriadDto, description: 'The triad asked for by its name (TR14, TR27, TR33)' })
  readonly triad?: NamedTriadDto;
  @ApiPropertyOptional({ enum: INVERSIONS, type: Number, description: 'The state asked for (TR51)' })
  readonly inversion?: Inversion;
  @ApiPropertyOptional({ example: 4, description: 'How long the chord lasts, in beats (TR68)' })
  readonly beats?: number;
  @ApiPropertyOptional(SYMBOL_CONTEXT) readonly context?: SymbolContext;
  @ApiPropertyOptional({ description: 'Ache o erro: four cards, one wrong' }) readonly spot?: boolean;
}

/** Every class of T12, for Swagger to document. */
export const CHORD_MODELS = [
  ...Object.values(CHORD_VISUALS),
  ...Object.values(CHORD_CLAIMS),
  ...Object.values(CHORD_OPTIONS),
  NamedTriadDto,
  HeardChordDto,
];
