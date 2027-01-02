import {
  type Clef,
  type Figure,
  type TimeSignature,
  type PitchedNote,
  type PrintedSign,
  type Stem,
  diatonicIndex,
  isBeamable,
  stemSide,
} from '@clube/theory';
import { type DrawnKeySign, type HeaderPlaces, drawHeader, keySignX, placeHeader } from './key-drawing';

/** A note to draw: whole note (no stem), with its color and, if any, a word under it. */
export interface DrawnNote {
  note: PitchedNote;
  color: string;
  /** Less than 1: the note steps back while another one sounds. */
  opacity?: number;
  /** "1", "2", "pedida": written under the staff. */
  label?: string | undefined;
  /** T4.8: a quarter note with this stem; null for its head alone. */
  stem?: Stem | null | undefined;
  /** Another stem, dashed: the wrong one, next to the right one. */
  oldStem?: Stem | undefined;
  /**
   * T5: the figure, so its head is open (mínima) or filled and its flags show. A stem on its own
   * side is VexFlow's, with the flags; on the wrong side (mínima, semínima) it is drawn apart.
   */
  figure?: Figure | undefined;
  /**
   * T7: the sign printed before the note (none, ♯, ♭, ♮), in place of the one its accidental
   * gives: a bequadro has accidental 0 and still shows.
   */
  sign?: PrintedSign | undefined;
  /** T11: a bar line after this note. */
  barAfter?: boolean | undefined;
  /** An outline around the head: the note a question is about, told without another color or size. */
  outlined?: boolean | undefined;
  /** A second line of text, above the label (the degree of a note, over its name). Only with `room`. */
  upperLabel?: string | undefined;
  /** A frame around its lines of text: the note that tells a mode apart. Only with `room`. */
  framed?: boolean | undefined;
}

/** A word between two notes ("T", "ST"): `low` goes one line down, where a longer one fits. */
export interface BetweenNotes {
  text: string;
  low?: boolean;
}

/** VexFlow's code of each printed sign (none: no glyph). */
export const SIGN_CODE: Readonly<Record<PrintedSign, string>> = { none: '', sharp: '#', flat: 'b', natural: 'n' };

/** VexFlow's code of each figure (`r` after it for the rest). */
export const FIGURE_CODE: Readonly<Record<Figure, string>> = {
  whole: 'w',
  half: 'h',
  quarter: 'q',
  eighth: '8',
  sixteenth: '16',
};

/**
 * A stem VexFlow draws itself: a colcheia or semicolcheia (its flags go with the stem), on the
 * side of its way. Mínima and semínima always get our own stem, right or wrong alike, so in Ache o
 * erro (T5 HE) the way a stem is drawn never tells the wrong one.
 */
const nativeStem = ({ figure, stem }: DrawnNote): Stem | undefined =>
  figure !== undefined && isBeamable(figure) && stem && stem.side === stemSide(stem.direction) ? stem : undefined;

/**
 * Room chosen by the screen, in place of what the notes ask for (`tall`): ledger lines over and
 * under the staff, as many as its notes may need, and lines of text under it. It is the same with or
 * without notes, so the staff never jumps while they change.
 */
export interface StaffRoom {
  above: number;
  below: number;
  textLines: 0 | 1 | 2;
  /** Two more lines, for what is written between the notes. */
  between?: boolean;
}

/** Which sides of the staff have room for 2 ledger lines. */
export type TallStaff = boolean | 'above' | 'below';

export type StaffNumbers = 'lines' | 'spaces';

