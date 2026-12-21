/**
 * The pieces the questions are made of (a note, a keyboard, a sound...), shared by the kinds.
 * Each class has the shape of its type in `@clube/games` (contract.check.ts).
 */
import {
  ARROW_WAYS,
  type ArrowWay,
  INSTRUMENTS,
  type Instrument,
  NOISES,
  type Noise,
  SYNTH_WAVES,
  type SynthWave,
  TEXT_ANSWERS,
  type TextAnswer,
} from '@clube/games';
import { type Accidental, type Clef, FIGURES, type Figure, LETTERS, type Letter } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional, getSchemaPath } from '@nestjs/swagger';

export const CLEFS: readonly Clef[] = ['treble', 'bass'];
export const UP_DOWN = ['up', 'down'] as const;

/** `{ $ref }` of a class or of a union registered by name (`question-unions.ts`). */
export const ref = (model: string | (new () => object)) => ({ $ref: getSchemaPath(model) });

/** A note name with its accidental (Fá♯ = F, 1). */
export class NoteNameDto {
  @ApiProperty({ enum: LETTERS })
  readonly letter: Letter;

  @ApiProperty({ enum: [-2, -1, 0, 1, 2], description: '-2 double flat, -1 flat, 0 natural, 1 sharp, 2 double sharp' })
  readonly accidental: Accidental;
}

/** A note at a height: its name and octave (scientific: Dó central = C4). */
export class PitchDto {
  @ApiProperty({ type: NoteNameDto })
  readonly note: NoteNameDto;

  @ApiProperty({ example: 4 })
  readonly octave: number;
}

/** A keyboard on screen. Keys are MIDI numbers (C4 = 60): places on the instrument. */
export class KeyboardDto {
  @ApiProperty({ type: PitchDto, description: 'First (lowest) white key' })
  readonly first: PitchDto;

  @ApiProperty({ example: 7, description: '7 = one octave, 14 = two' })
  readonly whiteKeys: number;

  @ApiProperty({ description: 'Note names written on the white keys' })
  readonly labels: boolean;

  @ApiProperty({ type: [Number], example: [60], description: 'Keys lit before the answer (never the answer)' })
  readonly lit: readonly number[];

  @ApiPropertyOptional({ description: 'T4 v2.0: a small map of the whole keyboard with this stretch marked' })
  readonly minimap?: boolean;

  @ApiPropertyOptional({ example: 60, description: 'T3 v2.0: a white key marked as the reference of register' })
  readonly reference?: number;
}

/** One note or noise inside a sound. */
export class SoundEventDto {
  @ApiProperty({ example: 0, description: 'Seconds from the start of the sound' })
  readonly at: number;

  @ApiProperty({ example: 1, description: 'Seconds it lasts' })
  readonly duration: number;

  @ApiProperty({ example: 0.8, description: 'Force from 0 to 1 (volume)' })
  readonly gain: number;

  @ApiPropertyOptional({ example: 'G4', description: 'A pitched note, to play it' })
  readonly pitch?: string;

  @ApiPropertyOptional({ enum: INSTRUMENTS, description: 'The instrument of the note' })
  readonly instrument?: Instrument;

  @ApiPropertyOptional({ enum: NOISES, description: 'A noise without a note' })
  readonly noise?: Noise;

  @ApiPropertyOptional({ enum: SYNTH_WAVES, description: 'T1 v2.0: a sound the app makes (a tone, or a noise)' })
  readonly synth?: SynthWave;

  @ApiPropertyOptional({ example: -6, description: 'T1 v2.0: level relative to the reference, in dB (0 or less)' })
  readonly levelDb?: number;

  @ApiPropertyOptional({ example: -18, description: 'T1 v2.0: the level it ends on (dB): a sound that grows or fades' })
  readonly endLevelDb?: number;
}

/** What one "Som" button plays. */
export class SoundDto {
  @ApiProperty({ type: [SoundEventDto] })
  readonly events: readonly SoundEventDto[];
}

/** A note on its own small staff (Pares). */
export class PairCardDto {
  @ApiProperty({ type: PitchDto })
  readonly note: PitchDto;

  @ApiPropertyOptional({ enum: CLEFS, description: 'Without it, treble' })
  readonly clefSign?: Clef;
}

/** A card of Ache o erro: a note on a small staff and the name under it, right or wrong. */
export class SpotCardDto {
  @ApiProperty({ type: PitchDto })
  readonly note: PitchDto;

