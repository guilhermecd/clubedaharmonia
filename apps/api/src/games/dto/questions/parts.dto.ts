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
import {
  type Accidental,
  CHORD_MARKS,
  type ChordMark,
  type Clef,
  FIGURES,
  type Figure,
  KEY_SIGNS,
  type KeySign,
  LETTERS,
  type Letter,
  METER_BEATS,
  METER_UNITS,
  type MeterBeats,
  type MeterSign,
  type MeterUnit,
  PRINTED_SIGNS,
  type PrintedSign,
} from '@clube/theory';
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

/** A name as an option shows it: the letter and the sign printed after it ("Lá♭"). */
export class SpelledNameDto {
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
  @ApiProperty({ enum: PRINTED_SIGNS, description: 'The sign printed after the letter: none, ♯, ♭ or ♮' })
  readonly sign: PrintedSign;
}

/** T12: a chord symbol as it is written ("C♯m", "C/E"): the root, the mark of the quality and the bass. */
export class ChordSymbolDto {
  @ApiProperty({ type: SpelledNameDto }) readonly root: SpelledNameDto;
  @ApiProperty({ enum: CHORD_MARKS, description: 'How the quality is written after the letter' })
  readonly mark: ChordMark;
  @ApiPropertyOptional({ type: SpelledNameDto, description: 'After the slash, when it is not the root' })
  readonly bass?: SpelledNameDto;
}

/** A note as it is written on a staff: its place (letter and octave) and the sign printed before it. */
export class WrittenNoteDto {
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
  @ApiProperty({ example: 4, description: 'Octave of the written place (Dó central = 4)' }) readonly octave: number;
  @ApiProperty({ enum: PRINTED_SIGNS, description: 'The sign printed before the note: none, ♯, ♭ or ♮' })
  readonly sign: PrintedSign;
  @ApiPropertyOptional({ description: 'Tied from the note before it: the same sound goes on' })
  readonly tiedFromPrevious?: boolean;
}

/** T9: one sign of a key signature as drawn: ♯ or ♭ and its place (steps above the bottom line). */
export class KeySignSymbolDto {
  @ApiProperty({ enum: KEY_SIGNS }) readonly sign: KeySign;
  @ApiProperty({ example: 8, description: 'Steps above the bottom line (line 5 = 8, the space above = 9)' })
  readonly step: number;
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
  @ApiPropertyOptional({ description: 'T10: seconds it takes on the screen, when longer than its events' })
  readonly length?: number;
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
  @ApiPropertyOptional({ description: 'T6: dotted (half its value more)' }) readonly dotted?: boolean;
}

// T6 (Compasso simples): the pieces of a written bar
const MARKS = ['strong', 'medium', 'weak', 'plain'] as const;

/** A time signature: beats and the figure of one beat (4 = semínima). */
export class TimeSignatureDto {
  @ApiProperty({ enum: METER_BEATS, example: 3 }) readonly beats: MeterBeats;
  @ApiProperty({ enum: METER_UNITS, example: 4, description: '2 mínima, 4 semínima, 8 colcheia' })
  readonly unit: MeterUnit;
}

/** A note or rest of a bar: dotted, tied to the next, on a pitch of the staff. */
export class MeterNoteDto {
  @ApiProperty({ enum: FIGURES }) readonly figure: Figure;
  @ApiProperty() readonly rest: boolean;
  @ApiPropertyOptional({ description: 'The augmentation dot' }) readonly dotted?: boolean;
  @ApiPropertyOptional({ description: 'Tied to the next note' }) readonly tie?: boolean;
  @ApiPropertyOptional({ type: PitchDto, description: 'On a staff: its height' }) readonly pitch?: PitchDto;
  @ApiPropertyOptional({
    enum: PRINTED_SIGNS,
    description: 'T7.6: the sign printed before the note; `pitch` is then only the written place',
  })
  readonly sign?: PrintedSign;
  @ApiPropertyOptional({ type: [PitchDto], description: 'T12: the other notes of a chord struck with it' })
  readonly above?: readonly PitchDto[];
}