export interface StaffDrawing {
  notes: readonly DrawnNote[];
  /** null: a staff without a clef (T3.1). */
  clef: Clef | null;
  /** Color of the lines and the clef. */
  lineColor: string;
  /** Color of the outline around a note (`outlined`). */
  outlineColor?: string | undefined;
  /** Width in VexFlow units: the card (180) or a small answer (150). */
  width: number;
  /** The part shown: `staffView`, or `roomView` with a room chosen by the screen. */
  view: DrawingView;
  /** Width on the screen, in px: keeps the text at 16px or more on a small card. */
  screenWidth?: number;
  /** A line shown in another color: 1 to 5, from the bottom. */
  litLine?: { number: number; color: string } | undefined;
  /** Numbers from the bottom: beside the 5 lines, or inside the 4 spaces. */
  numbers?: StaffNumbers | undefined;
  /** Room for 2 ledger lines: on both sides, or only on one. */
  tall?: TallStaff | undefined;
  /** Room for a stem going out of the staff, up or down. */
  stems?: boolean | undefined;
  /** T9: the key signature after the clef (an empty list draws no sign; absent: none, as before T9). */
  key?: readonly DrawnKeySign[] | undefined;
  /** T9 (AC01): a time signature after the key signature. */
  time?: TimeSignature | undefined;
  /** T9 (AC01, AC03): numbers under parts of the header and under the sign of the first note. */
  regions?: StaffRegions | undefined;
  /** The notes (without stems) drawn as one attack, one over the other: two of an interval, three of a chord. */
  together?: boolean | undefined;
  /** Room chosen by the screen, in place of `tall`. */
  room?: StaffRoom | undefined;
  /** Words between each note and the next. Only with `room.between`. */
  between?: readonly BetweenNotes[] | undefined;
  betweenColor?: string | undefined;
  /** Font of the words; absent: the one of the page. */
  textFont?: string | undefined;
}

/** T9: the numbers under the parts of a staff (the clef, the key signature, the time signature, a local sign). */
export interface StaffRegions {
  clef?: number | undefined;
  key?: number | undefined;
  time?: number | undefined;
  local?: number | undefined;
}

/** A sign before a note, at its place on the staff: steps above the bottom line. */
export interface PlacedSign {
  step: number;
  sign: PrintedSign;
}

/**
 * How far a sign goes over and under the middle of its note, in units: a head only goes 5. Measured on
 * the glyphs of Bravura, on Windows and on Linux. The ♯ goes 0.4 further, inside the pixel shown past
 * each edge (`EDGE_PX`).
 */
const SIGN_REACH: Readonly<Record<PrintedSign, { up: number; down: number }>> = {
  none: { up: 0, down: 0 },
  sharp: { up: 14, down: 14 },
  flat: { up: 18, down: 7.5 },
  natural: { up: 14, down: 14 },
};

/** The part of a drawing that is shown, from its top down. */
export interface DrawingView {
  top: number;
  height: number;
}

/** Units between staff lines, and where the top and the bottom line are drawn. */
const GAP = 10;
const TOP_LINE = 40;
const BOTTOM_LINE = TOP_LINE + 4 * GAP;
/** First unit shown: what VexFlow leaves above the staff is cut. */
const VIEW_TOP = 20;
/** The same with 2 ledger lines above, and how much lower a tall staff goes. */
const TALL_VIEW_TOP = 10;
const TALL_EXTRA = 12;
/** First unit shown with room on one side only: hardly higher than a staff without ledger lines. */
const ONE_SIDE_TOP = { above: 8, below: 24 };
/** What one side needs more: the end of the treble clef, under the staff, or the note under 2 ledger lines. */
const TREBLE_CLEF_END = 8;
const LOWEST_NOTE_END = 4;
/** A stem is 3 and a half spaces long; the one going out of the staff needs this room on each side. */
const STEM_LENGTH = 3.5 * GAP;
const STEM_MARGIN = 38;
/** Pixels shown past the top and the bottom edge: the antialiasing of a note that ends right there. */
const EDGE_PX = 1;
/** Text size in units on a card 1.8× as big as the drawing, and the smallest size on screen, in px. */
const TEXT_SIZE = 9;
const MIN_TEXT_PX = 16;

/** From the bottom line to the words, for each kind of tall staff: with room above only, the view ends sooner. */
const TEXT_BELOW: Readonly<Record<string, number>> = { false: 32, true: 44, below: 44, above: 24 };

/** Units above and below a numbered staff, which has no clef and no notes. */
const NUMBERED_MARGIN = 8;

/**
 * The same view, grown only as far as these signs need: one that already shows them whole stays as it
 * is. The scale never changes, only the height.
 */
