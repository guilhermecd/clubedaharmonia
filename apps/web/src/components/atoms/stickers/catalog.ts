import type { StageId } from '@clube/games';
import type { Letter, Piece } from './art';
import { keyCenter } from './art';
import { GLYPHS, type GlyphName } from './glyphs';

/**
 * The sticker catalog of "Meu álbum musical" (Fase 9.2): for each stage its silhouette, its symbol
 * (the stage's special sticker) and a drawing for each part, about what the part teaches. All
 * declarative, in the 100×100 box of `Piece`. A new stage adds its entry here; the frames, the
 * colors (`--cor-figurinha-t<n>-*`) and the album need no change. A part without a drawing shows
 * the stage's symbol; a stage without an entry shows its code.
 */
export interface StageStickers {
  shape: Shape;
  symbol: readonly Piece[];
  parts: Readonly<Record<number, readonly Piece[]>>;
}

/** The silhouettes of the part stickers: one per stage, so neighbouring pages look different. */
export type Shape = 'scallop' | 'rounded' | 'ticket' | 'hexagon' | 'flower' | 'octagon' | 'shield' | 'circle';

// ---- Drawing helpers --------------------------------------------------------------------------

/** A Bravura glyph's width in the box, at a staff space. */
const glyphWidth = (name: GlyphName, space: number) => ((GLYPHS[name].box[2] - GLYPHS[name].box[0]) * space) / 250;

const glyph = (name: GlyphName, x: number, y: number, space: number, accent = false): Piece => ({
  type: 'glyph',
  name,
  x,
  y,
  space,
  accent,
});

interface Staff {
  x: number;
  y: number;
  width: number;
  space: number;
}

const staff = (x: number, y: number, width: number, space: number): Staff => ({ x, y, width, space });
const lines = (st: Staff): Piece => ({ type: 'staff', ...st });

/** The height of a position on a staff: 0 the bottom line, 1 the space above it, 8 the top line. */
const at = (st: Staff, position: number) => st.y + (4 - position / 2) * st.space;

/** A treble clef on its G line (position 2); a bass clef on its F line (position 6). */
const clef = (st: Staff, kind: 'gClef' | 'fClef', dx = 2): Piece =>
  glyph(kind, st.x + dx, at(st, kind === 'gClef' ? 2 : 6), st.space);

/** A notehead on a staff, with its ledger lines below or above the five lines. */
function head(st: Staff, x: number, position: number, accent = false, name: GlyphName = 'noteheadBlack'): Piece[] {
  const w = glyphWidth(name, st.space);
  const ledgers: number[] = [];
  for (let p = -2; p >= position; p -= 2) ledgers.push(p);
  for (let p = 10; p <= position; p += 2) ledgers.push(p);
  return [
    ...ledgers.map((p): Piece => ({
      type: 'stroke',
      d: `M${x - st.space * 0.4} ${at(st, p)}h${w + st.space * 0.8}`,
      stroke: Math.max(1.2, st.space / 7),
    })),
    glyph(name, x, at(st, position), st.space, accent),
  ];
}

/** An accidental before a note, on the note's line or space. */
const sign = (st: Staff, name: 'sharp' | 'flat' | 'natural', x: number, position: number): Piece =>
  glyph(name, x, at(st, position), st.space);

/** A barline across a staff. */
const bar = (st: Staff, x: number, stroke = 1.6): Piece => ({
  type: 'stroke',
  d: `M${x} ${st.y}V${st.y + 4 * st.space}`,
  stroke,
});

/** A time signature: the top digit on the 4th line, the bottom one on the 2nd. */
const meter = (st: Staff, x: number, top: 2 | 3 | 4, bottom: 4): Piece[] => [
  glyph(`timeSig${top}`, x, at(st, 6), st.space),
  glyph(`timeSig${bottom}`, x, at(st, 2), st.space),
];

/** A four-pointed sparkle. */
const sparkle = (cx: number, cy: number, r: number, accent = true): Piece => ({
  type: 'fill',
  d: `M${cx} ${cy - r}Q${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy}Q${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r}Q${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy}Q${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r}Z`,
  accent,
});

/** An arc over two points, for a step between keys ("tom", "semitom"). */
const hop = (x1: number, x2: number, y: number, rise: number, accent = false): Piece => ({
  type: 'stroke',
  d: `M${x1} ${y}Q${(x1 + x2) / 2} ${y - rise * 2} ${x2} ${y}`,
  stroke: 3,
  accent,
});

/** A small arrow head at (x, y), pointing down, up, left or right. */
const head3 = (x: number, y: number, to: 'down' | 'up' | 'left' | 'right', size = 5): Piece => {
  const d = {
    down: `M${x - size} ${y - size}L${x} ${y}L${x + size} ${y - size}`,
    up: `M${x - size} ${y + size}L${x} ${y}L${x + size} ${y + size}`,
    left: `M${x + size} ${y - size}L${x} ${y}L${x + size} ${y + size}`,
    right: `M${x - size} ${y - size}L${x} ${y}L${x - size} ${y + size}`,
  }[to];
  return { type: 'stroke', d, stroke: 3 };
};

const keys = (
  x: number,
  y: number,
  width: number,
  height: number,
  whites: number,
  lit: readonly (number | `b${number}`)[] = [],
  first: Letter = 'C',
): Extract<Piece, { type: 'keys' }> => ({ type: 'keys', x, y, width, height, whites, lit, first });

const wave = (x: number, y: number, width: number, amp: number, cycles: number, stroke = 4, accent = false): Piece => ({
  type: 'wave',
  x,
  y,
  width,
  amp,
  cycles,
  stroke,
  accent,
});

