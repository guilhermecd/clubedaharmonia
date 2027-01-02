import type { MeterScore, NoteName } from '@clube/games';
import {
  type Clef,
  type MeterNote,
  type PitchedNote,
  beatBeams,
  hasStem,
  noteAtStep,
  signOfAccidental,
  staffPosition,
} from '@clube/theory';
import { type HeaderPlaces, drawHeader, headerWidth, placeHeader } from './key-drawing';
import { type DrawingView, FIGURE_CODE, type PlacedSign, SIGN_CODE, withSigns } from './staff-drawing';

/**
 * T6 · How a written stretch is drawn (sheet T6, "Representação"): a rhythm line (one line, five
 * when a pausa de semibreve or de mínima needs them to be read) or a treble staff; the time
 * signature after the clef (numbers, C or C cortado), single bar lines between the measures and a
 * final one at the end; dots, ties and beams of the colcheias of each beat. What a question points
 * at is marked around it (the tied pair, a bar line, a "?", numbered places), never by the size
 * or the color of the notes, so nothing tells the answer.
 */
export interface MeterDrawing {
  score: MeterScore;
  /** Color of the notes and lines. */
  color: string;
  /** Color of the marks (outline, "?", numbered places). */
  markColor: string;
  /** Width in VexFlow units (`meterWidth`). */
  width: number;
  /** E4: a bar line drawn at this numbered place (the one chosen, or the right one after the answer). */
  barAt?: number | undefined;
  /** T9 (AC53, AC55): how a name under a note is written (Dó-Ré-Mi with its sign). */
  nameOf: (name: NoteName) => string;
}

const TOP_LINE = 40;
/** Top shown, in VexFlow units: room for the stems up, the clef and the outline of a pair. */
const VIEW_TOP = 12;
/** Height shown: the staff and the stems down; a row of numbered places under it when there is one. */
export const meterHeight = (score: MeterScore): number =>
  score.slots || score.labels ? 106 : hasChords(score) ? 100 : 88;
/** The signs printed before the notes, each at its place. */
function signsOf({ clef, notes }: MeterScore): PlacedSign[] {
  if (!clef) return [];
  return notes.flatMap(({ pitch, sign = 'none', above = [] }) => [
    ...(pitch ? [{ step: staffPosition(pitch, clef).step, sign }] : []),
    ...above.map((p) => ({ step: staffPosition(p, clef).step, sign: signOfAccidental(p.note.accidental) })),
  ]);
}
/** The part shown: the height above, and more only when a sign would be cut. */
export const meterView = (score: MeterScore): DrawingView =>
  withSigns({ top: VIEW_TOP, height: meterHeight(score) }, signsOf(score));
/** A chord reaches further from the staff than a melody: its lowest note keeps its ledger lines. */
const hasChords = (score: MeterScore) => score.notes.some((n) => n.above);
const GAP = 10;
const BOTTOM_LINE = TOP_LINE + 4 * GAP;

const PER_NOTE = 32;
const PER_DOT = 8;
/** Room for a sign (♯ ♭ ♮) before a note (T7.6). */
const PER_SIGN = 12;
const PER_BAR = 14;
const CLEF = 34;
const METER = 26;
const ENDS = 18;

/** The width a stretch needs, in units. */
export function meterWidth(score: MeterScore): number {
  const notes = score.notes.length + (score.gap === undefined ? 0 : 1);
  const dots = score.notes.filter((n) => n.dotted).length;
  return (
    ENDS +
    (score.clef ? CLEF : 0) +
    (score.key ? headerWidth(score.key.length, Boolean(score.time)) : score.time ? METER : 0) +
    // T9 (AC53, AC55): a name under each note needs a little more room
    (score.labels ? 10 * score.notes.length : 0) +
    PER_NOTE * Math.max(notes, score.fullRest ? 3 : 1) +
    PER_DOT * dots +
    PER_SIGN * score.notes.filter((n) => n.sign && n.sign !== 'none').length +
    PER_SIGN * score.notes.flatMap((n) => n.above ?? []).filter((n) => n.note.accidental !== 0).length +
    PER_BAR * score.bars.length
  );
}

/** True when a rest needs the five lines (semibreve hangs from the 4th, mínima sits on the 3rd). */
const needsLines = (score: MeterScore) =>
  Boolean(score.clef) || score.notes.some((n) => n.rest && (n.figure === 'whole' || n.figure === 'half'));

/** VexFlow's name of a place: letter and octave. */
const keyAt = (p: PitchedNote) => `${p.note.letter.toLowerCase()}/${p.octave}`;
/** The middle line, and the 4th one, where a semibreve rest hangs: the same lines in every clef. */
const MIDDLE_LINE = 4;
const FOURTH_LINE = 6;

