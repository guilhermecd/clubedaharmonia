/**
 * What a question asks, when it has several shapes: Ache no instrumento (`FindPrompt`), the
 * Relâmpago without a staff (`NameStimulus`) and Ponha na pauta (`PlacePrompt`).
 */
import {
  type Clef,
  LETTERS,
  type Letter,
  PRINTED_SIGNS,
  type PrintedSign,
  SCALE_MODES,
  type ScaleMode,
} from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { type SymbolContext } from '@clube/games';
import {
  ChordSymbolDto,
  CLEFS,
  KeyStaffDto,
  KeyboardDto,
  MeterScoreDto,
  PitchDto,
  SoundDto,
  UP_DOWN,
  oneOfBy,
  ref,
} from './parts.dto.js';
import { SYMBOL_CONTEXT } from './chord.dto.js';
import { IntervalClassDto } from './interval.dto.js';
import { SpelledNameDto, WrittenNoteDto } from './pitch.dto.js';

// ---- Ache no instrumento

export class GroupPromptDto {
  @ApiProperty({ enum: ['group'], description: '"Toque num grupo de 2 (3) teclas pretas"' }) readonly type: 'group';
  @ApiProperty({ enum: [2, 3] }) readonly size: 2 | 3;
}
export class NeighborPromptDto {
  @ApiProperty({ enum: ['neighbor'], description: '"Toque a branca logo à esquerda do grupo de 2"' })
  readonly type: 'neighbor';
  @ApiProperty({ enum: ['left', 'right'] }) readonly side: 'left' | 'right';
  @ApiProperty({ enum: [2, 3] }) readonly size: 2 | 3;
}
export class InsideTwoPromptDto {
  @ApiProperty({ enum: ['inside'], description: '"Toque a branca entre as 2 pretas"' }) readonly type: 'inside';
  @ApiProperty({ enum: [2] }) readonly size: 2;
}
export class InsideThreePromptDto {
  @ApiProperty({
    enum: ['inside'],
    description: 'T2 v2.0: between the 1st and 2nd (gap 1) or 2nd and 3rd (gap 2) blacks',
  })
  readonly type: 'inside';
  @ApiProperty({ enum: [3] }) readonly size: 3;
  @ApiProperty({ enum: [1, 2] }) readonly gap: 1 | 2;
}
export class StepPromptDto {
  @ApiProperty({ enum: ['step'], description: '"Toque a branca logo depois (antes) do Dó"' }) readonly type: 'step';
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
}
export class BetweenPromptDto {
  @ApiProperty({ enum: ['between'], description: '"Toque a nota que fica entre o Ré e o Fá"' })
  readonly type: 'between';
  @ApiProperty({ enum: LETTERS }) readonly low: Letter;
  @ApiProperty({ enum: LETTERS }) readonly high: Letter;
}
export class NotePromptDto {
  @ApiProperty({ enum: ['note'], description: '"Toque o Mi"' }) readonly type: 'note';
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
}
export class AllNotesPromptDto {
  @ApiProperty({ enum: ['allNotes'], description: '"Toque todos os Dós"' }) readonly type: 'allNotes';
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
}
export class OctavePromptDto {
  @ApiProperty({ enum: ['octave'], description: '"Toque outro Dó, mais agudo"' }) readonly type: 'octave';
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
  @ApiPropertyOptional({ enum: [true], description: 'T2 v2.0 (R1): "o próximo Dó", 7 white keys away' })
  readonly nearest?: true;
}
export class StaffPromptDto {
  @ApiProperty({ enum: ['staff'], description: '"Toque esta nota no teclado"' }) readonly type: 'staff';
  @ApiProperty({ type: PitchDto }) readonly note: PitchDto;
  @ApiPropertyOptional({ enum: CLEFS, description: 'Without it, treble' }) readonly clefSign?: Clef;
}
export class StaffPairPromptDto {
  @ApiProperty({ enum: ['staffPair'], description: '"Toque a mais grave (aguda)"' }) readonly type: 'staffPair';
  @ApiProperty({ type: [PitchDto] }) readonly notes: readonly PitchDto[];
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
  @ApiPropertyOptional({ enum: CLEFS, description: 'Without it, treble' }) readonly clefSign?: Clef;
}

