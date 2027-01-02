import type { PrintedSign } from '@clube/theory';
import type { StaffCase } from './staff-page';

/** Places a note can be in: up to 2 ledger lines below and above, and the space after them. */
export const LOWEST = -5;
export const HIGHEST = 13;
const every = Array.from({ length: HIGHEST - LOWEST + 1 }, (_, i) => [LOWEST + i]);
const above = every.filter(([step]) => step! >= 0);
const below = every.filter(([step]) => step! <= 8);
/** Monte a sequência: 4 notes over, under and across the staff; the 1st is the one found cut (Dó, Lá, Si, Ré). */
const sequences = [
  [10, 8, 9, 11],
  [13, 12, 11, 10],
  [-5, -4, -3, -2],
  [LOWEST, 4, 6, HIGHEST],
];
/** "pedida" and "tocada": the lowest and the highest, each next to one on the staff. */
const pairs = [
  [LOWEST, 4],
  [4, HIGHEST],
  [LOWEST, HIGHEST],
];
/** Hastes: Dó3 to Lá4 on the treble clef; a stem going the wrong way is only drawn on the notes inside the staff. */
const stemUp = every.filter(([step]) => step! >= -2 && step! <= 8);
const stemDown = every.filter(([step]) => step! >= 0 && step! <= 10);
/** T10: two notes of one attack, at most an octave apart: at the ends, in the middle, and a 2nd side by side. */
const chords = [
  [LOWEST, LOWEST + 7],
  [HIGHEST - 7, HIGHEST],
  [2, 3],
  [LOWEST, LOWEST + 1],
];
/** T9: the two sharps and the two flats taught, and signs on the outer spaces (the builder moves them from -1 to 9). */
const sharps = [
  { sign: 'sharp', step: 8 },
  { sign: 'sharp', step: 5 },
] as const;
const flats = [
  { sign: 'flat', step: 4 },
  { sign: 'flat', step: 7 },
] as const;
const outer = [
  { sign: 'flat', step: 9 },
  { sign: 'sharp', step: -1 },
  { sign: 'sharp', step: 9 },
] as const;
export const STAFF_CASES: StaffCase[] = [
  { name: 'card', width: 328, staves: [...every, ...sequences] },
  { name: 'card with words', width: 328, labels: true, staves: pairs },
  { name: 'card always tall', width: 328, tall: true, staves: every },
  { name: 'card with room below', width: 328, tall: 'below', staves: below },
  { name: 'card on a computer', width: 480, staves: [[LOWEST], [HIGHEST], ...sequences] },
  { name: 'answer', width: 160, option: true, staves: every },
  { name: 'small answer', width: 130, option: true, oneNote: true, staves: every },
  { name: 'small answer always tall', width: 130, option: true, oneNote: true, tall: true, staves: every },
  { name: 'small answer with room above', width: 130, option: true, oneNote: true, tall: 'above', staves: above },
  { name: 'small answer with room below', width: 130, option: true, oneNote: true, tall: 'below', staves: below },
  { name: 'card, stem up', width: 328, stem: 'up', staves: stemUp },
  { name: 'card, stem down', width: 328, stem: 'down', staves: stemDown },
  { name: 'small answer, stem up', width: 130, option: true, oneNote: true, stem: 'up', staves: stemUp },
  { name: 'small answer, stem down', width: 130, option: true, oneNote: true, stem: 'down', staves: stemDown },
  { name: 'card with two sharps', width: 328, keySigns: [...sharps], staves: [[], ...pairs, ...sequences] },
  { name: 'card with two flats', width: 328, keySigns: [...flats], staves: [[], ...pairs] },
  { name: 'card with signs out of the staff', width: 328, keySigns: [...outer], staves: [[], [4]] },
  { name: 'card with notes together', width: 328, together: true, staves: chords },
  { name: 'answer with notes together', width: 160, option: true, together: true, staves: chords },
  { name: 'key signature only', width: 220, compact: true, keySigns: [...outer], staves: [[]] },
  {
    name: 'answer with a key signature',
    width: 160,
    option: true,
    keySigns: [...sharps],
    staves: [[], [LOWEST], [HIGHEST]],
  },
];

