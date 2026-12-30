import { KEY_SIGNS, type KeySign, LETTERS, type Letter, PRINTED_SIGNS, type PrintedSign } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { TrailOutcomeDto } from '../../trail/dto/trail-outcome.dto.js';

export class NoteDto {
  @ApiProperty({ enum: LETTERS, example: 'A' })
  letter: string;

  @ApiProperty({ minimum: -2, maximum: 2, example: 0, description: '-1 = flat, 0 = natural, 1 = sharp' })
  accidental: number;
}

export class PitchedNoteDto extends NoteDto {
  @ApiProperty({ example: 4, description: 'Scientific pitch octave: middle C is C4' })
  octave: number;
}

/** T9: one sign of a key signature as written: ♯ or ♭ and its place. */
export class KeySignAnswerDto {
  @ApiProperty({ enum: KEY_SIGNS }) @IsIn(KEY_SIGNS) sign: KeySign;

  @ApiProperty({ minimum: -1, maximum: 9, example: 8, description: 'Steps above the bottom line (line 5 = 8)' })
  @IsInt()
  @Min(-1)
  @Max(9)
  step: number;
}

/** T12: one note written on the staff: its place and its sign. */
export class PlacedNoteDto {
  @ApiProperty({ minimum: -4, maximum: 12, example: 3, description: 'Steps above the bottom line (0)' })
  @IsInt()
  @Min(-4)
  @Max(12)
  step: number;

  @ApiProperty({ enum: PRINTED_SIGNS }) @IsIn(PRINTED_SIGNS) sign: PrintedSign;
}

export class SubmitAnswerDto {
  @ApiProperty({ minimum: 0, maximum: 9, example: 0, description: 'Question being answered, from 0, in order' })
  @IsInt()
  @Min(0)
  @Max(9)
  position: number;

