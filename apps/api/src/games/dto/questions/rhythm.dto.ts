/**
 * T5 · Figuras e pausas: the questions about durations as the device gets them, and their
 * pieces. Each class has the shape of its type in `@clube/games` (`contract.check.ts`); the
 * durations are whole sixteenths (semibreve 16, mínima 8, semínima 4, colcheia 2, semicolcheia 1).
 */
import {
  FIGURE_TRAITS,
  type FigureTrait,
  RHYTHM_CARDS,
  RHYTHM_WORDS,
  type RhythmCard,
  type RhythmWord,
} from '@clube/games';
import { type Clef, FIGURES, type Figure } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CLEFS, PitchDto, RhythmGroupDto, SoundDto, UP_DOWN, oneOfBy } from './parts.dto.js';

const INDEX = { example: 0, description: 'Position in the round, from 0' };
const FIGURE = { enum: FIGURES, description: 'whole, half, quarter, eighth, sixteenth' };
const UNITS = { example: 4, description: 'A length in sixteenths (a semínima, one beat, is 4)' };

// ---- pieces

/** One figure or one rest. */
export class RhythmSymbolDto {
  @ApiProperty(FIGURE) readonly figure: Figure;
  @ApiProperty({ description: 'The rest of the figure' }) readonly rest: boolean;
}

/** A stem: its way and the side of the head it is on. */
export class StemDto {
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
  @ApiProperty({ enum: ['left', 'right'] }) readonly side: 'left' | 'right';
}

// ---- the options of a Relâmpago about durations, one shape each

export class RhythmNameOptionDto {
  @ApiProperty({ enum: ['name'] }) readonly kind: 'name';
  @ApiProperty(FIGURE) readonly figure: Figure;
  @ApiProperty({ description: 'The name of the rest ("pausa de mínima")' }) readonly rest: boolean;
}
export class RhythmSymbolOptionDto {
  @ApiProperty({ enum: ['symbol'] }) readonly kind: 'symbol';
  @ApiProperty(FIGURE) readonly figure: Figure;
  @ApiProperty() readonly rest: boolean;
}
export class RhythmUnitsOptionDto {
  @ApiProperty({ enum: ['units'] }) readonly kind: 'units';
  @ApiProperty(UNITS) readonly value: number;
}
export class RhythmCountOptionDto {
  @ApiProperty({ enum: ['count'] }) readonly kind: 'count';
  @ApiProperty({ example: 4, description: 'How many figures' }) readonly value: number;
}
export class RhythmWordOptionDto {
  @ApiProperty({ enum: ['word'] }) readonly kind: 'word';
  @ApiProperty({ enum: RHYTHM_WORDS }) readonly value: RhythmWord;
}
export const RHYTHM_OPTIONS = {
  name: RhythmNameOptionDto,
  symbol: RhythmSymbolOptionDto,
  units: RhythmUnitsOptionDto,
  count: RhythmCountOptionDto,
  word: RhythmWordOptionDto,
} as const;
export type RhythmOptionDto = InstanceType<(typeof RHYTHM_OPTIONS)[keyof typeof RHYTHM_OPTIONS]>;

// ---- what a Relâmpago about durations asks, one shape each

const STEM_SHOWN = { enum: UP_DOWN, description: 'The way of the stem drawn' };