/** A review part: the stage's symbol a little smaller, under three sparkles. */
const review = (symbol: readonly Piece[]): Piece[] => [
  { type: 'group', transform: 'translate(12 18) scale(0.76)', pieces: symbol },
  sparkle(18, 14, 7),
  sparkle(50, 8, 8),
  sparkle(82, 14, 7),
];

/** A quarter note with its stem up, on a line at y (no staff). */
const quarter = (x: number, y: number, space: number, accent = false) => glyph('noteQuarterUp', x, y, space, accent);

/** Two eighth notes under one beam, heads at y. */
function beamed(x1: number, x2: number, y: number, space: number): Piece[] {
  const w = glyphWidth('noteheadBlack', space);
  const top = y - space * 3.4;
  const stem = Math.max(1.4, space / 6);
  return [
    glyph('noteheadBlack', x1, y, space),
    glyph('noteheadBlack', x2, y, space),
    { type: 'stroke', d: `M${x1 + w - stem / 2} ${y - 1}V${top}M${x2 + w - stem / 2} ${y - 1}V${top}`, stroke: stem },
    { type: 'fill', d: `M${x1 + w - stem} ${top}H${x2 + w}V${top + space * 0.5}H${x1 + w - stem}Z` },
  ];
}

// ---- The stages -------------------------------------------------------------------------------

const T1_SYMBOL: Piece[] = [wave(10, 50, 80, 16, 2, 7)];
const T2_SYMBOL: Piece[] = [keys(10, 24, 80, 54, 7)];
const T3_STAFF = staff(10, 30, 80, 10);
const T3_SYMBOL: Piece[] = [lines(T3_STAFF), clef(T3_STAFF, 'gClef', 22)];
const T4_STAFF = staff(10, 30, 80, 10);
const T4_SYMBOL: Piece[] = [lines(T4_STAFF), clef(T4_STAFF, 'fClef', 22)];
const T5_SYMBOL: Piece[] = [glyph('noteEighthUp', 36, 82, 15)];
const T6_SYMBOL: Piece[] = [glyph('timeSig3', 37, 34, 16), glyph('timeSig4', 36, 68, 16)];
const T7_SYMBOL: Piece[] = [glyph('sharp', 40, 52, 19)];
/** T8: Dó maior on the treble staff, from Dó to Dó, its two tonics in the accent color. */
const T8_STAFF = staff(4, 38, 92, 6);
const T8_SYMBOL: Piece[] = [
  lines(T8_STAFF),
  clef(T8_STAFF, 'gClef'),
  ...[-2, -1, 0, 1, 2, 3, 4, 5].flatMap((position, i) => head(T8_STAFF, 24 + i * 8.6, position, i === 0 || i === 7)),
];

/** T10: two notes on a staff and the way from one to the other. */
const T10_STAFF = staff(10, 42, 80, 9);
const T10_SYMBOL: Piece[] = [
  lines(T10_STAFF),
  ...head(T10_STAFF, 20, 1, true),
  ...head(T10_STAFF, 66, 5, true),
  hop(27, 73, 36, 11),
];

/** T11: Mi Fá Sol♯ Lá, the end of Lá menor harmônica, with its raised degree in the accent color. */
const T11_STAFF = staff(8, 34, 84, 9);
const T11_SYMBOL: Piece[] = [
  lines(T11_STAFF),
  ...head(T11_STAFF, 14, 0),
  ...head(T11_STAFF, 32, 1),
  sign(T11_STAFF, 'sharp', 47, 2),
  ...head(T11_STAFF, 58, 2, true),
  ...head(T11_STAFF, 77, 3),
];

/** T12: Dó Mi Sol, one over the other on the treble staff, the root in the accent color. */
const T12_STAFF = staff(12, 24, 76, 11);
const T12_SYMBOL: Piece[] = [
  lines(T12_STAFF),
  clef(T12_STAFF, 'gClef'),
  ...[-2, 0, 2].flatMap((position) => head(T12_STAFF, 56, position, position === -2, 'noteheadWhole')),
];

/** T12: a triad on the keys from Dó, and an arc from its root to the note that tells its quality. */
function triadOnKeys(lit: readonly (number | `b${number}`)[], told: number | `b${number}`): Piece[] {
  const board = keys(10, 40, 80, 48, 7, lit);
  return [board, hop(keyCenter(board, 0), keyCenter(board, told), 34, 11, true)];
}

/** T8: eight noteheads in a row of steps, going up or down; the two tonics in the accent color. */
const scaleStairs = (direction: 'up' | 'down'): Piece[] =>
  Array.from({ length: 8 }, (_, i) =>
    glyph('noteheadBlack', 8 + i * 11, direction === 'up' ? 82 - i * 8 : 26 + i * 8, 8, i === 0 || i === 7),
  );

/** T8, T11: the steps of a scale as a staircase, a tone twice as high as a semitone (accent). */
function staircase(steps: readonly number[]): Piece[] {
  const run = 10;
  const unit = 4.5;
  let x = 10;
  let y = 84;
  let d = `M${x} ${y}`;
  const semitones: Piece[] = [];
  for (const step of steps) {
    x += run;
    d += `H${x}`;
    if (step === 1) semitones.push({ type: 'stroke', d: `M${x} ${y}V${y - unit}`, stroke: 5, accent: true });
    y -= step * unit;
    d += `V${y}`;
  }
  d += `H${x + run}`;
  return [{ type: 'stroke', d, stroke: 4 }, ...semitones];
}

/**
 * T9: a key signature on a staff, by the places of the convention (treble: Fá♯ on the 5th line, Dó♯
 * in the 3rd space, Si♭ on the 3rd line, Mi♭ in the 4th space; bass: Fá♯ on the 4th line, Dó♯ in
 * the 2nd space, Si♭ on the 2nd line, Mi♭ in the 3rd space). Positions count from the bottom line.
 */
