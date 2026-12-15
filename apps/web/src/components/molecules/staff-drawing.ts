import type { Clef, PitchedNote } from '@clube/theory';

/** A note to draw: whole note (no stem), with its color and, if any, a word under it. */
export interface DrawnNote {
  note: PitchedNote;
  color: string;
  /** Less than 1: the note steps back while another one sounds. */
  opacity?: number;
  /** "1", "2", "pedida": written under the staff. */
  label?: string | undefined;
}

export type StaffNumbers = 'lines' | 'spaces';

export interface StaffDrawing {
  notes: readonly DrawnNote[];
  /** null: a staff without a clef (T3.1). */
  clef: Clef | null;
  /** Color of the lines and the clef. */
  lineColor: string;
  /** Width in VexFlow units: the card (180) or a small answer (150). */
  width: number;
  /** Width on the screen, in px: keeps the text at 16px or more on a small card. */
  screenWidth?: number;
  /** A line shown in another color: 1 to 5, from the bottom. */
  litLine?: { number: number; color: string } | undefined;
  /** Numbers from the bottom: beside the 5 lines, or inside the 4 spaces. */
  numbers?: StaffNumbers | undefined;
  /** Room for 2 ledger lines above and below. */
  tall?: boolean | undefined;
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
/** Text size in units on a card 1.8× as big as the drawing, and the smallest size on screen, in px. */
const TEXT_SIZE = 9;
const MIN_TEXT_PX = 16;

/** Units above and below a numbered staff, which has no clef and no notes. */
const NUMBERED_MARGIN = 8;

/** Height shown, in units: with words under the staff it is taller. */
export function staffHeight(withText: boolean, numbers?: StaffNumbers, tall = false): number {
  if (numbers) return 4 * GAP + 2 * NUMBERED_MARGIN;
  return (withText ? 100 : 84) + (tall ? VIEW_TOP - TALL_VIEW_TOP + TALL_EXTRA : 0);
}

const SVG = 'http://www.w3.org/2000/svg';

function addText(svg: SVGElement, size: number, text: string, x: number, y: number, color: string) {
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
  el.style.fontFamily = getComputedStyle(document.body).fontFamily;
  svg.append(el);
}

/**
 * Draws a staff, with or without a clef, and 0 to 7 whole notes into the container, as SVG.
 * VexFlow (with the Bravura music font embedded, no network) loads only when the first staff is drawn.
 */
export async function drawStaff(container: HTMLElement, drawing: StaffDrawing): Promise<void> {
  const { Accidental, Formatter, Renderer, Stave, StaveNote } = await import('vexflow/bravura');
  await document.fonts?.load('30px Bravura');

  const { width, lineColor, numbers, tall = false } = drawing;
  const withText = drawing.notes.some((n) => n.label);
  container.replaceChildren();
  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(width, VIEW_TOP + staffHeight(withText, undefined, tall));
  const context = renderer.getContext();
  context.setFillStyle(lineColor);
  context.setStrokeStyle(lineColor);

  // room for the numbers on the left of the lines; the same on both numbered staves
  const margin = numbers ? 14 : 0;
  const stave = new Stave(margin, 0, width - margin);
  if (drawing.clef) stave.addClef(drawing.clef);
  stave.setContext(context).draw();

  const staveNotes = drawing.notes.map(({ note, color }) => {
    const { letter, accidental } = note.note;
    const staveNote = new StaveNote({
      keys: [`${letter.toLowerCase()}/${note.octave}`],
      duration: 'w',
      clef: drawing.clef ?? 'treble',
    });
    if (accidental !== 0) {
      const symbol = { '-2': 'bb', '-1': 'b', '1': '#', '2': '##' }[String(accidental)] ?? '';
      staveNote.addModifier(new Accidental(symbol), 0);
    }
    staveNote.setStyle({ fillStyle: color, strokeStyle: color });
    staveNote.setLedgerLineStyle({ fillStyle: lineColor, strokeStyle: lineColor, lineWidth: 1.6 });
    return staveNote;
  });
  if (staveNotes.length > 0) Formatter.FormatAndDraw(context, stave, staveNotes);

  const svg = container.querySelector('svg');
  if (!svg) return;

  const minSize = drawing.screenWidth ? (MIN_TEXT_PX * width) / drawing.screenWidth : 0;
  // the numbers stay at 16px, so they never touch each other
  const textSize = numbers ? minSize || TEXT_SIZE : Math.max(TEXT_SIZE, minSize);
  // the middle of the text on the line
  const middle = textSize * 0.36;
  // not `getSVGElement()`: it only finds drawings already on the page
  const groups = [...svg.querySelectorAll<SVGGElement>('.vf-stavenote')];
  drawing.notes.forEach(({ opacity, label }, i) => {
    const staveNote = staveNotes[i]!;
    if (opacity !== undefined) groups[i]?.setAttribute('opacity', String(opacity));
    if (label) {
      const x = staveNote.getAbsoluteX() + staveNote.getGlyphWidth() / 2;
      addText(svg, textSize, label, x, BOTTOM_LINE + 32 + (tall ? TALL_EXTRA : 0), lineColor);
    }
  });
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
      addText(svg, textSize, String(n), x, y + middle, lineColor);
    }
  }

  const top = numbers ? TOP_LINE - NUMBERED_MARGIN : tall ? TALL_VIEW_TOP : VIEW_TOP;
  svg.setAttribute('viewBox', `0 ${top} ${width} ${staffHeight(withText, numbers, tall)}`);
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';
}
