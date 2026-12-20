import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NoteDto, PitchedNoteDto } from './answer.dto.js';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const INSTRUMENTS = ['piano', 'flute', 'guitar', 'violin', 'voice', 'xylophone'];
const ASKS = [
  // listen
  'singable',
  'whichNoise',
  'whichMusical',
  'onlyNoise',
  'lower',
  'higher',
  'secondPitch',
  'lowest',
  'middleOne',
  'highest',
  'region',
  'whichMiddle',
  'direction',
  'contour',
  'path',
  'shorter',
  'longer',
  'secondLength',
  'shortest',
  'longest',
  'louder',
  'softer',
  'secondForce',
  'dynamicsChange',
  'whichGrew',
  'whichFaded',
  'instrument',
  'whichInstrument',
  'sameInstrument',
  'whatChanged',
  'melodyDirection',
  'whichMelody',
  'staffMelody',
  'staffNote',
  'clefMelody',
  'soundOfStaff',
  'secondToWritten',
  'lastNote',
  'nextNote',
  // T2 v2.0 (T2.7)
  'whichNames',
  'lastName',
  'missingName',
  'lastKey',
  // T1 v2.0
  't1HasPitch',
  't1WhichWithPitch',
  't1WhichWithoutPitch',
  't1OnlyWithPitch',
  't1OnlyWithoutPitch',
  't1Lower',
  't1Higher',
  't1SecondPitch',
  't1Lowest',
  't1Highest',
  't1Middle',
  't1Direction',
  't1PathTwo',
  't1PathThree',
  't1Compare',
  't1PathAll',
  't1Shorter',
  't1Longer',
  't1SecondLength',
  't1CompareLength',
  't1LengthBars',
  't1Shortest',
  't1Longest',
  't1MiddleLength',
  't1Louder',
  't1Softer',
  't1SecondLoudness',
  't1CompareLoudness',
  't1Swell',
  't1WhichInstrument',
  't1SameAsReference',
  't1OtherInstrument',
  't1OtherTimbre',
  't1MadeBy',
  't1WhatChanged',
  't1TwoChanged',
  // staffText (and lower, higher)
  'lineOrSpace',
  'whichLine',
  'whichSpace',
  'whichPlace',
  'noteAt',
  'compare',
  'whichNote',
  'isNote',
  'isG',
  'whichClef',
  'whichLedger',
  'whichOutside',
  'movement',
  'direction',
  'compareSame',
  'keyOrder',
  'clefLine',
  'whichRegister',
  'compareClefs',
  'stemDirection',
  'stemSide',
  'whichStem',
  // keyChoice
  'countBlacks',
  'countNotes',
  'whichKey',
  'isKey',
];
const NOISES = ['claps', 'guiro', 'shaker', 'ocean', 'ratchet', 'snare', 'bassdrum'];
const SYNTH_WAVES = ['sine', 'triangle', 'square', 'sawtooth', 'noise', 'pinkNoise', 'brownNoise'];

/** A keyboard on screen. Keys are MIDI numbers (C4 = 60): places on the instrument. */
export class KeyboardViewDto {
  @ApiProperty({ type: PitchedNoteDto, description: 'First (lowest) white key' })
  first: PitchedNoteDto;

  @ApiProperty({ example: 7, description: 'White keys: 7 = one octave, 15 = two' })
  whiteKeys: number;

  @ApiProperty({ description: 'Note names written on the white keys' })
  labels: boolean;

  @ApiProperty({ type: [Number], example: [64], description: 'Keys lit before the answer (never the answer)' })
  lit: number[];

  @ApiPropertyOptional({
    description:
      'A small map of the whole keyboard with this stretch and the Dó central (the stretch has no Dó central)',
  })
  minimap?: boolean;

  @ApiPropertyOptional({
    example: 67,
    description:
      'T3 v2.0: a white key (MIDI) marked with a dot as the reference of register (Dó central, Sol of the 2nd line, Dó of the 3rd space); never a key asked for',
  })
  reference?: number;
}