const keyOf = (n: MeterNote, clef: Clef | undefined) =>
  n.rest
    ? keyAt(noteAtStep(n.figure === 'whole' ? FOURTH_LINE : MIDDLE_LINE, clef ?? 'treble'))
    : clef && n.pitch
      ? keyAt(n.pitch)
      : 'b/4';

/** The keys of an attack, from the lowest: one note, or the notes of a chord. */
const keysOf = (n: MeterNote, clef: Clef | undefined): string[] => [
  keyOf(n, clef),
  ...(clef ? (n.above ?? []) : []).map(keyAt),
];

const SVG = 'http://www.w3.org/2000/svg';
function add(svg: SVGSVGElement, tag: string, attributes: Record<string, string | number>, text?: string) {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, String(value));
  if (text !== undefined) {
    el.textContent = text;
    el.style.fontFamily = getComputedStyle(document.body).fontFamily;
  }
  svg.append(el);
  return el;
}

/** Draws a written stretch into the container, as SVG (VexFlow with Bravura, loaded with the first drawing). */
export async function drawMeter(container: HTMLElement, drawing: MeterDrawing): Promise<void> {
  const {
    Accidental,
    BarNote,
    BarlineType,
    Beam,
    Dot,
    Formatter,
    GhostNote,
    Renderer,
    Stave,
    StaveNote,
    StaveTie,
    Voice,
  } = await import('vexflow/bravura');
  await document.fonts?.load('30px Bravura');
  const { score, color, markColor, width, barAt } = drawing;
  container.replaceChildren();
  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG);
  const view = meterView(score);
  renderer.resize(width, view.top + view.height + 8);
  const context = renderer.getContext();
  context.setFillStyle(color);
  context.setStrokeStyle(color);

  const stave = new Stave(0, 0, width);
  stave.setBegBarType(BarlineType.NONE);
  stave.setEndBarType(score.end === 'final' ? BarlineType.END : BarlineType.NONE);
  const five = needsLines(score);
  // a rhythm line: the middle line alone
  stave.setConfigForLines(Array.from({ length: 5 }, (_, i) => ({ visible: five || i === 2 })));
  if (score.clef) stave.addClef(score.clef);
  // T9: clef, key signature, time signature (drawn by `drawHeader`, so the order is always this one)
  const header: HeaderPlaces | undefined = score.key
    ? placeHeader(stave, score.key.length, Boolean(score.time))
    : undefined;
  if (score.time && !header) {
    const sign = score.sign === 'common' ? 'C' : score.sign === 'cut' ? 'C|' : `${score.time.beats}/${score.time.unit}`;
    stave.addTimeSignature(sign);
  }
  stave.setContext(context).draw();

  const staff = Boolean(score.clef);
  const made = score.notes.map((n) => {
    const note = new StaveNote({
      keys: keysOf(n, score.clef),
      duration: `${FIGURE_CODE[n.figure]}${n.rest ? 'r' : ''}`,
      clef: score.clef ?? 'treble',
      // a rhythm line keeps every stem up; on the staff the stem follows the height
      ...(!n.rest && hasStem(n.figure) && !staff ? { stemDirection: 1 } : {}),
      ...(!staff ? {} : { autoStem: !n.rest }),
      ...(score.fullRest ? { alignCenter: true } : {}),
    });
    if (n.dotted) Dot.buildAndAttach([note], { all: true });
    // T7.6: the sign as printed (the sound comes from the bar, never from the drawing)
    if (staff && n.sign && SIGN_CODE[n.sign]) note.addModifier(new Accidental(SIGN_CODE[n.sign]), 0);
    if (staff)
      n.above?.forEach((p, i) => {
        const code = SIGN_CODE[signOfAccidental(p.note.accidental)];
        if (code) note.addModifier(new Accidental(code), i + 1);
      });
    note.setStyle({ fillStyle: color, strokeStyle: color });
    note.setLedgerLineStyle({ fillStyle: color, strokeStyle: color, lineWidth: 1.6 });
    return note;
  });
  const bars = new Set(score.bars);
  const ghost = score.gap === undefined ? undefined : new GhostNote('q');
  const tickables = made.flatMap((note, i) => [
    ...(ghost && score.gap === i ? [ghost] : []),
    ...(bars.has(i) && i > 0 ? [new BarNote(BarlineType.SINGLE)] : []),
    note,
  ]);
  if (ghost && score.gap === made.length) tickables.push(ghost);
  const barNotes = tickables.filter((t): t is InstanceType<typeof BarNote> => t instanceof BarNote);
  // beams before drawing, so the colcheias joined lose their flags: the ones asked (E5), or each beat's
  const groups = score.beams ?? (score.time ? beatBeams(score.notes, score.time) : []);
  const beams = groups.flatMap((group) => {
    const beamed = group.flatMap((i) => (made[i] ? [made[i]] : []));
    return beamed.length > 1 ? [new Beam(beamed)] : [];
  });
  if (tickables.length > 0) {
    // bar lines and the "?" are tickables too: one soft voice, so any length of bar fits
    const voice = new Voice().setMode(Voice.Mode.SOFT).addTickables(tickables);
    new Formatter().joinVoices([voice]).formatToStave([voice], stave);
    voice.draw(context, stave);
  }

  for (const beam of beams) beam.setContext(context).draw();
  // ties: one sound
  score.notes.forEach((n, i) => {
    if (!n.tie || !made[i + 1]) return;
    new StaveTie({ firstNote: made[i]!, lastNote: made[i + 1]!, firstIndexes: [0], lastIndexes: [0] })
      .setContext(context)
      .draw();
  });

  const svg = container.querySelector('svg');
  if (!svg) return;
  if (header) {
    const signs = score.key!.map((s) => ({ ...s, color }));
    drawHeader(svg, stave, header, signs, score.time, color);
  }
  const mark = { fill: 'none', stroke: markColor, 'stroke-width': 2.5 };
  // the tied pair asked about: one outline around both
  if (score.pair !== undefined && made[score.pair] && made[score.pair + 1]) {
    const left = made[score.pair]!.getAbsoluteX() - 8;
    const right = made[score.pair + 1]!.getAbsoluteX() + made[score.pair + 1]!.getGlyphWidth() + 14;
    add(svg, 'rect', {
      ...mark,
      x: left,
      y: TOP_LINE - 26,
      width: right - left,
      height: BOTTOM_LINE - TOP_LINE + 40,
      rx: 8,
    });
  }
  // T7.6: the note asked about, outlined (never bigger nor in another color)
  if (score.marked !== undefined && made[score.marked]) {
    const note = made[score.marked]!;
    const left =
      note.getAbsoluteX() - (score.notes[score.marked]!.sign && score.notes[score.marked]!.sign !== 'none' ? 20 : 8);
    const right = note.getAbsoluteX() + note.getGlyphWidth() + 8;
    add(svg, 'rect', {
      ...mark,
      x: left,
      y: TOP_LINE - 26,
      width: right - left,
      height: BOTTOM_LINE - TOP_LINE + 40,
      rx: 8,
    });
  }
  // the bar line asked about
  if (score.markedBar !== undefined) {
    const x =
      score.markedBar === 'end' ? width - 4 : (barNotes[score.bars.indexOf(score.markedBar)]?.getAbsoluteX() ?? 0) + 1;
    add(svg, 'rect', { ...mark, x: x - 9, y: TOP_LINE - 10, width: 18, height: BOTTOM_LINE - TOP_LINE + 20, rx: 6 });
  }
  // the "?" of the missing figure
  if (ghost) {
    const x = ghost.getAbsoluteX();
    add(svg, 'rect', { ...mark, 'stroke-dasharray': '5 4', x: x - 4, y: TOP_LINE - 4, width: 24, height: 48, rx: 5 });
    add(
      svg,
      'text',
      { x: x + 8, y: TOP_LINE + 28, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 800, fill: markColor },
      '?',
    );
  }
  // numbered places between the notes (E4: where the bar line goes)
  score.slots?.forEach((after, i) => {
    const before = made[after - 1]!;
    const next = made[after];
    const x = next
      ? (before.getAbsoluteX() + before.getGlyphWidth() + next.getAbsoluteX()) / 2 + 2
      : before.getAbsoluteX() + 24;
    if (barAt === i)
      add(svg, 'line', { x1: x, x2: x, y1: TOP_LINE, y2: BOTTOM_LINE, stroke: color, 'stroke-width': 2 });
    add(svg, 'circle', { ...mark, cx: x, cy: BOTTOM_LINE + 18, r: 11 });
    add(
      svg,
      'text',
      { x, y: BOTTOM_LINE + 24, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800, fill: color },
      String(i + 1),
    );
  });

  // T9 (AC53, AC55): each note numbered over it, and its name under it
  score.labels?.forEach((name, i) => {
    const note = made[i];
    if (!note) return;
    const x = note.getAbsoluteX() + note.getGlyphWidth() / 2;
    const font = { 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: color };
    add(svg, 'text', { ...font, x, y: VIEW_TOP + 10 }, String(i + 1));
    if (name) add(svg, 'text', { ...font, x, y: BOTTOM_LINE + 24 }, drawing.nameOf(name));
  });

  svg.setAttribute('viewBox', `0 ${view.top} ${width} ${view.height}`);
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';
}