  @ApiPropertyOptional({
    minimum: 0,
    maximum: 3,
    example: 2,
    description: 'Questions with options (staff, name): the option the student chose',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3)
  optionIndex?: number;

  @ApiPropertyOptional({
    type: [Number],
    example: [60, 72],
    description:
      'Keyboard questions (find): the keys tapped, in order (MIDI numbers); keySequence: the key of each note, in order (up to 4, a key may repeat); ' +
      'find with multiSelect (T2 v2.0, R3): the keys selected, up to every key of 15 white keys (25)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(25)
  @IsInt({ each: true })
  @Min(21, { each: true })
  @Max(108, { each: true })
  keys?: number[];

  @ApiPropertyOptional({
    minimum: -4,
    maximum: 12,
    example: 3,
    description: 'Ponha na pauta (place): where the note was left, in steps above the bottom line (0)',
  })
  @IsOptional()
  @IsInt()
  @Min(-4)
  @Max(12)
  step?: number;

  @ApiPropertyOptional({
    enum: PRINTED_SIGNS,
    description: 'T7, Ponha na pauta with signs: the sign chosen for the note (sent with `step`)',
  })
  @IsOptional()
  @IsIn(PRINTED_SIGNS)
  sign?: PrintedSign;

  @ApiPropertyOptional({
    type: [Number],
    example: [2, 0, 1],
    description: 'Pares (pairs): for each card, the position of the name linked to it',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(3)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(2, { each: true })
  pairs?: number[];

  @ApiPropertyOptional({
    enum: LETTERS,
    isArray: true,
    example: ['G', 'A', 'B'],
    description:
      'Monte a sequência (sequence): the names in the order they were put, one for each place (T2 v2.0, V5: the given first name included, up to 5)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(5)
  @IsIn(LETTERS, { each: true })
  names?: Letter[];

  @ApiPropertyOptional({
    type: [Number],
    example: [2, 0, 1],
    description:
      'T1 v2.0, soundSequence: the card (pitchOrder, lengthOrder: each card once) or the arrow (path: by its position in `arrows`, any number of times) put in each place, in order. ' +
      'T5 v2.0, fill: the pieces chosen, by their position in `bank` (exactly `pieces`, any of them many times, any order; T6: one piece when the bar lacks one); rhythmSequence: the card of each place, by its position in `cards`. ' +
      'T8, scaleSequence: the bank item put in each empty place, in order (up to 7 places; a bank of up to 21 items)',
  })
  @IsOptional()
  @IsArray()
  // T6 (Monte o compasso): a bar may lack a single piece; each question checks its own count
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(20, { each: true })
  order?: number[];

  @ApiPropertyOptional({
    type: [Number],
    example: [0, 2],
    description:
      'T1 v2.0, X2: the options chosen together (as many as `choose`, each once), in any order. ' +
      'T9 (AC05): every numbered note the key signature alters, chosen together (one or more, each once)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(5, { each: true })
  optionIndexes?: number[];

  @ApiPropertyOptional({
    type: [Number],
    example: [3, 5, 1],
    description: 'T9 (AC45), Ponha na pauta in a row: the place of each note written, in order',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @IsInt({ each: true })
  @Min(-4, { each: true })
  @Max(12, { each: true })
  steps?: number[];

  @ApiPropertyOptional({
    type: [KeySignAnswerDto],
    description:
      'T9 (AC31–AC36), writing a key signature: the signs written, in order, after the given one; [] confirms an empty key signature',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => KeySignAnswerDto)
  keySigns?: KeySignAnswerDto[];

  @ApiPropertyOptional({
    type: [PlacedNoteDto],
    description: 'T12, Ponha na pauta of a chord: the two notes written above the root, in any order',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(2)
  @ValidateNested({ each: true })
  @Type(() => PlacedNoteDto)
  notes?: PlacedNoteDto[];

  @ApiProperty({ required: false, minimum: 0, example: 2400, description: 'Time to answer, in milliseconds' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3_600_000)
  timeMs?: number;
}

export class AnswerResultDto {
  @ApiProperty({ description: 'True only for ✓; a partial answer (~) does not count as right' })
  isCorrect: boolean;

  @ApiProperty({
    enum: ['correct', 'partial', 'wrong'],
    description:
      '✓, ~ (some of the keys or pairs, half of the names in order or more, the right name in another octave; T1 v2.0, soundSequence: at least one place right; X2: one of the two; ' +
      'T5 v2.0, fill: a length at most 1 beat away, or the right length with the wrong rests; rhythmSequence: at least one place right; ' +
      'T6, fill: a length at most 1 beat away, or the right length with the wrong rests or dotted figures; rhythmSequence (O6): at least half the places right; ' +
      'T7, Caminho das notas and pathSequence: at least half the steps or places right; notePairs: one link; place with signs: the right place with another sign, the letter and sign in another octave, or the same sound under another name) or ✗',
  })
  result: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 5, description: 'Questions with options: the right option' })
  correctIndex?: number;

  @ApiPropertyOptional({
    type: [Number],
    description: 'Keyboard questions: the right keys (a group question: the group to find)',
  })
  correctKeys?: number[];

  @ApiPropertyOptional({ type: [Number], description: 'Ponha na pauta: the right places (2 when any octave will do)' })
  correctSteps?: number[];

  @ApiPropertyOptional({ enum: PRINTED_SIGNS, description: 'T7, Ponha na pauta with signs: the sign to write' })
  correctSign?: PrintedSign;

  @ApiPropertyOptional({ type: [Number], description: 'Pares: for each card, the position of its name' })
  correctPairs?: number[];

  @ApiPropertyOptional({ enum: LETTERS, isArray: true, description: 'Monte a sequência: the names in order' })
  correctNames?: Letter[];

  @ApiPropertyOptional({
    type: [Number],
    description:
      'T1 v2.0, soundSequence: the card or the arrow of each place. T5 v2.0, fill: one right way, the nearest to the answer; rhythmSequence: the card of each place',
  })
  correctOrder?: number[];

  @ApiPropertyOptional({ type: [Number], description: 'T1 v2.0, X2; T9 (AC05): the right options, together' })
  correctIndexes?: number[];

  @ApiPropertyOptional({
    type: [KeySignAnswerDto],
    description: 'T9: the whole key signature, by the convention taught (the given sign included)',
  })
  correctSigns?: KeySignAnswerDto[];

  @ApiPropertyOptional({ type: [PlacedNoteDto], description: 'T12: the notes of the chord to write, from the lowest' })
  correctNotes?: PlacedNoteDto[];

  @ApiProperty({ description: 'True after the last answer: the round is closed' })
  finished: boolean;

  @ApiProperty({ minimum: 0, maximum: 10, description: 'Right answers so far in this round' })
  correctCount: number;

  @ApiProperty({
    type: TrailOutcomeDto,
    required: false,
    description: 'Only after the last answer of a trail round: what the round did in the trail',
  })
  trail?: TrailOutcomeDto;
}