export class FindPromptDto {
  @ApiProperty({
    enum: ['group', 'neighbor', 'inside', 'step', 'between', 'note', 'allNotes', 'octave', 'staff', 'staffPair'],
    description:
      'group: any key of a group of black keys; neighbor: the white key next to a group; note: one note; ' +
      'allNotes: every key with that name; octave: the same name as the lit key, higher or lower; ' +
      'staff: the note shown on the staff, in its octave; staffPair: the lower or the higher of two notes; ' +
      'inside: the white key between 2 black keys of a group; step: the white key right after or before a note; ' +
      'between: the note between two others',
  })
  type: string;

  @ApiPropertyOptional({ enum: [2, 3], description: 'group, neighbor, inside: group of 2 or of 3 black keys' })
  size?: number;

  @ApiPropertyOptional({ enum: ['left', 'right'], description: 'neighbor: which side of the group' })
  side?: string;

  @ApiPropertyOptional({
    enum: [1, 2],
    description: 'inside, group of 3 (T2 v2.0): between its 1st and 2nd black keys (1) or its 2nd and 3rd (2)',
  })
  gap?: number;

  @ApiPropertyOptional({ enum: LETTERS, description: 'note, allNotes, octave, step: the note in the question' })
  letter?: string;

  @ApiPropertyOptional({
    enum: ['up', 'down'],
    description: 'octave: higher or lower than the lit key; step: after or before; staffPair: the higher or the lower',
  })
  direction?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'octave (T2 v2.0, R1): "o próximo", the key 7 white keys away; a farther one with the name is wrong',
  })
  nearest?: boolean;

  @ApiPropertyOptional({ enum: LETTERS, description: 'between: the neighbour below' })
  low?: string;

  @ApiPropertyOptional({ enum: LETTERS, description: 'between: the neighbour above' })
  high?: string;

  @ApiPropertyOptional({ type: PitchedNoteDto, description: 'staff: the note to read on the staff' })
  note?: PitchedNoteDto;

  @ApiPropertyOptional({ type: [PitchedNoteDto], description: 'staffPair: the two notes, side by side' })
  notes?: PitchedNoteDto[];

  @ApiPropertyOptional({ enum: ['treble', 'bass'], description: 'staff, staffPair: which clef; treble when missing' })
  clefSign?: string;
}

export class NameStimulusDto {
  @ApiProperty({
    enum: ['key', 'after', 'before', 'between', 'gap'],
    description:
      'key: a lit key; after/before: "what comes after/before"; between: the name between two others; ' +
      'gap: a run of names with one missing',
  })
  type: string;

  @ApiPropertyOptional({ type: KeyboardViewDto, description: 'key: the keyboard with the lit key' })
  keyboard?: KeyboardViewDto;

  @ApiPropertyOptional({ enum: LETTERS, description: 'after, before: the given note' })
  letter?: string;

  @ApiPropertyOptional({ enum: LETTERS, description: 'between: the name before it' })
  low?: string;

  @ApiPropertyOptional({ enum: LETTERS, description: 'between: the name after it' })
  high?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['C', 'D', '', 'F'],
    description: 'gap: the run of names, with an empty string where the gap is',
  })
  sequence?: string[];

  @ApiPropertyOptional({
    example: true,
    description: 'after, before (T2 v2.0): the order of the names going up is said in the question',
  })
  inOrder?: boolean;

  @ApiPropertyOptional({
    enum: ['up', 'down'],
    description: 'between, gap (T2 v2.0): the way the names go, said in the question',
  })
  direction?: string;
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

  @ApiPropertyOptional({
    enum: SYNTH_WAVES,
    description:
      'T1 v2.0: a sound the app makes itself: a tone of this wave at `pitch`, or a noise (noise, pinkNoise, brownNoise)',
  })
  synth?: string;

  @ApiPropertyOptional({
    example: -12,
    description:
      'T1 v2.0: level relative to the comfortable reference, in dB (0 or less; `gain` is the same as a factor). ' +
      'A relative gain, never a sound pressure (dB SPL)',
  })
  levelDb?: number;

  @ApiPropertyOptional({
    example: 0,
    description: 'T1 v2.0: the relative level (dB) the sound ends on, in a straight line in dB: it grows or fades',
  })
  endLevelDb?: number;
}

/** What one "Som" button plays. */
export class SoundDto {
  @ApiProperty({ type: [SoundEventDto] })
  events: SoundEventDto[];
}