export const SIGNS = ['sharp', 'flat', 'natural'] as const satisfies readonly PrintedSign[];
/** Where a sign may go past the staff: under it and over it, as far as 2 ledger lines. */
export const OUTER = every.filter(([step]) => step! < 0 || step! > 8);
/** Three notes of one chord, at each end. */
export const OUTER_CHORDS = [
  [-4, -2, 0],
  [8, 10, 12],
];
/** A ♯, ♭ or ♮ is taller than a head: the staff shows all of it, in every size and with every room. */
export const SIGN_CASES: StaffCase[] = SIGNS.flatMap((sign) => [
  { name: `card, ${sign}`, width: 328, sign, staves: OUTER },
  { name: `card with words, ${sign}`, width: 328, labels: true, sign, staves: OUTER },
  { name: `card always tall, ${sign}`, width: 328, tall: true, sign, staves: OUTER },
  { name: `card, chord, ${sign}`, width: 328, together: true, sign, staves: OUTER_CHORDS },
  { name: `answer, ${sign}`, width: 160, option: true, sign, staves: OUTER },
  { name: `answer, chord, ${sign}`, width: 160, option: true, together: true, sign, staves: OUTER_CHORDS },
]);
/** A few of them on photos too: the numbers above say the same, and take far less time. */
export const SIGN_PHOTOS: StaffCase[] = SIGNS.flatMap((sign) => [
  { name: `card, ${sign}`, width: 328, sign, staves: [[-4], [9], [12]] },
  { name: `card always tall, chord, ${sign}`, width: 328, tall: true, together: true, sign, staves: OUTER_CHORDS },
  { name: `answer, ${sign}`, width: 160, option: true, sign, staves: [[-4], [10]] },
]);

/** From one step to another, both ends in. */
const steps = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** On the treble clef: Si2, the lowest bass of the Laboratório, and Dó7, its highest note: 5 ledger lines each. */
const SI_2 = -10;
const DO_7 = 19;
/** The options of the Laboratório, on the treble clef only. 286px: inside the card of a 360px phone. */
export const LAB_CASES: StaffCase[] = [
  {
    name: 'row of the Teclado',
    width: 286,
    row: true,
    bare: true,
    room: { above: 0, below: 1, textLines: 1 },
    staves: [[], [-2], [-2, -1, 0, 1, 2, 5], steps(-2, 3)],
  },
  {
    name: 'row of 8, degrees over names',
    width: 286,
    row: true,
    bare: true,
    room: { above: 5, below: 1, textLines: 2 },
    staves: [steps(-2, 5), steps(DO_7 - 7, DO_7)],
  },
  {
    name: 'row of 8 with sharps',
    width: 286,
    row: true,
    bare: true,
    sign: 'sharp',
    room: { above: 2, below: 1, textLines: 2 },
    staves: [steps(-2, 5), steps(6, 13)],
  },
  {
    name: 'row of 8 on a computer',
    width: 580,
    row: true,
    bare: true,
    sign: 'sharp',
    room: { above: 5, below: 1, textLines: 2 },
    staves: [steps(-2, 5)],
  },
  ...(['sharp', 'flat'] as const).map((sign): StaffCase => ({
    name: `row of the Escalas, ${sign}`,
    width: 302,
    row: true,
    between: true,
    bare: true,
    sign,
    room: { above: 1, below: 1, textLines: 2, between: true },
    staves: [steps(-2, 5), steps(4, 11)],
  })),
  ...(['sharp', 'flat'] as const).flatMap((sign): StaffCase[] => [
    {
      name: `two notes of the Intervalos up to the octave, ${sign}`,
      width: 115,
      narrow: true,
      bare: true,
      sign,
      room: { above: 1, below: 1, textLines: 0 },
      staves: [
        [-2, -2],
        [4, 11],
      ],
    },
    {
      name: `two notes of the Intervalos past the octave, ${sign}`,
      width: 115,
      narrow: true,
      bare: true,
      sign,
      room: { above: 5, below: 1, textLines: 0 },
      staves: [
        [-2, 6],
        [4, 18],
      ],
    },
  ]),
  {
    name: 'chord of 8',
    width: 150,
    bare: true,
    together: true,
    room: { above: 5, below: 5, textLines: 0 },
    staves: [[-2, 0, 2, 4, 6, 8, 10, 12], steps(0, 7), [SI_2, 0, 2, 4, 6, 8, 10, DO_7]],
  },
];