/** FN, FG, RN: "Que figura é esta?" */
export class RhythmNamePromptDto {
  @ApiProperty({ enum: ['name'] }) readonly type: 'name';
  @ApiProperty({ type: RhythmGroupDto }) readonly shown: RhythmGroupDto;
  @ApiProperty(STEM_SHOWN) readonly stem: 'up' | 'down';
}
/** NF, NR: "Qual é a colcheia?" */
export class RhythmSymbolPromptDto {
  @ApiProperty({ enum: ['symbol'] }) readonly type: 'symbol';
  @ApiProperty(FIGURE) readonly figure: Figure;
  @ApiProperty() readonly rest: boolean;
}
/** FB: "Qual tem cabeça vazia e haste?" */
export class RhythmTraitPromptDto {
  @ApiProperty({ enum: ['trait'] }) readonly type: 'trait';
  @ApiProperty({ enum: FIGURE_TRAITS }) readonly trait: FigureTrait;
}
/** HD: "Para que lado vai a haste?" */
export class StemDirectionPromptDto {
  @ApiProperty({ enum: ['stemDirection'] }) readonly type: 'stemDirection';
  @ApiProperty({ type: PitchDto }) readonly note: PitchDto;
  @ApiProperty({ enum: CLEFS }) readonly clefSign: Clef;
  @ApiProperty(FIGURE) readonly figure: Figure;
}
/** HL: "A haste vai para cima. De que lado da cabeça ela fica?" */
export class StemSidePromptDto {
  @ApiProperty({ enum: ['stemSide'] }) readonly type: 'stemSide';
  @ApiProperty({ type: PitchDto }) readonly note: PitchDto;
  @ApiProperty({ enum: CLEFS }) readonly clefSign: Clef;
  @ApiProperty(FIGURE) readonly figure: Figure;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
}
/** FV, RV: "Quanto vale esta figura?" */
export class RhythmValuePromptDto {
  @ApiProperty({ enum: ['value'] }) readonly type: 'value';
  @ApiProperty({ type: RhythmGroupDto }) readonly shown: RhythmGroupDto;
  @ApiProperty(STEM_SHOWN) readonly stem: 'up' | 'down';
}
/** VF: "Qual figura vale 1/2 tempo?" */
export class RhythmValueSymbolPromptDto {
  @ApiProperty({ enum: ['valueSymbol'] }) readonly type: 'valueSymbol';
  @ApiProperty(UNITS) readonly units: number;
  @ApiProperty() readonly rest: boolean;
}
/** VC, RC: "Qual dura mais?" (or menos) */
export class RhythmComparePromptDto {
  @ApiProperty({ enum: ['compare'] }) readonly type: 'compare';
  @ApiProperty({ enum: ['longer', 'shorter'] }) readonly which: 'longer' | 'shorter';
  @ApiProperty() readonly rest: boolean;
}
/** EQ: "Quantas colcheias cabem numa mínima?" */
export class RhythmRatioPromptDto {
  @ApiProperty({ enum: ['ratio'] }) readonly type: 'ratio';
  @ApiProperty(FIGURE) readonly big: Figure;
  @ApiProperty(FIGURE) readonly small: Figure;
}
/** DM: "Qual figura é a metade da mínima?" */
export class RhythmDoubleHalfPromptDto {
  @ApiProperty({ enum: ['doubleHalf'] }) readonly type: 'doubleHalf';
  @ApiProperty({ enum: ['double', 'half'] }) readonly relation: 'double' | 'half';
  @ApiProperty(FIGURE) readonly figure: Figure;
}
/** GC: two groups, "Qual dura mais?" */
export class RhythmCompareGroupsPromptDto {
  @ApiProperty({ enum: ['compareGroups'] }) readonly type: 'compareGroups';
  @ApiProperty({ type: RhythmGroupDto }) readonly first: RhythmGroupDto;
  @ApiProperty({ type: RhythmGroupDto }) readonly second: RhythmGroupDto;
}
/** SUM: "Quantos tempos duram estas figuras?" */
export class RhythmSumPromptDto {
  @ApiProperty({ enum: ['sum'] }) readonly type: 'sum';
  @ApiProperty({ type: [RhythmGroupDto] }) readonly line: readonly RhythmGroupDto[];
}
/** GAP: "O total é 4 tempos. Qual figura completa?" */
export class RhythmGapPromptDto {
  @ApiProperty({ enum: ['gap'] }) readonly type: 'gap';
  @ApiProperty({ type: [RhythmGroupDto] }) readonly line: readonly RhythmGroupDto[];
  @ApiProperty({
    example: 2,
    description: 'The empty place comes before line[gapAt] (at the end when it is the length)',
  })
  readonly gapAt: number;
  @ApiProperty({ ...UNITS, description: 'The total, in sixteenths' }) readonly units: number;
  @ApiProperty({ description: 'A rest completes it' }) readonly rest: boolean;
}
export const RHYTHM_PROMPTS = {
  name: RhythmNamePromptDto,
  symbol: RhythmSymbolPromptDto,
  trait: RhythmTraitPromptDto,
  stemDirection: StemDirectionPromptDto,
  stemSide: StemSidePromptDto,
  value: RhythmValuePromptDto,
  valueSymbol: RhythmValueSymbolPromptDto,
  compare: RhythmComparePromptDto,
  ratio: RhythmRatioPromptDto,
  doubleHalf: RhythmDoubleHalfPromptDto,
  compareGroups: RhythmCompareGroupsPromptDto,
  sum: RhythmSumPromptDto,
  gap: RhythmGapPromptDto,
} as const;
export type RhythmPromptDto = InstanceType<(typeof RHYTHM_PROMPTS)[keyof typeof RHYTHM_PROMPTS]>;

// ---- the cards of Ache o erro about durations

