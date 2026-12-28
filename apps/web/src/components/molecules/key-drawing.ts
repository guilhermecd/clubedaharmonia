import type { KeySign, KeySignSymbol, TimeSignature } from '@clube/theory';

/**
 * T9 · The header after the clef: the key signature, then the time signature (sheet T9,
 * "Representação": clef, key signature, time signature, in this order). The signs are drawn from
 * their places (`KeySignSymbol.step`, 0 the bottom line), never from a table of VexFlow: what is
 * drawn is exactly what the question holds, a key signature written wrong included (AC15, AC22)
 * and the one the student writes (AC31–AC36). An empty key signature draws nothing.
 */

/** A sign of the key signature to draw, in its color. */
export interface DrawnKeySign extends KeySignSymbol {
  readonly color: string;
}

/** Bravura (SMuFL) glyphs: ♯, ♭ and the digits of a time signature. */
const KEY_GLYPH: Readonly<Record<KeySign, string>> = { sharp: '\uE262', flat: '\uE260' };
const TIME_DIGIT = (digit: number) => String.fromCodePoint(0xe080 + digit);
/** VexFlow's music font size: a staff space is 10 units, 4 spaces the em of Bravura. */
const MUSIC_FONT = '30pt';

/** Units between two signs of a key signature, around it, and the width of a time signature. */
const SIGN_STEP = 10;
const KEY_MARGIN = 4;
const TIME_WIDTH = 22;
const NOTES_MARGIN = 8;

/** The width the header takes after the clef. */
export const headerWidth = (signs: number, time: boolean): number =>
  (signs > 0 ? 2 * KEY_MARGIN + signs * SIGN_STEP : 0) + (time ? TIME_WIDTH : 0) + NOTES_MARGIN;

/** Where each part of the header starts, in units. */
export interface HeaderPlaces {
  readonly clef: number;
  readonly key: number;
  readonly time: number;
}

/** The part of VexFlow's stave the header needs. */
interface HeaderStave {
  getX(): number;
  getNoteStartX(): number;
  setNoteStartX(x: number): unknown;
  getYForLine(line: number): number;
}

/** Makes room for the header after the clef: the notes start after it. */
export function placeHeader(stave: HeaderStave, signs: number, time: boolean): HeaderPlaces {
  const key = stave.getNoteStartX();
  const timeX = key + (signs > 0 ? 2 * KEY_MARGIN + signs * SIGN_STEP : 0);
  stave.setNoteStartX(key + headerWidth(signs, time));
  return { clef: stave.getX(), key, time: timeX };
}

/** The x of the middle of a sign of the key signature (the numbers of AC01, AC03 go under them). */
export const keySignX = (places: HeaderPlaces, index: number): number =>
  places.key + KEY_MARGIN + index * SIGN_STEP + SIGN_STEP / 2;

/** The y of a step of the staff: 0 the bottom line, 8 the top one (VexFlow counts lines from the top). */
export const stepY = (stave: HeaderStave, step: number): number => stave.getYForLine((8 - step) / 2);

const SVG = 'http://www.w3.org/2000/svg';
function glyph(svg: SVGElement, text: string, x: number, y: number, color: string, className: string) {
  const el = document.createElementNS(SVG, 'text');
  el.textContent = text;
  for (const [name, value] of Object.entries({ x, y, fill: color, stroke: 'none', class: className })) {
    el.setAttribute(name, String(value));
  }
  el.style.fontFamily = 'Bravura';
  el.style.fontSize = MUSIC_FONT;
  svg.append(el);
}

/** Draws the key signature and the time signature of the header into the drawing. */
export function drawHeader(
  svg: SVGElement,
  stave: HeaderStave,
  places: HeaderPlaces,
  signs: readonly DrawnKeySign[],
  time: TimeSignature | undefined,
  color: string,
) {
  signs.forEach((s, i) =>
    glyph(svg, KEY_GLYPH[s.sign], places.key + KEY_MARGIN + i * SIGN_STEP, stepY(stave, s.step), s.color, 'key-sign'),
  );
  if (!time) return;
  // the numbers of a time signature sit on the 2nd and the 4th line from the top
  const digits = (n: number) => [...String(n)].map((d) => TIME_DIGIT(Number(d))).join('');
  glyph(svg, digits(time.beats), places.time + 2, stave.getYForLine(1), color, 'time-sign');
  glyph(svg, digits(time.unit), places.time + 2, stave.getYForLine(3), color, 'time-sign');
}