// T7 · Tom e semitom
export class MovePromptDto {
  @ApiProperty({ enum: ['move'], description: '"Toque um semitom (tom) mais agudo (grave)" from the lit key' })
  readonly type: 'move';
  @ApiProperty({ enum: [1, 2], description: '1 semitone, 2 a tone' }) readonly distance: 1 | 2;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
  @ApiPropertyOptional({ type: PitchDto, description: 'The name of the lit key, when told ("a partir do Fá♯")' })
  readonly from?: PitchDto;
}
export class SpelledPromptDto {
  @ApiProperty({ enum: ['spelled'], description: '"Toque o Mi♭" (the lit key, if any, is the natural)' })
  readonly type: 'spelled';
  @ApiProperty({ type: PitchDto }) readonly note: PitchDto;
}
export class CancelPromptDto {
  @ApiProperty({ enum: ['cancel'], description: '"Toque a nota depois do bequadro" (the lit key is this note)' })
  readonly type: 'cancel';
  @ApiProperty({ type: PitchDto }) readonly note: PitchDto;
}
export class PathPromptDto {
  @ApiProperty({ enum: ['path'], description: 'Caminho das notas: one key per step, from the key before' })
  readonly type: 'path';
  @ApiProperty({ type: [Number], example: [2, -1], description: 'Semitones of each step, + going up' })
  readonly steps: readonly number[];
  @ApiPropertyOptional({ type: SpelledNameDto, description: 'T8 (EM26, EM33): the scale the steps come from' })
  readonly scale?: SpelledNameDto;
  @ApiPropertyOptional({ enum: SCALE_MODES, description: 'T11: the mode of the scale; without it, major' })
  readonly mode?: ScaleMode;
}
export class ScalePathPromptDto {
  @ApiProperty({
    enum: ['scalePath'],
    description: 'T8: "Construa Ré maior subindo": one key per place from the last lit key; the steps are not told',
  })
  readonly type: 'scalePath';
  @ApiProperty({ type: SpelledNameDto, description: 'The tonic of the scale' }) readonly scale: SpelledNameDto;
  @ApiPropertyOptional({ enum: SCALE_MODES, description: 'T11: the mode of the scale; without it, major' })
  readonly mode?: ScaleMode;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
}
export class InScalePromptDto {
  @ApiProperty({
    enum: ['inScale'],
    description: 'T8 (EM60): "toque qualquer nota de Dó maior mais aguda, até o Sol": any right key counts',
  })
  readonly type: 'inScale';
  @ApiProperty({ type: SpelledNameDto }) readonly scale: SpelledNameDto;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
  @ApiProperty({ type: PitchDto, description: 'The last note allowed' }) readonly limit: PitchDto;
}
export class MeasurePromptDto {
  @ApiProperty({ enum: ['measure'], description: '"Toque a nota marcada" in whole bars' }) readonly type: 'measure';
  @ApiProperty({ type: MeterScoreDto }) readonly score: MeterScoreDto;
}

/** The two shapes of `inside`, registered as one schema (`question-unions.ts`). */
export const INSIDE_PROMPT = { name: 'InsidePromptDto', models: [InsideTwoPromptDto, InsideThreePromptDto] } as const;