export function withSigns({ top, height }: DrawingView, signs: readonly PlacedSign[]): DrawingView {
  const ends = signs
    .filter(({ sign }) => sign !== 'none')
    .map(({ step, sign }) => {
      const y = BOTTOM_LINE - (step * GAP) / 2;
      return { top: y - SIGN_REACH[sign].up, bottom: y + SIGN_REACH[sign].down };
    });
  const first = Math.min(top, ...ends.map((end) => end.top));
  return { top: first, height: Math.max(top + height, ...ends.map((end) => end.bottom)) - first };
}

/**
 * The part of a staff that is shown: with words under it, it is taller. No clef, no note and no sign
 * may be cut (`e2e/staff-drawing.spec.ts` checks every size and place).
 */
export function staffView({
  withText,
  numbers,
  tall = false,
  stems = false,
  clef = null,
  signs = [],
}: {
  withText: boolean;
  numbers?: StaffNumbers | undefined;
  tall?: TallStaff | undefined;
  stems?: boolean | undefined;
  clef?: Clef | null;
  signs?: readonly PlacedSign[];
}): DrawingView {
  let top = VIEW_TOP;
  if (numbers) top = TOP_LINE - NUMBERED_MARGIN;
  else if (stems) top = TOP_LINE - STEM_MARGIN;
  else if (tall) top = tall === true ? TALL_VIEW_TOP : ONE_SIDE_TOP[tall];
  return withSigns({ top, height: staffHeight(withText, numbers, tall, stems, clef) }, signs);
}

/** Height shown for the heads and the clef, in units. */
function staffHeight(
  withText: boolean,
  numbers: StaffNumbers | undefined,
  tall: TallStaff,
  stems: boolean,
  clef: Clef | null,
): number {
  if (stems) return 4 * GAP + 2 * STEM_MARGIN + (withText ? 12 : 0);
  if (numbers) return 4 * GAP + 2 * NUMBERED_MARGIN;
  if (withText && tall === 'below') return 100 + 8;
  if (!withText && tall === 'below') return 84 + LOWEST_NOTE_END;
  if (!withText && tall === 'above') return 84 + (clef === 'treble' ? TREBLE_CLEF_END : 0);
  return (withText ? 100 : 84) + (tall === true ? VIEW_TOP - TALL_VIEW_TOP + TALL_EXTRA : 0);
}

/** In a row of notes at the same distance: from the clef to the sign of the first one. */
const CLEF_TO_SIGN = 8;
/** From the last ledger line to the far side of a ♯, ♭ or ♮ before a note on the space past it, taller than its head. */
const PAST_LEDGER = GAP / 2 + 18;
/** With `room`: the height of a line of text, for letters of 16px on a 360px phone. */
const TEXT_LINE = 20;

/** The part of the drawing a staff with `room` shows, and where its lines of text go (the last one first). */
export function roomView({ above, below, textLines, between = false }: StaffRoom): DrawingView & {
  textY: number[];
  betweenY: number[];
} {
  const top = Math.min(VIEW_TOP, TOP_LINE - above * GAP - PAST_LEDGER);
  // the treble clef goes under the staff as far as the view of a plain staff
  const end = Math.max(VIEW_TOP + 84, BOTTOM_LINE + below * GAP + PAST_LEDGER);
  const textY = Array.from({ length: textLines }, (_, i) => end + (textLines - i) * TEXT_LINE - 5);
  const lines = textLines + (between ? 2 : 0);
  const betweenY = between ? [1, 2].map((i) => end + (textLines + i) * TEXT_LINE - 5) : [];
  return { top, height: end + lines * TEXT_LINE - top, textY, betweenY };
}

/** A stem, from the middle of the head, over or under it. */
function addStem(
  svg: SVGElement,
  stem: Stem,
  head: { left: number; right: number; y: number },
  color: string,
  old: boolean,
) {
  const line = document.createElementNS(SVG, 'line');
  // inside the edge of the head, so they touch
  const x = stem.side === 'left' ? head.left + 0.75 : head.right - 0.75;
  const way = stem.direction === 'up' ? -1 : 1;
  const attributes = {
    class: old ? 'stem-old' : 'stem',
    x1: x,
    x2: x,
    y1: head.y,
    y2: head.y + way * STEM_LENGTH,
    stroke: color,
    'stroke-width': old ? 1.2 : 1.6,
    ...(old ? { 'stroke-dasharray': '3 2.5' } : { pathLength: 1 }),
  };
  for (const [name, value] of Object.entries(attributes)) line.setAttribute(name, String(value));
  svg.append(line);
}