/** A written stretch: notes, bar lines, the time signature and what the question points at. */
export class MeterScoreDto {
  @ApiPropertyOptional({ type: TimeSignatureDto }) readonly time?: TimeSignatureDto;
  @ApiPropertyOptional({ enum: ['numbers', 'common', 'cut'], description: 'C or C cortado instead of the numbers' })
  readonly sign?: MeterSign;
  @ApiPropertyOptional({ enum: CLEFS, description: 'A staff with this clef; none: a rhythm line' })
  readonly clef?: Clef;
  @ApiProperty({ type: [MeterNoteDto] }) readonly notes: readonly MeterNoteDto[];
  @ApiProperty({ type: [Number], description: 'A bar line after this many notes' }) readonly bars: readonly number[];
  @ApiProperty({ enum: ['final', 'none'] }) readonly end: 'final' | 'none';
  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'array', items: { type: 'number' } },
    description: 'Colcheias beamed together, by place',
  })
  readonly beams?: readonly (readonly number[])[];
  @ApiPropertyOptional({ description: 'The tied pair asked about, by its first note' }) readonly pair?: number;
  @ApiPropertyOptional({ description: 'A "?" before the note at this place' }) readonly gap?: number;
  @ApiPropertyOptional({
    oneOf: [{ type: 'number' }, { type: 'string', enum: ['end'] }],
    description: 'The bar line asked about',
  })
  readonly markedBar?: number | 'end';
  @ApiPropertyOptional({ type: [Number], description: 'Places marked 1 to 4, after this many notes' })
  readonly slots?: readonly number[];
  @ApiPropertyOptional({ description: 'The rest of a whole bar, in the middle of the bar' })
  readonly fullRest?: boolean;
  @ApiPropertyOptional({ description: 'T7.6: the note asked about, outlined, by its place' })
  readonly marked?: number;
  @ApiPropertyOptional({ type: [KeySignSymbolDto], description: 'T9: the key signature after the clef' })
  readonly key?: readonly KeySignSymbolDto[];
  @ApiPropertyOptional({
    type: 'array',
    items: { allOf: [{ $ref: '#/components/schemas/SpelledNameDto' }], nullable: true },
    description: 'T9 (AC53, AC55): a name written under each note (null: none)',
  })
  readonly labels?: readonly (SpelledNameDto | null)[];
}

/** T9: the numbers under the parts of a staff (AC01, AC03). */
export class KeyRegionsDto {
  @ApiPropertyOptional() readonly clef?: number;
  @ApiPropertyOptional() readonly key?: number;
  @ApiPropertyOptional() readonly time?: number;
  @ApiPropertyOptional() readonly local?: number;
}

/** T9: a staff with its clef, key signature (drawn by the convention) and isolated notes. */
export class KeyStaffDto {
  @ApiProperty({ enum: CLEFS }) readonly clef: Clef;
  @ApiProperty({ type: [KeySignSymbolDto], description: 'Empty: the key signature with no sign' })
  readonly signs: readonly KeySignSymbolDto[];
  @ApiProperty({ type: [WrittenNoteDto] }) readonly notes: readonly WrittenNoteDto[];
  @ApiPropertyOptional({ type: TimeSignatureDto, description: 'AC01: a time signature after the key signature' })
  readonly time?: TimeSignatureDto;
  @ApiPropertyOptional({ description: 'The note outlined, by its place' }) readonly marked?: number;
  @ApiPropertyOptional({ description: 'AC05: each note numbered from 1' }) readonly numbered?: boolean;
  @ApiPropertyOptional({ type: KeyRegionsDto, description: 'AC01, AC03: numbers under the parts of the staff' })
  readonly regions?: KeyRegionsDto;
}