export class KeyStaffPromptDto {
  @ApiProperty({
    enum: ['keyStaff'],
    description: 'T9: "Toque a nota escrita" under a key signature (one or more notes, in order)',
  })
  readonly type: 'keyStaff';
  @ApiProperty({ type: KeyStaffDto }) readonly staff: KeyStaffDto;
}
export class SemitonesPromptDto {
  @ApiProperty({ enum: ['semitones'], description: 'T10: "A partir do Lá, toque 3 semitons abaixo"' })
  readonly type: 'semitones';
  @ApiProperty({ type: PitchDto, description: 'The name of the lit key' }) readonly from: PitchDto;
  @ApiProperty({ example: 3 }) readonly value: number;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
}
export class IntervalPromptDto {
  @ApiProperty({ enum: ['interval'], description: 'T10: "A partir do Mi, toque uma 6ª menor acima"' })
  readonly type: 'interval';
  @ApiProperty({ type: PitchDto, description: 'The name of the lit key' }) readonly from: PitchDto;
  @ApiProperty({ type: IntervalClassDto }) readonly interval: IntervalClassDto;
  @ApiPropertyOptional({ enum: UP_DOWN, description: 'Missing for the perfect unison' })
  readonly direction?: 'up' | 'down';
}
export class HeardPromptDto {
  @ApiProperty({ enum: ['heard'], description: 'T10: "Ouça as duas notas e toque a segunda"' })
  readonly type: 'heard';
  @ApiProperty({ type: PitchDto, description: 'The name of the lit key, the first note heard' })
  readonly from: PitchDto;
  @ApiProperty({ type: SoundDto }) readonly sound: SoundDto;
}
export class ScaleDegreePromptDto {
  @ApiProperty({ enum: ['scaleDegree'], description: 'T11: "Toque o grau 3 de Mi menor", from the lit tonic' })
  readonly type: 'scaleDegree';
  @ApiProperty({ type: SpelledNameDto }) readonly scale: SpelledNameDto;
  @ApiProperty({ enum: SCALE_MODES }) readonly mode: ScaleMode;
  @ApiProperty({ example: 3, description: '8 is the upper tonic' }) readonly degree: number;
}
export class ChordPromptDto {
  @ApiProperty({ enum: ['chord'], description: 'T12: "Monte Dm": the other two keys of the chord' })
  readonly type: 'chord';
  @ApiProperty({ type: ChordSymbolDto }) readonly symbol: ChordSymbolDto;
  @ApiProperty({ type: PitchDto, description: 'The name of the lit key: the root, or the bass of the symbol' })
  readonly from: PitchDto;
  @ApiPropertyOptional({ description: 'TR54: each of the two notes in any octave shown above the bass' })
  readonly anyOctave?: boolean;
  @ApiPropertyOptional(SYMBOL_CONTEXT) readonly context?: SymbolContext;
}
export class HeardChordPromptDto {
  @ApiProperty({ enum: ['heardChord'], description: 'T12 (TR58): the root, then the chord: the other two keys' })
  readonly type: 'heardChord';
  @ApiProperty({ type: PitchDto, description: 'The name of the lit key, the root' }) readonly from: PitchDto;
  @ApiProperty({ type: SoundDto }) readonly sound: SoundDto;
}
export const FIND_PROMPTS = {
  group: GroupPromptDto,
  neighbor: NeighborPromptDto,
  step: StepPromptDto,
  between: BetweenPromptDto,
  note: NotePromptDto,
  allNotes: AllNotesPromptDto,
  octave: OctavePromptDto,
  staff: StaffPromptDto,
  staffPair: StaffPairPromptDto,
  move: MovePromptDto,
  spelled: SpelledPromptDto,
  cancel: CancelPromptDto,
  path: PathPromptDto,
  measure: MeasurePromptDto,
  semitones: SemitonesPromptDto,
  interval: IntervalPromptDto,
  heard: HeardPromptDto,
  scaleDegree: ScaleDegreePromptDto,
  scalePath: ScalePathPromptDto,
  inScale: InScalePromptDto,
  keyStaff: KeyStaffPromptDto,
  chord: ChordPromptDto,
  heardChord: HeardChordPromptDto,
} as const;
export type FindPromptDto =
  InstanceType<(typeof FIND_PROMPTS)[keyof typeof FIND_PROMPTS]> | InsideTwoPromptDto | InsideThreePromptDto;

/** `oneOf` of the prompts, `inside` going to its own union. */
export function findPromptSchema() {
  const { oneOf, discriminator } = oneOfBy('type', FIND_PROMPTS);
  return {
    oneOf: [...oneOf, ref(INSIDE_PROMPT.name)],
    discriminator: { ...discriminator, mapping: { ...discriminator.mapping, inside: ref(INSIDE_PROMPT.name).$ref } },
  };
}

// ---- Relâmpago without a staff

