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
  /** Numbers next to the 5 lines (left) and the 4 spaces (right), with a word under each side. */
  numbers?: { lines: string; spaces: string } | undefined;
}

/** Units between staff lines, and where the top and the bottom line are drawn. */
const GAP = 10;
const TOP_LINE = 40;
const BOTTOM_LINE = TOP_LINE + 4 * GAP;
/** First unit shown: what VexFlow leaves above the staff is cut. */
const VIEW_TOP = 20;
/** Text size in units on a card 1.8× as big as the drawing, and the smallest size on screen, in px. */
const TEXT_SIZE = 9;
const MIN_TEXT_PX = 16;

/** Height shown, in units: with words under the staff it is taller. */
export function staffHeight(withText: boolean): number {
  return withText ? 100 : 84;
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

  const { width, lineColor, numbers } = drawing;
  const withText = Boolean(numbers) || drawing.notes.some((n) => n.label);
  container.replaceChildren();
  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(width, VIEW_TOP + staffHeight(withText));
  const context = renderer.getContext();
  context.setFillStyle(lineColor);
  context.setStrokeStyle(lineColor);

  // the numbers stand outside the lines
  const margin = numbers ? 24 : 0;
  const stave = new Stave(margin, 0, width - 2 * margin);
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

  const textSize = Math.max(TEXT_SIZE, drawing.screenWidth ? (MIN_TEXT_PX * width) / drawing.screenWidth : 0);
  // the middle of the text on the line
  const middle = textSize * 0.36;
  drawing.notes.forEach(({ opacity, label }, i) => {
    const staveNote = staveNotes[i]!;
    if (opacity !== undefined) staveNote.getSVGElement()?.setAttribute('opacity', String(opacity));
    if (label) {
      const x = staveNote.getAbsoluteX() + staveNote.getGlyphWidth() / 2;
      addText(svg, textSize, label, x, BOTTOM_LINE + 32, lineColor);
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
    const left = margin / 2;
    const right = width - margin / 2;
    for (let n = 1; n <= 5; n++)
      addText(svg, textSize, String(n), left, BOTTOM_LINE - (n - 1) * GAP + middle, lineColor);
    for (let n = 1; n <= 4; n++)
      addText(svg, textSize, String(n), right, BOTTOM_LINE - (n - 0.5) * GAP + middle, lineColor);
    addText(svg, textSize, numbers.lines, left + 8, BOTTOM_LINE + 20, lineColor);
    addText(svg, textSize, numbers.spaces, right - 12, BOTTOM_LINE + 20, lineColor);
  }

  svg.setAttribute('viewBox', `0 ${VIEW_TOP} ${width} ${staffHeight(withText)}`);
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';
}