/** Marks of the pulse, each with its weight (or none). */
export class PulseDiagramDto {
  @ApiProperty({ enum: MARKS, isArray: true }) readonly marks: readonly (typeof MARKS)[number][];
  @ApiPropertyOptional({ description: 'Groups of this many marks' }) readonly group?: number;
  @ApiPropertyOptional({ description: 'A bar line between the groups' }) readonly bars?: boolean;
  @ApiPropertyOptional({ description: 'Each group counted from 1' }) readonly numbers?: boolean;
  @ApiPropertyOptional({ type: [Number], description: 'Places marked 1 to 4, after this many marks' })
  readonly slots?: readonly number[];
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

// T6
export class NumberOptionDto {
  @ApiProperty({ enum: ['number'] }) readonly kind: 'number';
  @ApiProperty({ example: 2, description: 'A beat of the bar (1 to 4)' }) readonly value: number;
}
export class PulsesOptionDto {
  @ApiProperty({ enum: ['pulses'] }) readonly kind: 'pulses';
  @ApiProperty({ type: PulseDiagramDto }) readonly value: PulseDiagramDto;
}
export class MeterOptionDto {
  @ApiProperty({ enum: ['meter'] }) readonly kind: 'meter';
  @ApiProperty({ type: TimeSignatureDto }) readonly value: TimeSignatureDto;
}
export class ScoreOptionDto {
  @ApiProperty({ enum: ['score'] }) readonly kind: 'score';
  @ApiProperty({ type: MeterScoreDto }) readonly value: MeterScoreDto;
}

// T7
export class LeapOptionDto {
  @ApiProperty({ enum: ['leap'] }) readonly kind: 'leap';
  @ApiProperty({ enum: ['short', 'long'], description: 'A short or a long way between two dots' })
  readonly value: 'short' | 'long';
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
}

// T8
export class StepsOptionDto {
  @ApiProperty({ enum: ['steps'] }) readonly kind: 'steps';
  @ApiProperty({ type: [Number], example: [2, 2, 1, 2, 2, 2, 1], description: 'A still diagram of steps: 1 ST, 2 T' })
  readonly value: readonly number[];
}
export class KeysOptionDto {
  @ApiProperty({ enum: ['keys'] }) readonly kind: 'keys';
  @ApiProperty({ type: KeyboardDto, description: 'A still keyboard with the keys heard lit' })
  readonly value: KeyboardDto;
}

export class KeyStaffOptionDto {
  @ApiProperty({ enum: ['keyStaff'] }) readonly kind: 'keyStaff';
  @ApiProperty({ type: KeyStaffDto, description: 'T9 (AC59): a staff with a key signature and notes' })
  readonly value: KeyStaffDto;
}
export class KeySignatureOptionDto {
  @ApiProperty({ enum: ['keySignature'] }) readonly kind: 'keySignature';
  @ApiProperty({ type: KeyStaffDto, description: 'T9 (AC60): a key signature alone (its notes are the question’s)' })
  readonly value: KeyStaffDto;
}

export class SemitonesListenOptionDto {
  @ApiProperty({ enum: ['semitones'] }) readonly kind: 'semitones';
  @ApiProperty({ example: 5, description: 'T10: a distance in semitones' }) readonly value: number;
}
export class TimelineOptionDto {
  @ApiProperty({ enum: ['timeline'] }) readonly kind: 'timeline';
  @ApiProperty({ enum: ['sequence', 'together'], description: 'T10 (IN03): two notes in time, drawn' })
  readonly value: 'sequence' | 'together';
}

export class RunOptionDto {
  @ApiProperty({ enum: ['run'] }) readonly kind: 'run';
  @ApiProperty({ type: [PitchDto], description: 'T11: names in a row, in the order heard' })
  readonly value: readonly PitchDto[];
}

export class AttacksOptionDto {
  @ApiProperty({ enum: ['attacks'], description: 'T12: points in time, without names' }) readonly kind: 'attacks';
  @ApiProperty({ type: [Number], example: [0, 2, 4], description: 'How high each point is, 0 the lowest' })
  readonly value: readonly number[];
  @ApiProperty({ description: 'They start in the same instant' }) readonly together: boolean;
}
export class ThirdsOptionDto {
  @ApiProperty({ enum: ['thirds'] }) readonly kind: 'thirds';
  @ApiProperty({ type: [Number], example: [4, 3], description: 'T12: two thirds from the root up, in semitones' })
  readonly value: readonly number[];
}
export class SymbolOptionDto {
  @ApiProperty({ enum: ['symbol'] }) readonly kind: 'symbol';
  @ApiProperty({ type: ChordSymbolDto, description: 'T12: a chord symbol' }) readonly value: ChordSymbolDto;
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
  number: NumberOptionDto,
  pulses: PulsesOptionDto,
  meter: MeterOptionDto,
  score: ScoreOptionDto,
  leap: LeapOptionDto,
  steps: StepsOptionDto,
  keys: KeysOptionDto,
  keyStaff: KeyStaffOptionDto,
  keySignature: KeySignatureOptionDto,
  semitones: SemitonesListenOptionDto,
  timeline: TimelineOptionDto,
  run: RunOptionDto,
  attacks: AttacksOptionDto,
  thirds: ThirdsOptionDto,
  symbol: SymbolOptionDto,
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
