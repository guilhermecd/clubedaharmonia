import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NoteDto, PitchedNoteDto } from './lightning-round.dto.js';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const INSTRUMENTS = ['piano', 'flute', 'guitar', 'violin', 'voice', 'xylophone'];
const NOISES = ['claps', 'guiro', 'shaker', 'ocean', 'ratchet', 'snare', 'bassdrum'];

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
    enum: ['group', 'neighbor', 'note', 'allNotes', 'octave', 'staff'],
    description:
      'group: any key of a group of black keys; neighbor: the white key next to a group; note: one note; ' +
      'allNotes: every key with that name; octave: the same name as the lit key, higher or lower; ' +
      'staff: the note shown on the staff, in its octave',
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

  @ApiPropertyOptional({ type: PitchedNoteDto, description: 'staff: the note to read on the treble staff' })
  note?: PitchedNoteDto;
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

/** One note or noise inside a sound of Ouça e responda. */
export class SoundEventDto {
  @ApiProperty({ example: 0, description: 'Seconds from the start of the sound' })
  at: number;

  @ApiProperty({ example: 1, description: 'Seconds it lasts' })
  duration: number;

  @ApiProperty({ example: 0.8, description: 'Force from 0 to 1 (volume)' })
  gain: number;

  @ApiPropertyOptional({ example: 'G4', description: 'A pitched note, only to play it' })
  pitch?: string;

  @ApiPropertyOptional({ enum: INSTRUMENTS, description: 'The instrument of the note' })
  instrument?: string;

  @ApiPropertyOptional({ enum: NOISES, description: 'A noise without a note' })
  noise?: string;
}

/** What one "Som" button plays. */
export class SoundDto {
  @ApiProperty({ type: [SoundEventDto] })
  events: SoundEventDto[];
}

/** An answer of Ouça e responda: words, an instrument, a line drawing, note names or a small staff. */
export class ListenOptionDto {
  @ApiProperty({ enum: ['text', 'instrument', 'contour', 'names', 'staff'] })
  kind: string;

  @ApiPropertyOptional({ example: 'sound1', description: 'text, instrument: what the option says' })
  value?: string;

  @ApiPropertyOptional({ type: [Number], example: [0, 2, 1], description: 'contour: note heights from 0' })
  heights?: number[];

  @ApiPropertyOptional({ enum: LETTERS, isArray: true, description: 'names: the melody by note names' })
  letters?: string[];

  @ApiPropertyOptional({ type: [PitchedNoteDto], description: 'staff: 1 to 4 notes on a small treble staff' })
  notes?: PitchedNoteDto[];
}

/**
 * One question of a trail round, without its answer. `kind` says which fields are there:
 * staff (note on the treble staff + 4 options), staffText (1 or 2 notes on a staff + words), name (a lit key or a text + 4 options),
 * find (a keyboard to tap: prompt and number of taps), listen (1 to 3 sounds + options).
 */
export class TrailQuestionDto {
  @ApiProperty({ enum: ['staff', 'staffText', 'name', 'find', 'listen'] })
  kind: string;

  @ApiProperty({ example: 0, description: 'Position in the round, from 0' })
  index: number;

  @ApiPropertyOptional({ type: PitchedNoteDto, description: 'staff: the note drawn on the staff' })
  note?: PitchedNoteDto;

  @ApiPropertyOptional({ type: [NoteDto], description: 'staff, name: four note names in circle order' })
  options?: NoteDto[];

  @ApiPropertyOptional({ type: [PitchedNoteDto], description: 'staffText: one note, or two side by side' })
  notes?: PitchedNoteDto[];

  @ApiPropertyOptional({ description: 'staffText: false while the clef was not taught (T3.1)' })
  clef?: boolean;

  @ApiPropertyOptional({
    type: [String],
    example: ['space2', 'line3', 'space3', 'line4'],
    description: 'staffText: line, space, line1 to line5, space1 to space4, note1, note2, yes, no',
  })
  choices?: string[];

  @ApiPropertyOptional({ type: NameStimulusDto, description: 'name: what the question shows' })
  stimulus?: NameStimulusDto;

  @ApiPropertyOptional({ type: KeyboardViewDto, description: 'find: the keyboard to tap' })
  keyboard?: KeyboardViewDto;

  @ApiPropertyOptional({ type: FindPromptDto, description: 'find: what to tap' })
  prompt?: FindPromptDto;

  @ApiPropertyOptional({ example: 1, description: 'find: taps that answer the question (2 for "todos os Dós")' })
  taps?: number;

  @ApiPropertyOptional({
    enum: [
      'singable',
      'higher',
      'lower',
      'highest',
      'region',
      'direction',
      'contour',
      'longer',
      'longest',
      'louder',
      'dynamicsChange',
      'instrument',
      'whatChanged',
      'melodyDirection',
      'whichMelody',
      'staffMelody',
      'staffNote',
      'lineOrSpace',
      'whichLine',
      'whichPlace',
      'isG',
    ],
    description: 'listen, staffText: what the question asks',
  })
  ask?: string;

  @ApiPropertyOptional({ type: [SoundDto], description: 'listen: one to three sounds (Som 1, Som 2, Som 3)' })
  sounds?: SoundDto[];

  @ApiPropertyOptional({ type: [ListenOptionDto], description: 'listen: the answers to choose from' })
  answers?: ListenOptionDto[];

  @ApiPropertyOptional({ enum: LETTERS, description: 'listen, T2.7 level 3: the first note of the melody' })
  startLetter?: string;

  @ApiPropertyOptional({
    type: [Number],
    description: 'listen, T2.7: the melody as keys, to light them after a mistake',
  })
  melodyKeys?: number[];
}