  @ApiProperty({ enum: LETTERS })
  readonly letter: Letter;
}

// ---- the answers of Ouça e responda, one shape each

export class TextOptionDto {
  @ApiProperty({ enum: ['text'] }) readonly kind: 'text';
  @ApiProperty({ enum: TEXT_ANSWERS, description: 'Words on the button' }) readonly value: TextAnswer;
}
export class ArrowOptionDto {
  @ApiProperty({ enum: ['arrow'] }) readonly kind: 'arrow';
  @ApiProperty({ enum: ARROW_WAYS }) readonly value: ArrowWay;
}
export class InstrumentOptionDto {
  @ApiProperty({ enum: ['instrument'] }) readonly kind: 'instrument';
  @ApiProperty({ enum: INSTRUMENTS }) readonly value: Instrument;
}
export class ContourOptionDto {
  @ApiProperty({ enum: ['contour'] }) readonly kind: 'contour';
  @ApiProperty({ type: [Number], example: [0, 2, 1], description: 'Heights of the notes, from 0 (lowest)' })
  readonly value: readonly number[];
}
export class BarsOptionDto {
  @ApiProperty({ enum: ['bars'] }) readonly kind: 'bars';
  @ApiProperty({ type: [Number], description: 'T1 v2.0 (TD): bars as long as the sounds, in seconds' })
  readonly value: readonly number[];
}
export class NamesOptionDto {
  @ApiProperty({ enum: ['names'] }) readonly kind: 'names';
  @ApiProperty({ enum: LETTERS, isArray: true }) readonly value: readonly Letter[];
}
export class StaffOptionDto {
  @ApiProperty({ enum: ['staff'] }) readonly kind: 'staff';
  @ApiProperty({ type: [PitchDto], description: '1 to 4 notes on a small staff' }) readonly value: readonly PitchDto[];
  @ApiPropertyOptional({ enum: CLEFS, description: 'Without it, treble' }) readonly clefSign?: Clef;
}
export class KeyOptionDto {
  @ApiProperty({ enum: ['key'] }) readonly kind: 'key';
  @ApiProperty({ example: 64, description: 'T2 v2.0 (A5): a key of the question keyboard (MIDI)' })
  readonly value: number;
}

/** T5: one figure (or rest) written `count` times; colcheias and semicolcheias side by side share a beam. */
export class RhythmGroupDto {
  @ApiProperty({ enum: FIGURES }) readonly figure: Figure;
  @ApiProperty() readonly rest: boolean;
  @ApiProperty({ example: 2 }) readonly count: number;
}

// T5 (Figuras e pausas)
export class BeatsOptionDto {
  @ApiProperty({ enum: ['beats'] }) readonly kind: 'beats';
  @ApiProperty({ example: 2, description: 'A number of beats' }) readonly value: number;
}
export class FigureOptionDto {
  @ApiProperty({ enum: ['figure'] }) readonly kind: 'figure';
  @ApiProperty({ enum: FIGURES }) readonly value: Figure;
}
export class RhythmLineOptionDto {
  @ApiProperty({ enum: ['rhythm'] }) readonly kind: 'rhythm';
  @ApiProperty({ type: [RhythmGroupDto], description: 'A written line' }) readonly value: readonly RhythmGroupDto[];
}

export const LISTEN_OPTIONS = {
  text: TextOptionDto,
  arrow: ArrowOptionDto,
  instrument: InstrumentOptionDto,
  contour: ContourOptionDto,
  bars: BarsOptionDto,
  names: NamesOptionDto,
  staff: StaffOptionDto,
  key: KeyOptionDto,
  beats: BeatsOptionDto,
  figure: FigureOptionDto,
  rhythm: RhythmLineOptionDto,
} as const;
export type ListenOptionDto = InstanceType<(typeof LISTEN_OPTIONS)[keyof typeof LISTEN_OPTIONS]>;

/** A union of classes told apart by one field, as Swagger reads it. */
export function oneOfBy(propertyName: string, models: Readonly<Record<string, new () => object>>) {
  return {
    oneOf: [...new Set(Object.values(models))].map(ref),
    discriminator: {
      propertyName,
      mapping: Object.fromEntries(Object.entries(models).map(([value, model]) => [value, getSchemaPath(model)])),
    },
  };
}