export class KeyStimulusDto {
  @ApiProperty({ enum: ['key'], description: 'A key lights up and sounds: "Que nota é esta?"' }) readonly type: 'key';
  @ApiProperty({ type: KeyboardDto }) readonly keyboard: KeyboardDto;
}
export class NeighbourStimulusDto {
  @ApiProperty({ enum: ['after', 'before'], description: '"Que nota vem depois (antes) do Mi?"' })
  readonly type: 'after' | 'before';
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
  @ApiPropertyOptional({ enum: [true], description: 'T2 v2.0: "na ordem das notas naturais"' }) readonly inOrder?: true;
}
export class BetweenStimulusDto {
  @ApiProperty({ enum: ['between'], description: '"Que nota fica entre o Ré e o Fá?"' }) readonly type: 'between';
  @ApiProperty({ enum: LETTERS }) readonly low: Letter;
  @ApiProperty({ enum: LETTERS }) readonly high: Letter;
  @ApiPropertyOptional({ enum: UP_DOWN, description: 'T2 v2.0: the way, said in the question' })
  readonly direction?: 'up' | 'down';
}
export class GapStimulusDto {
  @ApiProperty({ enum: ['gap'], description: 'A run of names with a gap: "Dó, Ré, __, Fá"' }) readonly type: 'gap';
  @ApiProperty({
    type: 'array',
    items: { type: 'string', enum: [...LETTERS], nullable: true },
    description: 'null is the gap',
  })
  readonly sequence: readonly (Letter | null)[];
  @ApiPropertyOptional({ enum: UP_DOWN }) readonly direction?: 'up' | 'down';
}
export const NAME_STIMULI = {
  key: KeyStimulusDto,
  after: NeighbourStimulusDto,
  before: NeighbourStimulusDto,
  between: BetweenStimulusDto,
  gap: GapStimulusDto,
} as const;
export type NameStimulusDto = InstanceType<(typeof NAME_STIMULI)[keyof typeof NAME_STIMULI]>;

// ---- Ponha na pauta

