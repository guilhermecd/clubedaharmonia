import type { Clef, PitchedNote } from '@clube/theory';

export interface StaffDrawing {
  note: PitchedNote;
  clef: Clef;
  /** CSS colors for the lines and clef, and for the note. */
  lineColor: string;
  noteColor: string;
}

/** Drawing area in VexFlow units (10 units between staff lines). Scaled by CSS to the card width. */
export const STAFF_VIEWBOX = { x: 0, y: 20, width: 180, height: 84 };

/**
 * Draws a staff with a clef and one whole note into the container, as SVG.
 * VexFlow (with the Bravura music font embedded, no network) loads only when the first staff is drawn.
 */
export async function drawStaff(container: HTMLElement, drawing: StaffDrawing): Promise<void> {
  const { Accidental, Formatter, Renderer, Stave, StaveNote } = await import('vexflow/bravura');
  await document.fonts?.load('30px Bravura');

  container.replaceChildren();
  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(STAFF_VIEWBOX.width, STAFF_VIEWBOX.y + STAFF_VIEWBOX.height);
  const context = renderer.getContext();
  context.setFillStyle(drawing.lineColor);
  context.setStrokeStyle(drawing.lineColor);

  const stave = new Stave(0, 0, STAFF_VIEWBOX.width);
  stave.addClef(drawing.clef).setContext(context).draw();

  const { letter, accidental } = drawing.note.note;
  const staveNote = new StaveNote({
    keys: [`${letter.toLowerCase()}/${drawing.note.octave}`],
    duration: 'w',
    clef: drawing.clef,
  });
  if (accidental !== 0) {
    const symbol = { '-2': 'bb', '-1': 'b', '1': '#', '2': '##' }[String(accidental)] ?? '';
    staveNote.addModifier(new Accidental(symbol), 0);
  }
  staveNote.setStyle({ fillStyle: drawing.noteColor, strokeStyle: drawing.noteColor });
  staveNote.setLedgerLineStyle({ fillStyle: drawing.lineColor, strokeStyle: drawing.lineColor, lineWidth: 1.6 });
  Formatter.FormatAndDraw(context, stave, [staveNote]);

  const svg = container.querySelector('svg');
  if (svg) {
    svg.setAttribute('viewBox', `${STAFF_VIEWBOX.x} ${STAFF_VIEWBOX.y} ${STAFF_VIEWBOX.width} ${STAFF_VIEWBOX.height}`);
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.width = '100%';
    svg.style.height = 'auto';
    svg.style.display = 'block';
  }
}
