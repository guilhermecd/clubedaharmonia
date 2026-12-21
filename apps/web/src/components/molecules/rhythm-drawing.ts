import { type RhythmGroup, hasStem, isBeamable } from '@clube/theory';
import { FIGURE_CODE } from './staff-drawing';

/**
 * T5 · How a line of figures and rests is drawn (sheet T5, "Representação"): figures without a
 * staff (the lines are there, hidden, so every figure sits where it would); the pausas de
 * semibreve and mínima on five lines without a clef, the semibreve's under the 4th line, the
 * mínima's over the 3rd, so they can be told apart. Colcheias and semicolcheias side by side in
 * one group share a beam; alone, each has its flag.
 */
export interface RhythmDrawing {
  /** The line, in order; a group of 2 colcheias is one group with `count` 2. */
  groups: readonly RhythmGroup[];
  /** Color of the figures and of the lines when they show. */
  color: string;
  /** The way of the stems. */
  stem: 'up' | 'down';
  /** Width in VexFlow units. */
  width: number;
  /** A figure or rest stepping back, by its place in the line (while another one sounds). */
  faded?: ReadonlySet<number> | undefined;
}

/** Units between the staff lines, and the top line. */
const GAP = 10;
const TOP_LINE = 40;
/**
 * Height shown, in units: from the top of a stem up (with its flags) to just under the staff;
 * for stems down, the same height moved down. Tight, so the figures are as big as their room.
 */
export const RHYTHM_HEIGHT = 72;
const VIEW_TOP = { up: TOP_LINE - 24, down: TOP_LINE - 6 } as const;
/** Width of each figure, in units, and of the ends of the line. */
const PER_FIGURE = 30;
const ENDS = 16;

/** The width a line needs, in units. */
export const rhythmWidth = (groups: readonly RhythmGroup[]): number =>
  ENDS + PER_FIGURE * groups.reduce((n, g) => n + g.count, 0);

/** True when the line has a rest that needs the five lines to be read. */
export const needsLines = (groups: readonly RhythmGroup[]): boolean =>
  groups.some((g) => g.rest && (g.figure === 'whole' || g.figure === 'half'));

/**
 * Draws a line of figures and rests into the container, as SVG (VexFlow with Bravura, loaded
 * with the first drawing).
 */
export async function drawRhythm(container: HTMLElement, drawing: RhythmDrawing): Promise<void> {
  const { BarlineType, Beam, Formatter, Renderer, Stave, StaveNote } = await import('vexflow/bravura');
  await document.fonts?.load('30px Bravura');
  const { groups, color, stem, width, faded } = drawing;
  container.replaceChildren();
  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(width, TOP_LINE + 4 * GAP + 2 * RHYTHM_HEIGHT);
  const context = renderer.getContext();
  context.setFillStyle(color);
  context.setStrokeStyle(color);
  const stave = new Stave(0, 0, width);
  // no bar line at either end: a line of figures, not a measure
  stave.setBegBarType(BarlineType.NONE);
  stave.setEndBarType(BarlineType.NONE);
  const lines = needsLines(groups);
  stave.setConfigForLines(Array.from({ length: 5 }, () => ({ visible: lines })));
  stave.setContext(context).draw();

  const beams: InstanceType<typeof Beam>[] = [];
  const notes = groups.flatMap((group) => {
    const made = Array.from({ length: group.count }, () => {
      const note = new StaveNote({
        keys: ['b/4'],
        duration: `${FIGURE_CODE[group.figure]}${group.rest ? 'r' : ''}`,
        ...(!group.rest && hasStem(group.figure) ? { stemDirection: stem === 'up' ? 1 : -1 } : {}),
      });
      note.setStyle({ fillStyle: color, strokeStyle: color });
      return note;
    });
    if (!group.rest && group.count > 1 && isBeamable(group.figure)) beams.push(new Beam(made));
    return made;
  });
  Formatter.FormatAndDraw(context, stave, notes);
  for (const beam of beams) beam.setContext(context).draw();

  const svg = container.querySelector('svg');
  if (!svg) return;
  if (faded) {
    const drawn = [...svg.querySelectorAll<SVGGElement>('.vf-stavenote')];
    faded.forEach((i) => drawn[i]?.setAttribute('opacity', '0.35'));
  }
  svg.setAttribute('viewBox', `0 ${VIEW_TOP[stem]} ${width} ${RHYTHM_HEIGHT}`);
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';
}