/** FE, RE: a figure or rest and a name under it, right or wrong. */
export class NamedCardDto {
  @ApiProperty({ enum: ['named'] }) readonly type: 'named';
  @ApiProperty(FIGURE) readonly figure: Figure;
  @ApiProperty() readonly rest: boolean;
  @ApiProperty({ ...FIGURE, description: 'The name written (of the rest when rest)' }) readonly name: Figure;
}
/** VE: a figure and a length under it, right or wrong. */
export class ValuedCardDto {
  @ApiProperty({ enum: ['valued'] }) readonly type: 'valued';
  @ApiProperty(FIGURE) readonly figure: Figure;
  @ApiProperty(UNITS) readonly units: number;
}
/** HE: a note with its stem, right or wrong. */
export class StemCardDto {
  @ApiProperty({ enum: ['stem'] }) readonly type: 'stem';
  @ApiProperty({ type: PitchDto }) readonly note: PitchDto;
  @ApiProperty(FIGURE) readonly figure: Figure;
  @ApiProperty({ type: StemDto }) readonly stem: StemDto;
}
export const RHYTHM_SPOT_CARDS = { named: NamedCardDto, valued: ValuedCardDto, stem: StemCardDto } as const;
export type RhythmSpotCardDto = InstanceType<(typeof RHYTHM_SPOT_CARDS)[keyof typeof RHYTHM_SPOT_CARDS]>;

// ---- the questions

/** T5 · Relâmpago about durations and stems. */
export class RhythmQuestionDto {
  @ApiProperty({ enum: ['rhythm'] }) readonly kind: 'rhythm';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ ...oneOfBy('type', RHYTHM_PROMPTS), description: 'What the question asks and shows' })
  readonly prompt: RhythmPromptDto;
  @ApiProperty({
    type: 'array',
    items: oneOfBy('kind', RHYTHM_OPTIONS),
    description: 'The answers; durations keep their order, from the longest',
  })
  readonly options: readonly RhythmOptionDto[];
}

/** T5 · Ache o erro about durations: 4 cards, one wrong. */
export class RhythmSpotQuestionDto {
  @ApiProperty({ enum: ['rhythmSpot'] }) readonly kind: 'rhythmSpot';
  @ApiProperty(INDEX) readonly index: number;
  @ApiPropertyOptional({ enum: CLEFS, description: 'HE: the clef of the staff' }) readonly clefSign?: Clef;
  @ApiProperty({ type: 'array', items: oneOfBy('type', RHYTHM_SPOT_CARDS), description: 'The 4 cards' })
  readonly options: readonly RhythmSpotCardDto[];
}

/** T5 · Pares: 3 figures linked to 3 groups (or rests) of the same length. */
export class RhythmPairsQuestionDto {
  @ApiProperty({ enum: ['rhythmPairs'] }) readonly kind: 'rhythmPairs';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: [RhythmGroupDto] }) readonly cards: readonly RhythmGroupDto[];
  @ApiProperty({ type: [RhythmGroupDto], description: 'In another order' })
  readonly partners: readonly RhythmGroupDto[];
}

/** T5 · Complete os tempos: fill a length with pieces of the bank. */
export class FillQuestionDto {
  @ApiProperty({ enum: ['fill'] }) readonly kind: 'fill';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ ...UNITS, example: 16, description: 'The length to fill, in sixteenths' }) readonly units: number;
  @ApiProperty({ example: 3, description: 'Exactly this many pieces' }) readonly pieces: number;
  @ApiProperty({ example: 0, description: 'Exactly this many of them rests' }) readonly rests: number;
  @ApiProperty({ type: [RhythmSymbolDto], description: 'The pieces, each usable many times' })
  readonly bank: readonly RhythmSymbolDto[];
}

/** T5 · Monte a sequência by ear: the rhythm heard, rebuilt with reusable cards. */
export class RhythmSequenceQuestionDto {
  @ApiProperty({ enum: ['rhythmSequence'] }) readonly kind: 'rhythmSequence';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: SoundDto, description: '4 clicks, then the rhythm' }) readonly heard: SoundDto;
  @ApiProperty({ example: 4 }) readonly places: number;
  @ApiProperty({ enum: RHYTHM_CARDS, isArray: true, description: 'The bank, each card usable many times' })
  readonly cards: readonly RhythmCard[];
  @ApiPropertyOptional() readonly mustHear?: boolean;
  @ApiPropertyOptional() readonly soundRequired?: boolean;
}

/** Every class of this file, for Swagger to document. */
export const RHYTHM_MODELS = [
  ...Object.values(RHYTHM_OPTIONS),
  ...Object.values(RHYTHM_PROMPTS),
  ...Object.values(RHYTHM_SPOT_CARDS),
];