export class NotePlacePromptDto {
  @ApiProperty({ enum: ['note'], description: '"Ponha o Lá" (any octave on the staff)' }) readonly type: 'note';
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
  @ApiPropertyOptional({ enum: ['above', 'below'], description: '"... em cima (embaixo) da pauta"' })
  readonly side?: 'above' | 'below';
  @ApiPropertyOptional({ enum: ['lower', 'higher', 'middleC'], description: 'T3 v2.0: one exact place' })
  readonly register?: 'lower' | 'higher' | 'middleC';
}
export class KeyPlacePromptDto {
  @ApiProperty({ enum: ['key'], description: '"Ponha a nota desta tecla"' }) readonly type: 'key';
  @ApiProperty({ type: KeyboardDto }) readonly keyboard: KeyboardDto;
}
export class StepPlacePromptDto {
  @ApiProperty({ enum: ['step'], description: '"Ponha a nota logo acima (abaixo) desta"' }) readonly type: 'step';
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
  @ApiProperty({ type: PitchDto }) readonly reference: PitchDto;
}
export class OtherClefPlacePromptDto {
  @ApiProperty({ enum: ['otherClef'], description: '"Escreva esta mesma nota na outra clave"' })
  readonly type: 'otherClef';
  @ApiProperty({ type: PitchDto }) readonly reference: PitchDto;
}
export class SpelledPlacePromptDto {
  @ApiProperty({ enum: ['spelled'], description: 'T7: "Escreva o Lá♭" (the letter and the sign)' })
  readonly type: 'spelled';
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
  @ApiProperty({ enum: PRINTED_SIGNS }) readonly sign: PrintedSign;
}
export class ScaleDegreePlacePromptDto {
  @ApiProperty({ enum: ['scaleDegree'], description: 'T8 (EM40): "Escreva o grau 7 de Sol maior" (place and sign)' })
  readonly type: 'scaleDegree';
  @ApiProperty({ type: SpelledNameDto }) readonly scale: SpelledNameDto;
  @ApiProperty({ example: 7, description: '2 to 7' }) readonly degree: number;
  @ApiPropertyOptional({ enum: SCALE_MODES, description: 'T11: the mode of the scale; without it, major' })
  readonly mode?: ScaleMode;
  @ApiPropertyOptional({ enum: UP_DOWN, description: 'T11: the way the form goes' })
  readonly direction?: 'up' | 'down';
}
export class FixWrittenPlacePromptDto {
  @ApiProperty({ enum: ['fixWritten'], description: 'T8 (EM46): "Corrija o grau 7 de Dó maior" from the wrong note' })
  readonly type: 'fixWritten';
  @ApiProperty({ type: SpelledNameDto }) readonly scale: SpelledNameDto;
  @ApiProperty({ example: 7 }) readonly degree: number;
  @ApiProperty({ type: WrittenNoteDto, description: 'The note as it was written (wrong)' })
  readonly written: WrittenNoteDto;
}
export class RowPlacePromptDto {
  @ApiProperty({ enum: ['row'], description: 'T9 (AC45): "Escreva em ordem": the first given, then each name' })
  readonly type: 'row';
  @ApiProperty({ type: [SpelledNameDto], description: 'The names in order, the given first one included' })
  readonly names: readonly SpelledNameDto[];
}
export class IntervalPlacePromptDto {
  @ApiProperty({ enum: ['interval'], description: 'T10: "A partir do Fá, escreva uma 3ª menor acima"' })
  readonly type: 'interval';
  @ApiProperty({ type: PitchDto, description: 'The fixed note' }) readonly from: PitchDto;
  @ApiProperty({ type: IntervalClassDto }) readonly interval: IntervalClassDto;
  @ApiPropertyOptional({ enum: UP_DOWN, description: 'Missing for the perfect unison' })
  readonly direction?: 'up' | 'down';
  @ApiPropertyOptional({ type: SpelledNameDto, description: 'IN75: the major scale the note belongs to' })
  readonly scale?: SpelledNameDto;
}
export class NumberPlacePromptDto {
  @ApiProperty({ enum: ['number'], description: 'T10 (IN12): "Escreva a 6ª acima, sem alteração"' })
  readonly type: 'number';
  @ApiProperty({ type: PitchDto, description: 'The fixed note' }) readonly from: PitchDto;
  @ApiProperty({ example: 6 }) readonly number: number;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
}
export class ChangePlacePromptDto {
  @ApiProperty({ enum: ['change'], description: 'T10: "Mude a chegada para formar uma 6ª menor"' })
  readonly type: 'change';
  @ApiProperty({ type: PitchDto, description: 'The fixed note' }) readonly from: PitchDto;
  @ApiProperty({ type: PitchDto, description: 'The arrival as it is written at the start' }) readonly to: PitchDto;
  @ApiProperty({ type: IntervalClassDto }) readonly interval: IntervalClassDto;
}
export class InvertPlacePromptDto {
  @ApiProperty({ enum: ['invert'], description: 'T10 (IN54): "Mantenha o Fá e escreva o Dó uma oitava acima"' })
  readonly type: 'invert';
  @ApiProperty({ type: PitchDto, description: 'The fixed note' }) readonly kept: PitchDto;
  @ApiProperty({ type: PitchDto, description: 'The note to write an octave away' }) readonly moved: PitchDto;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
}
export class ChordPlacePromptDto {
  @ApiProperty({
    enum: ['chord'],
    description: 'T12: "Escreva a terça e a quinta": two notes above the root (`context`), sent in `notes`',
  })
  readonly type: 'chord';
  @ApiProperty({ type: ChordSymbolDto }) readonly symbol: ChordSymbolDto;
}
export const PLACE_PROMPTS = {
  note: NotePlacePromptDto,
  key: KeyPlacePromptDto,
  step: StepPlacePromptDto,
  otherClef: OtherClefPlacePromptDto,
  spelled: SpelledPlacePromptDto,
  scaleDegree: ScaleDegreePlacePromptDto,
  fixWritten: FixWrittenPlacePromptDto,
  row: RowPlacePromptDto,
  interval: IntervalPlacePromptDto,
  number: NumberPlacePromptDto,
  change: ChangePlacePromptDto,
  invert: InvertPlacePromptDto,
  chord: ChordPlacePromptDto,
} as const;
export type PlacePromptDto = InstanceType<(typeof PLACE_PROMPTS)[keyof typeof PLACE_PROMPTS]>;