/** An answer of Ouça e responda: words, arrows, an instrument, a line drawing, note names or a small staff. */
export class ListenOptionDto {
  @ApiProperty({ enum: ['text', 'arrow', 'instrument', 'contour', 'bars', 'names', 'staff', 'key'] })
  kind: string;

  @ApiPropertyOptional({
    example: 67,
    description: 'key (T2 v2.0, A5): a key of the question keyboard (MIDI number), numbered from the left',
  })
  key?: number;

  @ApiPropertyOptional({ example: 'sound1', description: 'text, arrow, instrument: what the option says' })
  value?: string;

  @ApiPropertyOptional({ type: [Number], example: [0, 2, 1], description: 'contour: note heights from 0' })
  heights?: number[];

  @ApiPropertyOptional({
    type: [Number],
    example: [0.5, 1],
    description: 'bars (T1 v2.0, TD): bars from the same start, as long as the sounds, in the order heard (seconds)',
  })
  lengths?: number[];

  @ApiPropertyOptional({ enum: LETTERS, isArray: true, description: 'names: the melody by note names' })
  letters?: string[];

  @ApiPropertyOptional({ type: [PitchedNoteDto], description: 'staff: 1 to 4 notes on a small staff' })
  notes?: PitchedNoteDto[];

  @ApiPropertyOptional({
    enum: ['treble', 'bass'],
    description: 'staff: the clef of the small staff; treble when missing',
  })
  clefSign?: string;
}

/** A card of Ache o erro. */
export class SpotCardDto {
  @ApiProperty({ type: PitchedNoteDto, description: 'The note on the small staff' })
  note: PitchedNoteDto;

  @ApiProperty({ enum: LETTERS, description: 'The name written under it, right or wrong' })
  letter: string;
}

/** The stem of a note. */
export class StemDto {
  @ApiProperty({ enum: ['up', 'down'], description: 'Which way it goes' })
  direction: string;

  @ApiProperty({ enum: ['left', 'right'], description: 'The side of the note it is on' })
  side: string;
}

/** A card of Ache o erro about stems. */
export class StemCardDto {
  @ApiProperty({ type: PitchedNoteDto, description: 'The note on the small treble staff' })
  note: PitchedNoteDto;

  @ApiProperty({ type: StemDto, description: 'Its stem, right or wrong' })
  stem: StemDto;
}

/** What a Ponha na pauta asks the student to write. */
export class PlacePromptDto {
  @ApiProperty({
    enum: ['note', 'key', 'step', 'otherClef'],
    description:
      'note: a note by its name, in any octave or on one side of the staff; key: the note of the lit key; ' +
      'step: the place right above or below `reference`; otherClef: `reference`, written on the other clef',
  })
  type: string;

  @ApiPropertyOptional({ enum: LETTERS, description: 'note: its name' })
  letter?: string;

  @ApiPropertyOptional({ enum: ['above', 'below'], description: 'note: which side of the staff; either when missing' })
  side?: string;

  @ApiPropertyOptional({
    enum: ['lower', 'higher', 'middleC'],
    description:
      'note (T3 v2.0): a reference of register, one exact place: the lower or the higher of the two with that name, or the Dó central',
  })
  register?: string;

  @ApiPropertyOptional({ enum: ['up', 'down'], description: 'step: right above or right below' })
  direction?: string;

  @ApiPropertyOptional({
    type: PitchedNoteDto,
    description: 'step: a note on the same staff; otherClef: a note on the clef that `clefSign` is not',
  })
  reference?: PitchedNoteDto;

  @ApiPropertyOptional({ type: KeyboardViewDto, description: 'key: the keyboard, with the Dó central on it' })
  keyboard?: KeyboardViewDto;
}

/** A note of Pares, on its own small staff. */
export class PairCardDto {
  @ApiProperty({ type: PitchedNoteDto })
  note: PitchedNoteDto;

  @ApiPropertyOptional({ enum: ['treble', 'bass'], description: 'treble when missing' })
  clefSign?: string;
}