const SVG = 'http://www.w3.org/2000/svg';

function addText(svg: SVGElement, font: string, size: number, text: string, x: number, y: number, color: string) {
  const el = document.createElementNS(SVG, 'text');
  el.textContent = text;
  const attributes = {
    x,
    y,
    fill: color,
    stroke: 'none',
    'text-anchor': 'middle',
    'font-size': size,
    'font-weight': 700,
  };
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, String(value));
  // VexFlow sets the music font on the whole drawing: the words use the font of the app
  el.style.fontFamily = font;
  svg.append(el);
}

/** A frame around the lines of text of a note, as wide as its place in the row. */
function addFrame(svg: SVGElement, middle: number, width: number, top: number, baseline: number, color: string) {
  const frame = document.createElementNS(SVG, 'rect');
  const attributes = {
    class: 'note-frame',
    x: middle - width / 2 - 1,
    y: top,
    width: width + 2,
    height: baseline - top + 5,
    rx: 5,
    fill: 'none',
    stroke: color,
    'stroke-width': 2,
  };
  for (const [name, value] of Object.entries(attributes)) frame.setAttribute(name, String(value));
  svg.append(frame);
}

/**
 * Draws a staff, with or without a clef, and 0 to 7 whole notes into the container, as SVG.
 * VexFlow (with the Bravura music font embedded, no network) loads only when the first staff is drawn.
 */