export const KEY_PLACES = {
  gClef: { sharp: [8, 5], flat: [4, 7] },
  fClef: { sharp: [6, 3], flat: [2, 5] },
} as const;
function keySignature(
  st: Staff,
  kind: 'gClef' | 'fClef',
  accidental: 'sharp' | 'flat',
  count: 1 | 2,
  x: number,
  accent = true,
): Piece[] {
  return KEY_PLACES[kind][accidental]
    .slice(0, count)
    .map((position, i) => ({ ...sign(st, accidental, x + i * st.space * 1.15, position), accent }));
}
const T9_STAFF = staff(8, 30, 84, 10);
const T9_SYMBOL: Piece[] = [
  lines(T9_STAFF),
  clef(T9_STAFF, 'gClef'),
  ...keySignature(T9_STAFF, 'gClef', 'sharp', 2, 40),
];

// staves used by several parts
const S = staff(8, 30, 84, 9);
const SMALL_TOP = staff(10, 8, 80, 7);

const T2_LIT_E = keys(10, 30, 80, 54, 7, [2]);

export const STAGE_STICKERS: Partial<Record<StageId, StageStickers>> = {
  T1: {
    shape: 'scallop',
    symbol: T1_SYMBOL,
    parts: {
      // Descobrindo os sons: a sound spreading from where it is made
      1: [
        { type: 'fill', d: 'M14 50a8 8 0 1 0 16 0a8 8 0 1 0-16 0', accent: true },
        { type: 'stroke', d: 'M38 36a20 20 0 0 1 0 28M50 26a34 34 0 0 1 0 48M62 16a48 48 0 0 1 0 68', stroke: 5 },
      ],
      // Grave e agudo: the high sound waves fast, above; the low one slowly, below
      2: [wave(10, 30, 80, 9, 4, 4, true), wave(10, 72, 80, 11, 1.5, 4)],
      // O caminho do som: a sound that goes up and comes down
      3: [
        { type: 'stroke', d: 'M12 74L32 50L52 30L72 48L88 62', stroke: 4 },
        ...[
          [12, 74],
          [32, 50],
          [52, 30],
          [72, 48],
        ].map(([x, y]): Piece => ({ type: 'fill', d: `M${x! - 6} ${y}a6 6 0 1 0 12 0a6 6 0 1 0-12 0` })),
        { type: 'fill', d: 'M82 62a6 6 0 1 0 12 0a6 6 0 1 0-12 0', accent: true },
      ],
      // Curto e longo: a short sound and a long one
      4: [
        { type: 'fill', d: 'M14 28h24a7 7 0 0 1 0 14h-24a7 7 0 0 1 0-14z', accent: true },
        { type: 'fill', d: 'M14 60h72a7 7 0 0 1 0 14h-72a7 7 0 0 1 0-14z' },
      ],
      // Forte e fraco: the same sound, loud (tall) and soft (low)
      5: [wave(10, 32, 80, 17, 2, 6, true), wave(10, 76, 80, 6, 2, 3)],
      // Timbre e instrumentos: two instruments, two colors of sound
      6: [
        { type: 'icon', name: 'guitar', x: -2, y: 4, size: 62 },
        { type: 'icon', name: 'violin', x: 42, y: 34, size: 60 },
      ],
      // Desafio dos sons
      7: review(T1_SYMBOL),
    },
  },
  T2: {
    shape: 'rounded',
    symbol: T2_SYMBOL,
    parts: {
      // Teclas brancas e pretas: the black keys in groups of two and three
      1: [keys(10, 24, 80, 54, 7, ['b0', 'b1', 'b3', 'b4', 'b5'])],
      // Ache o Dó: the white key just left of the two black keys
      2: [keys(10, 24, 80, 54, 7, [2], 'A')],
      // Toque a nota: a key to tap
      3: [
        T2_LIT_E,
        { type: 'stroke', d: `M${keyCenter(T2_LIT_E, 2)} 6V22`, stroke: 4 },
        head3(keyCenter(T2_LIT_E, 2), 23, 'down'),
      ],
      // Que nota é esta?: a lit key, and its name to tell
      4: [
        keys(10, 34, 80, 52, 7, [4]),
        { type: 'text', x: keyCenter(keys(10, 34, 80, 52, 7), 4), y: 28, text: '?', size: 28 },
      ],
      // Antes e depois: the keys before and after a key
      5: (() => {
        const k = keys(10, 34, 80, 52, 7, [1]);
        return [
          k,
          { type: 'stroke', d: `M${keyCenter(k, 1) - 5} 18H${keyCenter(k, 0) + 1}`, stroke: 3 },
          head3(keyCenter(k, 0), 18, 'left'),
          { type: 'stroke', d: `M${keyCenter(k, 1) + 5} 18H${keyCenter(k, 2) - 1}`, stroke: 3 },
          head3(keyCenter(k, 2), 18, 'right'),
        ];
      })(),
      // Os nomes se repetem: two keys with the same name, an octave apart
      6: (() => {
        const k = keys(6, 38, 88, 46, 14, [0, 7]);
        return [k, hop(keyCenter(k, 0), keyCenter(k, 7), 32, 10, true)];
      })(),
      // Ouça e descubra as notas: a sound over the keys
      7: [wave(14, 16, 72, 7, 3, 3.5), keys(10, 36, 80, 50, 7, [2])],
      8: review(T2_SYMBOL),
    },
  },
  T3: {
    shape: 'ticket',
    symbol: T3_SYMBOL,
    parts: {
      // Linhas e espaços: a note on a line, a note in a space
      1: [lines(S), ...head(S, 30, 4, true), ...head(S, 60, 5)],
      // Mais agudo na pauta: higher on the staff is higher in sound
      2: [lines(S), ...head(S, 20, 0), ...head(S, 44, 3), ...head(S, 68, 6, true)],
      // A clave de sol: it marks the Sol on the second line
      3: [
        lines(S),
        { type: 'stroke', d: `M${S.x} ${at(S, 2)}h${S.width}`, stroke: 2.4, accent: true },
        clef(S, 'gClef'),
        ...head(S, 62, 2, true),
      ],
      // As notas da pauta: the notes on the lines
      4: [lines(S), clef(S, 'gClef'), ...[0, 2, 4, 6, 8].map((p, i) => head(S, 36 + i * 11, p)).flat()],
      // Dó central: on its own short line, below the staff
      5: [lines(staff(8, 24, 84, 9)), clef(staff(8, 24, 84, 9), 'gClef'), ...head(staff(8, 24, 84, 9), 60, -2, true)],
      // Leia e toque: a note on the staff, and its key
      6: [lines(SMALL_TOP), clef(SMALL_TOP, 'gClef'), ...head(SMALL_TOP, 56, 2, true), keys(14, 58, 72, 34, 7, [4])],
      // Ouça na pauta: a sound, and its notes on the staff
      7: [
        wave(14, 14, 72, 6, 3, 3.5),
        lines(staff(8, 36, 84, 8)),
        ...head(staff(8, 36, 84, 8), 28, 1),
        ...head(staff(8, 36, 84, 8), 52, 3),
        ...head(staff(8, 36, 84, 8), 76, 5, true),
      ],
      8: review(T3_SYMBOL),
    },
  },
  T4: {
    shape: 'hexagon',
    symbol: T4_SYMBOL,
    parts: {
      // A clave de fá: it marks the Fá on the fourth line
      1: [
        lines(S),
        { type: 'stroke', d: `M${S.x} ${at(S, 6)}h${S.width}`, stroke: 2.4, accent: true },
        clef(S, 'fClef'),
        ...head(S, 64, 6, true),
      ],
      // As notas na clave de fá: notes in the spaces
      2: [lines(S), clef(S, 'fClef'), ...[1, 3, 5, 7].map((p, i) => head(S, 46 + i * 12, p)).flat()],
      // Linhas suplementares na clave de sol: a note above the staff, on its own lines
      3: [lines(staff(8, 42, 84, 8)), clef(staff(8, 42, 84, 8), 'gClef'), ...head(staff(8, 42, 84, 8), 62, 12, true)],
      // Linhas suplementares na clave de fá: a note below the staff
      4: [lines(staff(8, 20, 84, 8)), clef(staff(8, 20, 84, 8), 'fClef'), ...head(staff(8, 20, 84, 8), 62, -4, true)],
      // As duas claves: the treble and bass staves joined by a brace
      5: (() => {
        const top = staff(16, 12, 76, 7);
        const low = staff(16, 60, 76, 7);
        const braceSpace = ((low.y + 4 * low.space - top.y) * 250) / (GLYPHS.brace.box[3] - GLYPHS.brace.box[1]);
        return [
          lines(top),
          lines(low),
          bar(top, 16),
          { type: 'stroke', d: `M16 ${top.y}V${low.y + 4 * low.space}`, stroke: 1.6 },
          glyph('brace', 4, low.y + 4 * low.space, braceSpace),
          clef(top, 'gClef'),
          clef(low, 'fClef'),
          ...head(top, 66, -2, true),
        ];
      })(),
      // Escreva a nota: a pencil writing a note on the staff
      6: [
        lines(S),
        ...head(S, 36, 4, true),
        { type: 'stroke', d: 'M58 74L84 40', stroke: 9 },
        { type: 'stroke', d: 'M80 45L84 40', stroke: 9, accent: true },
        { type: 'fill', d: 'M51 84L54 72L62 78Z' },
      ],
      // Leia e toque: a note in the bass clef, and its key
      7: [lines(SMALL_TOP), clef(SMALL_TOP, 'fClef'), ...head(SMALL_TOP, 56, 6, true), keys(14, 58, 72, 34, 7, [3])],
      // Ouça nas duas claves
      8: [
        wave(14, 12, 72, 5, 3, 3),
        lines(staff(10, 30, 80, 5)),
        clef(staff(10, 30, 80, 5), 'gClef'),
        ...head(staff(10, 30, 80, 5), 60, 4, true),
        lines(staff(10, 66, 80, 5)),
        clef(staff(10, 66, 80, 5), 'fClef'),
        ...head(staff(10, 66, 80, 5), 60, 4),
      ],
      9: review(T4_SYMBOL),
    },
  },
  T5: {
    shape: 'flower',
    symbol: T5_SYMBOL,
    parts: {
      // O pulso: steady beats
      1: [
        ...[10, 32, 54, 76].map((x) => quarter(x, 66, 9)),
        ...[10, 32, 54, 76].map((x): Piece => ({ type: 'stroke', d: `M${x + 5} 80V90`, stroke: 4, accent: true })),
      ],
      // As figuras e suas partes: head, stem and flag
      2: [glyph('noteEighthUp', 30, 80, 14), glyph('noteheadBlack', 30, 80, 14, true)],
      // Quanto vale: one whole note lasts as long as two half notes
      3: [
        glyph('noteWhole', 38, 26, 12),
        { type: 'stroke', d: 'M50 36L32 52M50 36L68 52', stroke: 3 },
        glyph('noteHalfUp', 24, 88, 10),
        glyph('noteHalfUp', 60, 88, 10),
      ],
      // Dobro e metade: a half note is two quarter notes
      4: [
        glyph('noteHalfUp', 12, 74, 11, true),
        { type: 'text', x: 44, y: 64, text: '=', size: 26 },
        quarter(58, 74, 11),
        quarter(78, 74, 11),
      ],
      // As pausas: the silences of the figures
      5: [
        glyph('restQuarter', 14, 52, 12),
        glyph('rest8th', 42, 52, 12),
        { type: 'stroke', d: 'M64 50h24', stroke: 2 },
        glyph('restHalf', 68, 50, 12, true),
      ],
      // Complete os tempos: a beat still to fill
      6: [
        quarter(8, 70, 9),
        quarter(28, 70, 9),
        quarter(48, 70, 9),
        {
          type: 'stroke',
          d: 'M70 36h18a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4h-18a4 4 0 0 1-4-4v-32a4 4 0 0 1 4-4z',
          stroke: 3,
          accent: true,
          dash: '5 4',
        },
      ],
      // Ouça o ritmo
      7: [quarter(14, 62, 9), ...beamed(44, 66, 62, 9), wave(12, 86, 76, 4, 4, 3)],
      8: review(T5_SYMBOL),
    },
  },
  T6: {
    shape: 'octagon',
    symbol: T6_SYMBOL,
    parts: {
      // O compasso e as barras
      1: (() => {
        const st = staff(6, 30, 88, 8);
        return [
          lines(st),
          ...head(st, 12, 2),
          ...head(st, 26, 4),
          bar(st, 40),
          ...head(st, 48, 3),
          ...head(st, 62, 5),
          bar(st, 76),
          ...head(st, 82, 2, true),
          bar(st, 93, 3),
        ];
      })(),
      // Tempo forte e tempos fracos: the first beat accented
      2: [glyph('accent', 9, 34, 12, true), ...[10, 32, 54, 76].map((x, i) => quarter(x, 72, 9, i === 0))],
      // Fórmula e unidades: 2/4, two quarter notes in the bar
      3: (() => {
        const st = staff(6, 30, 88, 9);
        return [
          lines(st),
          ...meter(st, 10, 2, 4),
          quarter(40, at(st, 2), 9, true),
          quarter(64, at(st, 2), 9),
          bar(st, 92),
        ];
      })(),
      // Monte o compasso: 3/4 with a beat to place
      4: (() => {
        const st = staff(6, 30, 88, 9);
        return [
          lines(st),
          ...meter(st, 10, 3, 4),
          quarter(38, at(st, 2), 9),
          quarter(56, at(st, 2), 9),
          { type: 'stroke', d: 'M72 20h12v58h-12z', stroke: 2.6, accent: true, dash: '4 3' },
          bar(st, 92),
        ];
      })(),
      // O compasso está correto?: 4/4 with its four beats
      5: (() => {
        const st = staff(6, 40, 88, 8);
        return [
          lines(st),
          ...meter(st, 9, 4, 4),
          ...[32, 46, 60, 74].map((x) => quarter(x, at(st, 2), 8)),
          bar(st, 92),
          { type: 'stroke', d: 'M66 18L74 26L90 8', stroke: 5, accent: true },
        ];
      })(),
      // Ligadura de prolongamento: two notes of the same pitch tied into one sound
      6: [
        glyph('noteHalfUp', 20, 64, 11),
        glyph('noteHalfUp', 62, 64, 11),
        { type: 'fill', d: 'M28 72Q48 88 68 72Q48 83 28 72Z', accent: true },
      ],
      // Ponto de aumento: a dotted half note
      7: [glyph('noteHalfUp', 34, 72, 13), glyph('dot', 60, 68, 18, true)],
      // Ouça e reconstrua
      8: [
        wave(14, 14, 72, 6, 3, 3.5),
        glyph('timeSig3', 12, 50, 10),
        glyph('timeSig4', 12, 70, 10),
        ...[40, 58, 76].map((x) => quarter(x, 76, 9)),
      ],
      9: review(T6_SYMBOL),
    },
  },
  T7: {
    shape: 'shield',
    symbol: T7_SYMBOL,
    parts: {
      // A distância entre os sons: how far one key is from another
      1: (() => {
        const k = keys(10, 44, 80, 46, 7, [0, 4]);
        return [k, hop(keyCenter(k, 0), keyCenter(k, 4), 36, 12, true), head3(keyCenter(k, 4), 36, 'down', 4)];
      })(),
      // Tom e semitom: Mi–Fá, a semitone; Fá–Sol, a tone
      2: (() => {
        const k = keys(10, 44, 80, 46, 7, [2, 3, 4]);
        return [
          k,
          hop(keyCenter(k, 2), keyCenter(k, 3), 38, 6, true),
          hop(keyCenter(k, 3), keyCenter(k, 4) + 4, 38, 11),
        ];
      })(),
      // Os sinais de alteração: sustenido, bemol e bequadro
      3: [glyph('sharp', 10, 54, 14, true), glyph('flat', 42, 58, 14), glyph('natural', 72, 54, 14)],
      // Notas alteradas e enarmonia: one black key, two names (Dó♯ and Ré♭)
      4: (() => {
        const k = keys(14, 46, 72, 44, 5, ['b0']);
        return [
          k,
          glyph('sharp', 14, 26, 9),
          { type: 'text', x: keyCenter(k, 'b0'), y: 32, text: '=', size: 20 },
          glyph('flat', 60, 30, 9),
        ];
      })(),
      // Leia e escreva notas alteradas: Fá♯ on the staff
      5: [lines(S), clef(S, 'gClef'), sign(S, 'sharp', 44, 1), ...head(S, 58, 1, true)],
      // Os acidentes no compasso: the sharp lasts to the barline; the natural cancels it
      6: [
        lines(S),
        sign(S, 'sharp', 10, 1),
        ...head(S, 22, 1),
        ...head(S, 40, 1),
        sign(S, 'natural', 56, 1),
        ...head(S, 66, 1, true),
        bar(S, 88),
      ],
      // Medindo distâncias entre notas alteradas: Fá♯ to Sol♯, a tone
      7: (() => {
        const k = keys(10, 44, 80, 46, 7, ['b3', 'b4']);
        return [k, hop(keyCenter(k, 'b3'), keyCenter(k, 'b4'), 38, 9, true)];
      })(),
      // Semitom cromático e diatônico: Sol–Sol♯ (same letter) and Si–Dó (two letters)
      8: [
        lines(S),
        ...head(S, 10, 2),
        sign(S, 'sharp', 26, 2),
        ...head(S, 36, 2, true),
        bar(S, 52, 1.2),
        ...head(S, 60, 4),
        ...head(S, 78, 5, true),
      ],
      // Ouça o tom e o semitom
      9: [wave(14, 14, 72, 6, 3, 3.5), keys(10, 36, 80, 50, 7, [2, 3])],
      // Caminho das notas: step by step over the keys
      10: (() => {
        const k = keys(10, 46, 80, 44, 7, [0, 1, 2, 3]);
        return [
          k,
          hop(keyCenter(k, 0), keyCenter(k, 1), 40, 6),
          hop(keyCenter(k, 1), keyCenter(k, 2), 40, 6),
          hop(keyCenter(k, 2), keyCenter(k, 3), 40, 6, true),
          head3(keyCenter(k, 3), 40, 'down', 4),
        ];
      })(),
      11: review(T7_SYMBOL),
    },
  },
  T8: {
    shape: 'circle',
    symbol: T8_SYMBOL,
    parts: {
      // Descobrindo a escala maior: eight notes in order, from a tonic to the next
      1: [...scaleStairs('up'), head3(92, 12, 'up', 4)],
      // A estrutura da escala maior: T T ST T T T ST, the semitones short and in the accent color
      2: staircase([2, 2, 1, 2, 2, 2, 1]),
      // Graus e tônica: the tonic is the degree 1
      3: [
        { type: 'stroke', d: 'M50 20a28 28 0 1 0 0.01 0', stroke: 4 },
        { type: 'text', x: 50, y: 62, text: '1', size: 40, accent: true },
      ],
      // Construindo escalas com sustenidos: Sol maior, Fá♯ to Sol at the top
      4: [lines(S), clef(S, 'gClef'), sign(S, 'sharp', 44, 8), ...head(S, 56, 8, true), ...head(S, 74, 9)],
      // Construindo escalas com bemóis: Fá maior, Lá to Si♭
      5: [lines(S), clef(S, 'gClef'), ...head(S, 40, 3), sign(S, 'flat', 58, 4), ...head(S, 70, 4, true)],
      // Escalas descendentes: the same eight notes from the upper tonic down
      6: [...scaleStairs('down'), head3(92, 88, 'down', 4)],
      // A escala maior na pauta: Fá♯ on the treble staff, Si♭ on the bass staff
      7: (() => {
        const top = staff(10, 10, 80, 7);
        const low = staff(10, 58, 80, 7);
        return [
          lines(top),
          clef(top, 'gClef'),
          sign(top, 'sharp', 46, 8),
          ...head(top, 58, 8, true),
          lines(low),
          clef(low, 'fClef'),
          sign(low, 'flat', 48, 2),
          ...head(low, 58, 2, true),
        ];
      })(),
      // Reconhecendo a escala maior pelo ouvido: the sound and the steps going up
      8: [
        wave(14, 16, 72, 6, 3, 3.5),
        { type: 'group', transform: 'translate(8 18) scale(0.84)', pieces: staircase([2, 2, 1, 2, 2, 2, 1]) },
      ],
      // A escala maior na música: a melody of Fá maior, Lá Sol Si♭ Fá
      9: [
        lines(S),
        clef(S, 'gClef'),
        ...head(S, 34, 3),
        ...head(S, 48, 2),
        sign(S, 'flat', 60, 4),
        ...head(S, 70, 4, true),
        ...head(S, 84, 1),
      ],
      10: review(T8_SYMBOL),
    },
  },
  T9: {
    shape: 'scallop',
    symbol: T9_SYMBOL,
    parts: {
      // Função e alcance: Fá♯ in the key signature, and the Fá of every octave plain (no sign of its own)
      1: [
        lines(S),
        clef(S, 'gClef'),
        ...keySignature(S, 'gClef', 'sharp', 1, 34),
        ...head(S, 52, 1),
        ...head(S, 74, 8),
      ],
      // Sustenidos: Fá♯ and Dó♯ on the treble staff
      2: [lines(S), clef(S, 'gClef'), ...keySignature(S, 'gClef', 'sharp', 2, 38)],
      // Bemóis: Si♭ and Mi♭ on the bass staff
      3: [lines(S), clef(S, 'fClef'), ...keySignature(S, 'fClef', 'flat', 2, 38)],
      // Armaduras e escalas maiores: Sol maior's Fá♯ in the key signature and on the keys
      4: (() => {
        const top = staff(10, 8, 80, 7);
        return [
          lines(top),
          clef(top, 'gClef'),
          ...keySignature(top, 'gClef', 'sharp', 1, 38),
          keys(10, 52, 80, 40, 7, ['b3']),
        ];
      })(),
      // Construção nas duas claves: the same Fá♯, on the 5th line of the treble and the 4th of the bass
      5: (() => {
        const top = staff(10, 10, 80, 7);
        const low = staff(10, 58, 80, 7);
        return [
          lines(top),
          clef(top, 'gClef'),
          ...keySignature(top, 'gClef', 'sharp', 1, 44),
          lines(low),
          clef(low, 'fClef'),
          ...keySignature(low, 'fClef', 'sharp', 1, 44),
        ];
      })(),
      // Leitura e realização: under Si♭, the Si written plain is played on the black key
      6: (() => {
        const top = staff(10, 8, 80, 7);
        return [
          lines(top),
          clef(top, 'gClef'),
          ...keySignature(top, 'gClef', 'flat', 1, 36, false),
          ...head(top, 62, 4, true),
          keys(10, 52, 80, 40, 7, ['b5']),
        ];
      })(),
      // Acidentes locais: a Fá with ♮ under Fá♯, and after the bar line the Fá is Fá♯ again
      7: [
        lines(S),
        clef(S, 'gClef'),
        ...keySignature(S, 'gClef', 'sharp', 1, 32, false),
        sign(S, 'natural', 44, 1),
        ...head(S, 54, 1, true),
        bar(S, 70),
        ...head(S, 78, 1),
      ],
      // Percepção auditiva: a sound over a staff with its key signature
      8: (() => {
        const low = staff(10, 50, 80, 8);
        return [
          wave(14, 22, 72, 7, 3, 3.5),
          lines(low),
          clef(low, 'gClef'),
          ...keySignature(low, 'gClef', 'sharp', 1, 40),
          ...head(low, 62, 1),
        ];
      })(),
      9: review(T9_SYMBOL),
    },
  },
  T10: {
    shape: 'rounded',
    symbol: T10_SYMBOL,
    parts: {
      // O que é um intervalo: the same two notes in a row and together
      1: [lines(S), ...head(S, 14, 1), ...head(S, 32, 5), bar(S, 54), ...head(S, 68, 1, true), ...head(S, 68, 5, true)],
      // Número do intervalo: Mi, Fá, Sol, three names from one end to the other
      2: [lines(S), clef(S, 'gClef'), ...head(S, 38, 0, true), ...head(S, 56, 1), ...head(S, 74, 2, true)],
      // Distância sonora: key by key, black and white, from Dó to Mi
      3: [keys(10, 40, 80, 46, 5, [0, 2]), ...[0, 1, 2, 3].map((i) => hop(18 + i * 8, 26 + i * 8, 34, 7, true))],
      // Intervalos justos: the 5ª, from a space to the second space above it
      4: [lines(S), clef(S, 'gClef'), ...head(S, 60, 1, true), ...head(S, 60, 5, true)],
      // Maiores e menores: Mi and Mi♭ over the same Dó
      5: (() => {
        const top = staff(10, 10, 80, 7);
        const low = staff(10, 58, 80, 7);
        return [
          lines(top),
          ...head(top, 26, 1),
          ...head(top, 62, 3, true),
          lines(low),
          ...head(low, 26, 1),
          sign(low, 'flat', 52, 3),
          ...head(low, 62, 3, true),
        ];
      })(),
      // Aumentados, diminutos e enarmonia: one black key, two signs
      6: [glyph('sharp', 24, 22, 9), glyph('flat', 66, 26, 9), keys(10, 44, 80, 46, 7, ['b3'])],
      // Construa intervalos: from the lit key to the one to find
      7: [keys(10, 40, 80, 46, 7, [1, 5]), hop(27, 73, 32, 11, true), head3(73, 34, 'down', 5)],
      // Inversão: the low note goes one octave up, the other stays
      8: [
        lines(S),
        ...head(S, 14, 1),
        ...head(S, 30, 3, true),
        bar(S, 52),
        ...head(S, 60, 3, true),
        ...head(S, 78, 8),
        head3(82, 14, 'up', 5),
      ],
      // Percepção intervalar: a sound, and two notes near and far
      9: [
        wave(14, 20, 72, 7, 3, 3.5),
        glyph('noteheadBlack', 16, 82, 10),
        glyph('noteheadBlack', 36, 72, 10, true),
        glyph('noteheadBlack', 58, 82, 10),
        glyph('noteheadBlack', 78, 48, 10, true),
      ],
      // Intervalos em contexto: Fá♯ and Sol in a bar of Sol maior
      10: [
        lines(S),
        clef(S, 'gClef'),
        ...keySignature(S, 'gClef', 'sharp', 1, 32, false),
        ...head(S, 48, 1, true),
        ...head(S, 64, 2, true),
        bar(S, 84),
      ],
      11: review(T10_SYMBOL),
    },
  },
  T11: {
    shape: 'ticket',
    symbol: T11_SYMBOL,
    parts: {
      // A terça que muda: the same Ré, with Fá and with Fá♯
      1: (() => {
        const top = staff(10, 10, 80, 7);
        const low = staff(10, 58, 80, 7);
        return [
          lines(top),
          ...head(top, 26, -1),
          sign(top, 'sharp', 50, 1),
          ...head(top, 62, 1, true),
          lines(low),
          ...head(low, 26, -1),
          ...head(low, 62, 1, true),
        ];
      })(),
      // A menor natural: the staircase with its semitones after the 2nd and the 5th degrees
      2: staircase([2, 1, 2, 2, 1, 2, 2]),
      // Relativas e homônimas: two scales that share most of their notes, each from its own tonic
      3: [
        { type: 'stroke', d: 'M10 50a26 26 0 1 0 52 0a26 26 0 1 0-52 0', stroke: 4 },
        { type: 'stroke', d: 'M38 50a26 26 0 1 0 52 0a26 26 0 1 0-52 0', stroke: 4, accent: true },
      ],
      // Armaduras das menores: Si♭ on the bass clef, the key signature of Ré menor
      4: [
        lines(T9_STAFF),
        clef(T9_STAFF, 'fClef'),
        ...keySignature(T9_STAFF, 'fClef', 'flat', 1, 42),
        ...head(T9_STAFF, 70, 4),
      ],
      // A menor harmônica: Fá–Sol♯, three semitones, and Sol♯–Lá, one
      5: [keys(10, 44, 80, 44, 7, [3, 'b4', 5]), hop(50, 67, 38, 12, true), hop(67, 76, 38, 6)],
      // A menor melódica clássica: one way up, another down
      6: [
        ...[0, 1, 2, 3].map((i) => glyph('noteheadBlack', 12 + i * 11, 78 - i * 15, 9, i === 1 || i === 2)),
        ...[0, 1, 2].map((i) => glyph('noteheadBlack', 58 + i * 12, 44 + i * 17, 9)),
      ],
      // Leia e escreva as formas menores: a sign next to the note, under a key signature
      7: [
        lines(S),
        clef(S, 'gClef'),
        ...keySignature(S, 'gClef', 'flat', 2, 40, false),
        sign(S, 'natural', 65, 7),
        ...head(S, 76, 7, true),
      ],
      // Escute as escalas menores: a sound over the notes of a scale
      8: [
        wave(14, 22, 72, 8, 3, 3.5),
        ...Array.from({ length: 6 }, (_, i) => glyph('noteheadBlack', 12 + i * 13, 88 - i * 8, 9, i === 2)),
      ],
      // A menor na música: a short melody, with a raised degree on the way to the tonic
      9: [
        lines(S),
        ...head(S, 14, 6),
        ...head(S, 32, 3),
        sign(S, 'sharp', 46, 5),
        ...head(S, 57, 5, true),
        ...head(S, 76, 6),
      ],
      10: review(T11_SYMBOL),
    },
  },
  T12: {
    shape: 'hexagon',
    symbol: T12_SYMBOL,
    parts: {
      // Acorde, tríade e componentes: three notes one over the other
      1: [
        glyph('noteheadWhole', 32, 78, 20),
        glyph('noteheadWhole', 32, 54, 20),
        glyph('noteheadWhole', 32, 30, 20, true),
      ],
      // Letras e primeiras cifras: the letters of Lá, Si and Dó
      2: [
        { type: 'text', x: 22, y: 62, text: 'A', size: 34 },
        { type: 'text', x: 50, y: 62, text: 'B', size: 34, accent: true },
        { type: 'text', x: 78, y: 62, text: 'C', size: 34 },
      ],
      // Tríades maiores: Dó–Mi, four semitones, under Sol
      3: triadOnKeys([0, 2, 4], 2),
      // Tríades menores: Dó–Mi♭, three semitones
      4: triadOnKeys([0, 'b1', 4], 'b1'),
      // Tríades diminutas: the fifth comes down to Sol♭
      5: triadOnKeys([0, 'b1', 'b3'], 'b3'),
      // Tríades aumentadas: the fifth goes up to Sol♯
      6: triadOnKeys([0, 2, 'b4'], 'b4'),
      // Quatro qualidades, várias formas: the same chord on the staff, on the keys and as a symbol
      7: [
        lines(staff(8, 14, 50, 7)),
        ...[0, 2, 4].flatMap((p) => head(staff(8, 14, 50, 7), 28, p, false, 'noteheadWhole')),
        { type: 'text', x: 78, y: 38, text: 'Em', size: 24, accent: true },
        keys(16, 56, 68, 34, 7, [2, 4, 6]),
      ],
      // Fundamental, baixo e inversões: the three states, the root in the accent color
      8: [
        lines(S),
        ...[
          [0, 2, 4],
          [2, 4, 7],
          [4, 7, 9],
        ].flatMap((chord, i) => chord.flatMap((p) => head(S, 16 + i * 26, p - 1, p % 7 === 0, 'noteheadWhole'))),
      ],
      // Escute e reconstrua: three sounds at once
      9: [wave(12, 24, 76, 8, 4, 3.5), wave(12, 50, 76, 8, 3, 3.5, true), wave(12, 76, 76, 8, 2, 3.5)],
      // Tríades nas escalas e na música: one note of the scale yes, the next one no
      10: Array.from({ length: 7 }, (_, i) =>
        glyph(
          i % 2 === 0 && i < 5 ? 'noteheadBlack' : 'noteheadHalf',
          8 + i * 12,
          82 - i * 10,
          10,
          i % 2 === 0 && i < 5,
        ),
      ),
      11: review(T12_SYMBOL),
    },
  },
};