/**
 * One question of a trail round, without its answer. `kind` says which fields are there:
 * staff (note on the staff + 4 options), staffText (1 or 2 notes on a staff + words), name (a lit key or a text + 4 options),
 * find (a keyboard to tap: prompt and number of taps), keyChoice (a keyboard to look at + 2 answers), listen (1 to 3 sounds + options),
 * spot (4 cards with a note and a name, 1 of them wrong: the answer is its optionIndex),
 * stemSpot (4 cards with a note and its stem, 1 of them wrong), sameNote (a note on `clefSign`, treble without it, and 2 staves on the other clef),
 * place (a note to move on the staff: the answer is its step),
 * pairs (3 notes to link to 3 names, or to 3 notes on the other clef: the answer is `pairs`),
 * sequence (3 or 4 notes on a staff and cards with names, 1 more than the notes: the answer is `names`, in order),
 * keySequence (3 or 4 notes on a staff and a keyboard: the answer is `keys`, the key of each note in order; a key may repeat),
 * statement (T1 v2.0, CC: two sentences, by id in `statements`; the answer is the optionIndex of the right one),
 * soundSequence (T1 v2.0, Monte a sequência with sounds: `ask` pitchOrder or lengthOrder puts the cards of `sounds`
 * in order, path puts one of `arrows` on each move of the melody; the answer is `order`, one item for each of the `places`).
 */
export class TrailQuestionDto {
  @ApiProperty({
    enum: [
      'staff',
      'staffText',
      'name',
      'find',
      'keyChoice',
      'listen',
      'spot',
      'stemSpot',
      'sameNote',
      'place',
      'pairs',
      'sequence',
      'keySequence',
      'statement',
      'soundSequence',
    ],
  })
  kind: string;

  @ApiProperty({ example: 0, description: 'Position in the round, from 0' })
  index: number;

  @ApiPropertyOptional({ type: PitchedNoteDto, description: 'staff, sameNote: the note drawn on the staff' })
  note?: PitchedNoteDto;

  @ApiPropertyOptional({ type: [NoteDto], description: 'staff, name: four note names in circle order' })
  options?: NoteDto[];

  @ApiPropertyOptional({
    type: [PitchedNoteDto],
    description:
      'staffText: one note, or two side by side; sequence: the notes to name, in order; keySequence: the notes to play, in order',
  })
  notes?: PitchedNoteDto[];

  @ApiPropertyOptional({
    description: 'staffText: false when no clef is drawn: not taught yet (T3.1), or it is the question (whichClef)',
  })
  clef?: boolean;

  @ApiPropertyOptional({ type: [SpotCardDto], description: 'spot: the 4 cards; which one is wrong is not said' })
  cards?: SpotCardDto[];

  @ApiPropertyOptional({ type: [StemCardDto], description: 'stemSpot: the 4 cards; which one is wrong is not said' })
  stemCards?: StemCardDto[];

  @ApiPropertyOptional({
    type: [PitchedNoteDto],
    description: 'sameNote: the note of each small staff, on the clef the note is not on',
  })
  staves?: PitchedNoteDto[];

  @ApiPropertyOptional({ type: [StemDto], description: 'staffText, whichStem: the stem of each note' })
  stems?: StemDto[];

  @ApiPropertyOptional({
    enum: ['up', 'down'],
    description:
      'staffText, stemSide: the way the stem goes; sequence (T2 v2.0, V5): the way the names go, said in the question',
  })
  direction?: string;

  @ApiPropertyOptional({
    enum: LETTERS,
    description:
      'sequence (T2 v2.0, V5): the first name, given and fixed in the first place; it is not graded. Without a staff, ' +
      '`notes` is empty and `places` says how many names there are (the sounds come after the answer)',
  })
  given?: string;

  @ApiPropertyOptional({
    example: 4,
    description:
      'sequence (T2 v2.0, V5): how many places, the given one included; soundSequence (T1 v2.0): how many places there are to fill (2 or 3)',
  })
  places?: number;

  @ApiPropertyOptional({
    enum: ['treble', 'bass'],
    description:
      'staff, staffText, spot, place, sequence, listen (written): which clef; treble when missing. In compareClefs it is the clef of the first note',
  })
  clefSign?: string;

