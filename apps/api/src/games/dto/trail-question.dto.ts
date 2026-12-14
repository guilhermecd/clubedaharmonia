import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NoteDto, PitchedNoteDto } from './lightning-round.dto.js';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** A keyboard on screen. Keys are MIDI numbers (C4 = 60): places on the instrument. */
export class KeyboardViewDto {
  @ApiProperty({ type: PitchedNoteDto, description: 'First (lowest) white key' })
  first: PitchedNoteDto;

  @ApiProperty({ example: 7, description: 'White keys: 7 = one octave, 14 = two' })
  whiteKeys: number;

  @ApiProperty({ description: 'Note names written on the white keys' })
  labels: boolean;

  @ApiProperty({ type: [Number], example: [64], description: 'Keys lit before the answer (never the answer)' })
  lit: number[];
}

export class FindPromptDto {
  @ApiProperty({
    enum: ['group', 'neighbor', 'note', 'allNotes', 'octave'],
    description:
      'group: any key of a group of black keys; neighbor: the white key next to a group; note: one note; ' +
      'allNotes: every key with that name; octave: the same name as the lit key, higher or lower',
  })
  type: string;

  @ApiPropertyOptional({ enum: [2, 3], description: 'group, neighbor: group of 2 or of 3 black keys' })
  size?: number;

  @ApiPropertyOptional({ enum: ['left', 'right'], description: 'neighbor: which side of the group' })
  side?: string;

  @ApiPropertyOptional({ enum: LETTERS, description: 'note, allNotes, octave: the note asked for' })
  letter?: string;

  @ApiPropertyOptional({ enum: ['up', 'down'], description: 'octave: higher or lower than the lit key' })
  direction?: string;
}

export class NameStimulusDto {
  @ApiProperty({
    enum: ['key', 'after', 'before', 'gap'],
    description: 'key: a lit key; after/before: "what comes after/before"; gap: a run of names with one missing',
  })
  type: string;

  @ApiPropertyOptional({ type: KeyboardViewDto, description: 'key: the keyboard with the lit key' })
  keyboard?: KeyboardViewDto;

  @ApiPropertyOptional({ enum: LETTERS, description: 'after, before: the given note' })
  letter?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['C', 'D', '', 'F'],
    description: 'gap: the run of names, with an empty string where the gap is',
  })
  sequence?: string[];
}

/**
 * One question of a trail round, without its answer. `kind` says which fields are there:
 * staff (note on the treble staff + 4 options), name (a lit key or a text + 4 options),
 * find (a keyboard to tap: prompt and number of taps).
 */
export class TrailQuestionDto {
  @ApiProperty({ enum: ['staff', 'name', 'find'] })
  kind: string;

  @ApiProperty({ example: 0, description: 'Position in the round, from 0' })
  index: number;

  @ApiPropertyOptional({ type: PitchedNoteDto, description: 'staff: the note drawn on the staff' })
  note?: PitchedNoteDto;

  @ApiPropertyOptional({ type: [NoteDto], description: 'staff, name: four note names in circle order' })
  options?: NoteDto[];

  @ApiPropertyOptional({ type: NameStimulusDto, description: 'name: what the question shows' })
  stimulus?: NameStimulusDto;

  @ApiPropertyOptional({ type: KeyboardViewDto, description: 'find: the keyboard to tap' })
  keyboard?: KeyboardViewDto;

  @ApiPropertyOptional({ type: FindPromptDto, description: 'find: what to tap' })
  prompt?: FindPromptDto;

  @ApiPropertyOptional({ example: 1, description: 'find: taps that answer the question (2 for "todos os Dós")' })
  taps?: number;
}
