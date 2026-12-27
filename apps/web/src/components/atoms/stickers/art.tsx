import { ICON_PATHS, type IconName } from '../Icon';
import { GLYPHS, type GlyphName } from './glyphs';

/**
 * The pieces a sticker's drawing is made of (Fase 9.2), in a 100×100 box: music glyphs (Bravura),
 * a staff, a keyboard, a sound wave, strokes. A sticker is a list of pieces in the catalog, never a
 * component of its own. Everything is drawn in the stage's ink; `accent` takes the orange of a lit
 * key, as in the games.
 */
export type Piece =
  /** A Bravura glyph: its origin at (x, y) (the pitch line for clefs, notes and accidentals). */
  | { type: 'glyph'; name: GlyphName; x: number; y: number; space: number; accent?: boolean }
  /** Staff lines: the top line at y. */
  | { type: 'staff'; x: number; y: number; width: number; space: number; lines?: number }
  /** A sine wave on the line y, `amp` up and down. */
  | {
      type: 'wave';
      x: number;
      y: number;
      width: number;
      amp: number;
      cycles: number;
      stroke?: number;
      accent?: boolean;
    }
  /**
   * A keyboard from the white key `first`. `lit` lights white keys by index (0 = the first) and black
   * keys as `b<index>`, the black key just right of that white one.
   */
  | {
      type: 'keys';
      x: number;
      y: number;
      width: number;
      height: number;
      whites: number;
      first?: Letter;
      lit?: readonly (number | `b${number}`)[];
    }
  | { type: 'stroke'; d: string; stroke?: number; accent?: boolean; dash?: string }
  | { type: 'fill'; d: string; accent?: boolean }
  | { type: 'text'; x: number; y: number; text: string; size: number; accent?: boolean }
  /** One of the app's icons (24×24), at (x, y), `size` wide. */
  | { type: 'icon'; name: IconName; x: number; y: number; size: number }
  | { type: 'group'; transform: string; pieces: readonly Piece[] };

export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
const LETTERS: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
/** Letters with a black key right after them. */
const BLACK_AFTER = new Set<Letter>(['C', 'D', 'F', 'G', 'A']);

/** The colors of a drawing: the stage's ink, the paper under it, and the accent. */
export interface Inks {
  ink: string;
  paper: string;
  accent: string;
}

const KEY_WHITE = 'var(--cor-tecla-branca)';

/** Draws a list of pieces. */
export function Art({ pieces, inks }: { pieces: readonly Piece[]; inks: Inks }) {
  return (
    <>
      {pieces.map((piece, i) => (
        <PieceView key={i} piece={piece} inks={inks} />
      ))}
    </>
  );
}

function PieceView({ piece, inks }: { piece: Piece; inks: Inks }) {
  const color = 'accent' in piece && piece.accent ? inks.accent : inks.ink;
  switch (piece.type) {
    case 'glyph': {
      const s = piece.space / 250;
      return (
        <path d={GLYPHS[piece.name].d} transform={`translate(${piece.x} ${piece.y}) scale(${s} ${-s})`} fill={color} />
      );
    }
    case 'staff': {
      const lines = piece.lines ?? 5;
      const d = Array.from({ length: lines }, (_, i) => `M${piece.x} ${piece.y + i * piece.space}h${piece.width}`).join(
        '',
      );
      return <path d={d} stroke={inks.ink} strokeWidth={Math.max(1.2, piece.space / 7)} fill="none" />;
    }
    case 'wave':
      return (
        <path
          d={wavePath(piece.x, piece.y, piece.width, piece.amp, piece.cycles)}
          stroke={color}
          strokeWidth={piece.stroke ?? 4}
          strokeLinecap="round"
          fill="none"
        />
      );
    case 'keys':
      return <Keys piece={piece} inks={inks} />;
    case 'stroke':
      return (
        <path
          d={piece.d}
          stroke={color}
          strokeWidth={piece.stroke ?? 4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={piece.dash}
          fill="none"
        />
      );
    case 'fill':
      return <path d={piece.d} fill={color} />;
    case 'text':
      return (
        <text x={piece.x} y={piece.y} fontSize={piece.size} fontWeight={800} textAnchor="middle" fill={color}>
          {piece.text}
        </text>
      );
    case 'icon': {
      const s = piece.size / 24;
      return (
        <g
          transform={`translate(${piece.x} ${piece.y}) scale(${s})`}
          stroke={inks.ink}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          {ICON_PATHS[piece.name].map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      );
    }
    case 'group':
      return (
        <g transform={piece.transform}>
          <Art pieces={piece.pieces} inks={inks} />
        </g>
      );
  }
}

/** A sine wave as quadratic half waves (the control point at twice the height gives the peak). */
function wavePath(x: number, y: number, width: number, amp: number, cycles: number): string {
  const halves = Math.round(cycles * 2);
  const half = width / halves;
  let d = `M${x} ${y}`;
  for (let i = 0; i < halves; i++) {
    const sign = i % 2 === 0 ? -1 : 1;
    d += `Q${x + half * (i + 0.5)} ${y + sign * amp * 2} ${x + half * (i + 1)} ${y}`;
  }
  return d;
}

/** Where a key is: the center of a white key by index, or of the black key after it. */
export function keyCenter(piece: Extract<Piece, { type: 'keys' }>, key: number | `b${number}`): number {
  const ww = piece.width / piece.whites;
  return typeof key === 'number' ? piece.x + ww * (key + 0.5) : piece.x + ww * (Number(key.slice(1)) + 1);
}

function Keys({ piece, inks }: { piece: Extract<Piece, { type: 'keys' }>; inks: Inks }) {
  const { x, y, width, height, whites } = piece;
  const first = LETTERS.indexOf(piece.first ?? 'C');
  const lit = new Set((piece.lit ?? []).map(String));
  const ww = width / whites;
  const bw = ww * 0.6;
  const line = Math.max(1.2, ww / 9);
  return (
    <g strokeLinejoin="round">
      {Array.from({ length: whites }, (_, i) => (
        <rect
          key={`w${i}`}
          x={x + i * ww}
          y={y}
          width={ww}
          height={height}
          rx={ww / 5}
          fill={lit.has(String(i)) ? inks.accent : KEY_WHITE}
          stroke={inks.ink}
          strokeWidth={line}
        />
      ))}
      {Array.from({ length: whites - 1 }, (_, i) =>
        BLACK_AFTER.has(LETTERS[(first + i) % 7]!) ? (
          <rect
            key={`b${i}`}
            x={x + (i + 1) * ww - bw / 2}
            y={y}
            width={bw}
            height={height * 0.6}
            rx={bw / 5}
            fill={lit.has(`b${i}`) ? inks.accent : inks.ink}
            // the gap of a real piano: a lit black key never melts into a lit white one
            stroke={KEY_WHITE}
            strokeWidth={line}
          />
        ) : null,
      )}
    </g>
  );
}