export async function drawStaff(container: HTMLElement, drawing: StaffDrawing): Promise<void> {
  const { Accidental, BarNote, BarlineType, Formatter, Renderer, Stave, StaveNote, Voice } =
    await import('vexflow/bravura');
  await document.fonts?.load('30px Bravura');

  const { width, lineColor, numbers, tall = false, view } = drawing;
  const stems = Boolean(drawing.stems);
  const room = drawing.room && roomView(drawing.room);
  container.replaceChildren();
  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(width, view.top + view.height);
  const context = renderer.getContext();
  context.setFillStyle(lineColor);
  context.setStrokeStyle(lineColor);

  // room for the numbers on the left of the lines; the same on both numbered staves
  const margin = numbers ? 14 : 0;
  const stave = new Stave(margin, 0, width - margin);
  if (drawing.clef) stave.addClef(drawing.clef);
  const header: HeaderPlaces | undefined =
    drawing.key || drawing.time ? placeHeader(stave, drawing.key?.length ?? 0, Boolean(drawing.time)) : undefined;
  stave.setContext(context).draw();

  const signOf = ({ sign, note }: DrawnNote) =>
    sign !== undefined
      ? SIGN_CODE[sign]
      : ({ '-2': 'bb', '-1': 'b', '1': '#', '2': '##' }[String(note.note.accidental)] ?? '');
  // notes of one attack: VexFlow wants them from the lowest up, and puts a 2nd side by side
  const together = Boolean(drawing.together) && drawing.notes.length > 1;
  const sorted = [...drawing.notes].sort((a, b) => diatonicIndex(a.note) - diatonicIndex(b.note));
  const chordOf = () => {
    const chord = new StaveNote({
      keys: sorted.map(({ note }) => `${note.note.letter.toLowerCase()}/${note.octave}`),
      duration: 'w',
      clef: drawing.clef ?? 'treble',
    });
    sorted.forEach((n, i) => {
      if (!signOf(n)) return;
      const accidental = new Accidental(signOf(n));
      accidental.setStyle({ fillStyle: n.color, strokeStyle: n.color });
      chord.addModifier(accidental, i);
    });
    // each note in its own color: the one being moved, the wrong one of a chord
    sorted.forEach((n, i) => chord.setKeyStyle(i, { fillStyle: n.color, strokeStyle: n.color }));
    chord.setLedgerLineStyle({ fillStyle: lineColor, strokeStyle: lineColor, lineWidth: 1.6 });
    return chord;
  };
  const single = (drawn: DrawnNote) => {
    const { note, color, stem, figure } = drawn;
    const { letter } = note.note;
    const native = nativeStem(drawn);
    const staveNote = new StaveNote({
      keys: [`${letter.toLowerCase()}/${note.octave}`],
      // a head with a stem drawn apart is a semínima's (filled) or a mínima's (open)
      duration: figure
        ? native
          ? FIGURE_CODE[figure]
          : figure === 'half'
            ? 'h'
            : 'q'
        : stem === undefined
          ? 'w'
          : 'q',
      clef: drawing.clef ?? 'treble',
      ...(native ? { stemDirection: native.direction === 'up' ? 1 : -1 } : {}),
    });
    const symbol = signOf(drawn);
    if (symbol) staveNote.addModifier(new Accidental(symbol), 0);
    staveNote.setStyle({ fillStyle: color, strokeStyle: color });
    staveNote.setLedgerLineStyle({ fillStyle: lineColor, strokeStyle: lineColor, lineWidth: 1.6 });
    return staveNote;
  };
  const staveNotes = together ? [chordOf()] : drawing.notes.map(single);
  if (drawing.notes.some((n) => n.barAfter)) {
    const tickables = staveNotes.flatMap((n, i) =>
      drawing.notes[i]?.barAfter ? [n, new BarNote(BarlineType.SINGLE)] : [n],
    );
    const voice = new Voice().setMode(Voice.Mode.SOFT).addTickables(tickables);
    new Formatter().joinVoices([voice]).formatToStave([voice], stave);
    voice.draw(context, stave);
  } else if (drawing.between) {
    // notes at the same distance, whatever their signs: the names and the words between them need it
    const voice = new Voice().setMode(Voice.Mode.SOFT).addTickables(staveNotes);
    new Formatter().joinVoices([voice]).formatToStave([voice], stave);
    const start = stave.getNoteStartX() + CLEF_TO_SIGN;
    const place = (width - start) / staveNotes.length;
    staveNotes.forEach((n, i) => {
      const middle = start + place * (i + 0.5);
      n.setStave(stave);
      const tick = n.checkTickContext();
      tick.setX(tick.getX() + middle - (n.getAbsoluteX() + n.getGlyphWidth() / 2));
    });
    voice.draw(context, stave);
  } else if (staveNotes.length > 0) Formatter.FormatAndDraw(context, stave, staveNotes);

  const svg = container.querySelector('svg');
  if (!svg) return;
  if (header) drawHeader(svg, stave, header, drawing.key ?? [], drawing.time, lineColor);

  const minSize = drawing.screenWidth ? (MIN_TEXT_PX * width) / drawing.screenWidth : 0;
  // the numbers stay at 16px, so they never touch each other
  const textSize = numbers ? minSize || TEXT_SIZE : Math.max(TEXT_SIZE, minSize);
  const textFont = drawing.textFont ?? getComputedStyle(document.body).fontFamily;
  // the middle of the text on the line
  const middle = textSize * 0.36;
  // not `getSVGElement()`: it only finds drawings already on the page
  const groups = [...svg.querySelectorAll<SVGGElement>('.vf-stavenote')];
  drawing.notes.forEach((drawn, i) => {
    const { opacity, label, upperLabel, stem, oldStem, color } = drawn;
    // in a chord every note has the same attack, and its own head
    const staveNote = staveNotes[together ? 0 : i]!;
    const group = groups[together ? 0 : i];
    if (drawn.outlined) {
      const head = staveNote.noteHeads[together ? sorted.indexOf(drawn) : 0]!;
      const ring = document.createElementNS(SVG, 'ellipse');
      const attributes = {
        class: 'note-outline',
        cx: head.getAbsoluteX() + head.getWidth() / 2,
        cy: staveNote.getYs()[together ? sorted.indexOf(drawn) : 0]!,
        rx: 13,
        ry: 8,
        fill: 'none',
        stroke: drawing.outlineColor ?? color,
        'stroke-width': 2,
      };
      for (const [name, value] of Object.entries(attributes)) ring.setAttribute(name, String(value));
      svg.append(ring);
    }
    if (stem !== undefined && group && !nativeStem(drawn)) {
      // our own stem: VexFlow has no stem on the wrong side
      group.querySelector('.vf-stem')?.remove();
      const head = {
        left: staveNote.getNoteHeadBeginX(),
        right: staveNote.getNoteHeadEndX(),
        y: staveNote.getYs()[0]!,
      };
      if (oldStem) addStem(group, oldStem, head, color, true);
      if (stem) addStem(group, stem, head, color, false);
    }
    if (opacity !== undefined && !together) group?.setAttribute('opacity', String(opacity));
    if (label) {
      const x = staveNote.getAbsoluteX() + staveNote.getGlyphWidth() / 2;
      const y = room?.textY[0] ?? BOTTOM_LINE + (stems ? STEM_MARGIN + 6 : TEXT_BELOW[String(tall)]!);
      addText(svg, textFont, textSize, label, x, y, lineColor);
      if (upperLabel && room?.textY[1]) addText(svg, textFont, textSize, upperLabel, x, room.textY[1], lineColor);
    }
  });
  const middles = staveNotes.map((n) => n.getAbsoluteX() + n.getGlyphWidth() / 2);
  if (room && !together) {
    drawing.notes.forEach((drawn, i) => {
      if (!drawn.framed) return;
      const gap = Math.min(...middles.slice(1).map((x, k) => x - middles[k]!));
      addFrame(
        svg,
        middles[i]!,
        gap,
        room.textY.at(-1)! - textSize,
        room.textY[0]!,
        drawing.outlineColor ?? drawn.color,
      );
    });
    drawing.between?.forEach(({ text, low }, i) => {
      const y = room.betweenY[low ? 1 : 0];
      const [before, after] = [middles[i], middles[i + 1]];
      if (y === undefined || before === undefined || after === undefined) return;
      addText(svg, textFont, textSize, text, (before + after) / 2, y, drawing.betweenColor ?? lineColor);
    });
  }
  if (header && drawing.regions) {
    const { clef, key, time, local } = drawing.regions;
    const y = BOTTOM_LINE + TEXT_BELOW[String(tall)]!;
    const signs = drawing.key?.length ?? 0;
    const firstNote = staveNotes[0];
    const at: [number | undefined, number][] = [
      [clef, header.clef + 18],
      // under the middle of the key signature, whatever its number of signs
      [key, signs > 0 ? (keySignX(header, 0) + keySignX(header, signs - 1)) / 2 : header.key + 6],
      [time, header.time + 12],
      [local, firstNote ? firstNote.getAbsoluteX() - 6 : header.time],
    ];
    for (const [number, x] of at)
      if (number !== undefined) addText(svg, textFont, textSize, String(number), x, y, lineColor);
  }
  if (drawing.litLine) {
    const line = document.createElementNS(SVG, 'line');
    const y = String(stave.getYForLine(5 - drawing.litLine.number));
    const attributes = { x1: '0', x2: String(width), y1: y, y2: y, stroke: drawing.litLine.color, 'stroke-width': '3' };
    for (const [name, value] of Object.entries(attributes)) line.setAttribute(name, value);
    // over the line of the staff, under the clef
    svg.insertBefore(line, svg.querySelector(':scope > .vf-clef, :scope > .vf-stavenote'));
  }
  if (numbers) {
    const lines = numbers === 'lines';
    const x = lines ? margin / 2 : margin + (width - margin) / 2;
    for (let n = 1; n <= (lines ? 5 : 4); n++) {
      // VexFlow counts the lines from the top, from 0; a space is half way to the next line
      const y = stave.getYForLine(lines ? 5 - n : 4.5 - n);
      addText(svg, textFont, textSize, String(n), x, y + middle, lineColor);
    }
  }

  svg.setAttribute('viewBox', `0 ${view.top} ${width} ${view.height}`);
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';
  // the highest note ends right on the edge of the drawing: its antialiasing needs the next pixel
  svg.style.overflow = 'visible';
  svg.style.clipPath = `inset(-${EDGE_PX}px 0)`;
}