/** The silhouette of a stage's part stickers: its own, or one by its number for a stage not drawn yet. */
const SHAPES: readonly Shape[] = ['scallop', 'rounded', 'ticket', 'hexagon', 'flower', 'octagon', 'shield', 'circle'];
export function shapeOf(stage: string): Shape {
  const own = STAGE_STICKERS[stage as StageId]?.shape;
  return own ?? SHAPES[(Number(stage.slice(1)) - 1) % SHAPES.length] ?? 'circle';
}

/**
 * The trail and the whole program (gold and diamond): reference designs only (Fase 9.2). Nothing
 * earns them yet: phase 1 is still being built, and phases 2 to 4 do not exist.
 */
export const TRAIL_SYMBOLS: Readonly<Record<'F1' | 'program', readonly Piece[]>> = {
  // phase 1, teoria elementar: the treble clef and its first notes
  F1: [
    lines(staff(8, 30, 84, 9)),
    clef(staff(8, 30, 84, 9), 'gClef'),
    ...head(staff(8, 30, 84, 9), 50, 2),
    ...head(staff(8, 30, 84, 9), 70, 4, true),
  ],
  // the whole program: the two clefs of the piano, joined
  program: (() => {
    const top = staff(18, 14, 70, 7);
    const low = staff(18, 58, 70, 7);
    const braceSpace = ((low.y + 4 * low.space - top.y) * 250) / (GLYPHS.brace.box[3] - GLYPHS.brace.box[1]);
    return [
      lines(top),
      lines(low),
      { type: 'stroke', d: `M18 ${top.y}V${low.y + 4 * low.space}`, stroke: 1.6 },
      glyph('brace', 6, low.y + 4 * low.space, braceSpace),
      clef(top, 'gClef'),
      clef(low, 'fClef'),
    ] satisfies Piece[];
  })(),
};