  @ApiPropertyOptional({
    enum: ['above', 'below'],
    description: 'staff (T4 v2.0): the name asked is of the place right above or below the note shown',
  })
  neighbour?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'staffText (T3 v2.0): nothing sounds, not even after the answer (a staff without a clef)',
  })
  silent?: boolean;

  @ApiPropertyOptional({
    enum: ['lower', 'higher'],
    description:
      'staffText, whichRegister (T3 v2.0): the note asked is the lower or the higher of the two with `letter`',
  })
  register?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'sequence (T3 v2.0): `names` is a bank of the 7 names, each one usable as many times as needed',
  })
  reusable?: boolean;

  @ApiPropertyOptional({ type: PlacePromptDto, description: 'place: what to write' })
  write?: PlacePromptDto;

  @ApiPropertyOptional({ example: 2, description: 'place: where the note starts, in steps above the bottom line (0)' })
  start?: number;

  @ApiPropertyOptional({ example: -4, description: 'place: the lowest step the note goes to' })
  minStep?: number;

  @ApiPropertyOptional({ example: 12, description: 'place: the highest step the note goes to' })
  maxStep?: number;

  @ApiPropertyOptional({ type: [PairCardDto], description: 'pairs: the 3 notes' })
  pairCards?: PairCardDto[];

  @ApiPropertyOptional({
    enum: LETTERS,
    isArray: true,
    description: 'pairs: the 3 names, in another order; sequence: the names to choose from, 1 more than the notes',
  })
  names?: string[];

  @ApiPropertyOptional({
    type: [PairCardDto],
    description: 'pairs: instead of the names, the same 3 notes on the other clef, in another order',
  })
  partners?: PairCardDto[];

  @ApiPropertyOptional({
    type: [String],
    example: ['space2', 'line3', 'space3', 'line4'],
    description:
      'staffText: line, space, line1 to line5, space1 to space4, note1, note2, lower, higher, yes, no, ' +
      'above1, above2, below1, below2 (ledger lines, from the staff), treble, bass, same, up, down, left, right; ' +
      'whichOutside: aboveLine1, aboveSpace1... belowSpace2 (places outside the staff, from it); ' +
      'movement: upUp, upSame, upDown, sameUp, sameDown, downUp, downSame, downDown, and three moves for four notes (upSameDown...); ' +
      'direction: ascending, descending; compareSame: lower, same, higher; keyOrder: note1Left, note1Right; clefLine: line1 to line5; ' +
      'keyChoice: 2, 3, key1, key2, yes, no',
  })
  choices?: string[];

  @ApiPropertyOptional({
    enum: LETTERS,
    description: 'keyChoice, staffText: the note asked for ("Qual delas é o Mi?"); whichClef: the name under the note',
  })
  letter?: string;

  @ApiPropertyOptional({ example: 'line2', description: 'staffText, noteAt: the line or space asked for' })
  place?: string;

  @ApiPropertyOptional({ type: NameStimulusDto, description: 'name: what the question shows' })
  stimulus?: NameStimulusDto;

  @ApiPropertyOptional({
    type: KeyboardViewDto,
    description:
      'find, keySequence: the keyboard to tap; keyChoice: to look at; staffText, keyOrder: the keyboard both options draw, the keys of the two notes lit, low first',
  })
  keyboard?: KeyboardViewDto;

  @ApiPropertyOptional({ type: FindPromptDto, description: 'find: what to tap' })
  prompt?: FindPromptDto;

  @ApiPropertyOptional({ example: 1, description: 'find: taps that answer the question (2 or 3 for "todos os Dós")' })
  taps?: number;

  @ApiPropertyOptional({
    example: true,
    description:
      'find (T3 v2.0): a tap chooses a key without a sound, another tap changes it, and "Pronto" sends the answer; ' +
      'listen (T1 v2.0): an option is chosen first, then sent with "Pronto"',
  })
  confirm?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'find (T2 v2.0): a natural note is asked; a black key tapped is wrong, and the feedback says to look among the white keys',
  })
  naturalOnly?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'find (T2 v2.0): each whole group of black keys has a bigger area to tap above the keyboard, never over a white key',
  })
  groupArea?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'find (T2 v2.0, R3): select every key asked for, unselect freely, and send a selection that is not empty; `taps` is 1 and nothing says how many',
  })
  multiSelect?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'keySequence (T3 v2.0): the keys tapped make no sound before "Pronto"',
  })
  silentTaps?: boolean;

  @ApiPropertyOptional({
    enum: [...ASKS, 'pitchOrder', 'lengthOrder', 'path'],
    description: 'listen, staffText, keyChoice: what the question asks; soundSequence: pitchOrder, lengthOrder or path',
  })
  ask?: string;

  @ApiPropertyOptional({
    type: [SoundDto],
    description:
      'listen: one to three sounds (Som 1, Som 2, Som 3); soundSequence: the sound of each card (pitchOrder, lengthOrder) or the melody (path)',
  })
  sounds?: SoundDto[];

  @ApiPropertyOptional({
    enum: ['up', 'same', 'down'],
    isArray: true,
    description:
      'soundSequence (path): the arrows of the bank, in their order on the screen; each one may go to many places',
  })
  arrows?: string[];

  @ApiPropertyOptional({ type: [ListenOptionDto], description: 'listen: the answers to choose from' })
  answers?: ListenOptionDto[];

  @ApiPropertyOptional({ enum: INSTRUMENTS, description: 'listen, whichInstrument: the instrument asked for' })
  instrument?: string;

  @ApiPropertyOptional({ enum: LETTERS, description: 'listen, T2.7 level 3: the first note of the melody' })
  startLetter?: string;

  @ApiPropertyOptional({
    type: [Number],
    description: 'listen, T2.7: the melody as keys, to light them after a mistake',
  })
  melodyKeys?: number[];

  @ApiPropertyOptional({
    type: [PitchedNoteDto],
    description:
      'listen, T4.8: the staff of the question. soundOfStaff: the melody, not played before the answer; secondToWritten: the written note and the hidden one heard after it. T3 v2.0 lastNote: the melody heard, only its first note shown before the answer',
  })
  written?: PitchedNoteDto[];

  @ApiPropertyOptional({
    example: 1,
    description: 'listen, secondToWritten (T4.8) and lastNote (T3 v2.0): notes of `written` shown before the answer',
  })
  shown?: number;

  @ApiPropertyOptional({
    description:
      'listen, T3 v2.0: the answers open only after the sound has played to its end once, so a sound that did not play is never a mistake of the student',
  })
  mustHear?: boolean;

  @ApiPropertyOptional({
    description: 'listen, T3 v2.0: after any answer, right or wrong, the melody plays again with its notes lit',
  })
  replayAfterAnswer?: boolean;

  @ApiPropertyOptional({
    type: [String],
    example: ['E', 'F', '', 'F'],
    description: 'listen, missingName (T2 v2.0, A3): the names of the melody, the hidden one empty',
  })
  gapNames?: string[];

  @ApiPropertyOptional({
    description:
      'listen, T1 v2.0: the sound must really sound; with the app sound off the answers stay closed (no evidence of listening without sound)',
  })
  soundRequired?: boolean;

  @ApiPropertyOptional({
    description:
      'listen, T1 v2.0: every sound takes the time of the longest one on the screen, so no light or wait tells a length',
  })
  evenTiming?: boolean;

  @ApiPropertyOptional({
    description: 'listen, T1 v2.0 (BR): the first sound is the reference; the answers are the sounds after it',
  })
  reference?: boolean;

  @ApiPropertyOptional({
    minimum: 2,
    maximum: 2,
    description: 'listen, T1 v2.0 (X2): choose exactly this many options and send them as `optionIndexes`',
  })
  choose?: number;

  @ApiPropertyOptional({
    example: 'T1.2',
    description: 'T1 v2.0 (T1.7 levels 2 and 3): the part whose skill this review item takes up again',
  })
  reviewOf?: string;

  @ApiPropertyOptional({
    description: 'listen, T1 v2.0 (O19): a melody kept for transfer, never heard before in the part',
  })
  transfer?: boolean;

  @ApiPropertyOptional({
    type: [String],
    example: ['flute.a', 'flute.b'],
    description:
      'statement (T1 v2.0, CC): the ids of the two sentences of a pair, in their order on the screen (the id never tells the right one)',
  })
  statements?: string[];
}
