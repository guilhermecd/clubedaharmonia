import type { MeterScore } from '@clube/games';
import {
  type Clef,
  type KeySignSymbol,
  type PrintedSign,
  type Stem,
  accidentalOfSign,
  formatNote,
  noteAtStep,
} from '@clube/theory';
import { createRoot } from 'react-dom/client';
import { MeterScoreView } from '../../src/components/molecules/MeterScoreView';
import { Staff } from '../../src/components/molecules/Staff';
import type { StaffRoom, TallStaff } from '../../src/components/molecules/staff-drawing';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
type StemDirection = Stem['direction'];

/** A staff as a game shows it: its size, the room it asks for, and what is written under the notes. */
export interface StaffCase {
  name: string;
  /** Width on the screen, in px. */
  width: number;
  option?: boolean;
  oneNote?: boolean;
  tall?: TallStaff;
  labels?: boolean;
  /** T4.8: each note with a stem this way. */
  stem?: StemDirection;
  /** T9: the key signature after the clef, by place; `compact`, a staff with only its header. */
  keySigns?: KeySignSymbol[];
  compact?: boolean;
  /** T10: the notes of a staff sound together, one chord. */
  together?: boolean;
  /** Laboratório: room set by the screen, a long row, no card, and under each note its name (and its degree). */
  room?: StaffRoom;
  row?: boolean;
  /** Two notes side by side, in a short staff. */
  narrow?: boolean;
  /** A word between each note and the next. */
  between?: boolean;
  bare?: boolean;
  /** Every note with this sign before it. */
  sign?: PrintedSign;
  /** Notes by place: steps above the bottom line. One staff for each list. */
  staves: number[][];
}

/** The note of a place, with a sign. */
const signed = (step: number, clef: Clef, sign: PrintedSign = 'none') => {
  const natural = noteAtStep(step, clef);
  return { ...natural, note: { ...natural.note, accidental: accidentalOfSign(sign) ?? 0 } };
};

/** Draws every staff of a case, one under the other, far enough apart to see what goes out of each one. */
function show(
  clef: Clef,
  {
    width,
    option,
    oneNote,
    tall,
    labels,
    stem,
    keySigns,
    compact,
    together,
    room,
    row,
    narrow,
    between,
    bare,
    sign,
    staves,
  }: StaffCase,
) {
  const written = (step: number, i: number) => {
    const note = signed(step, clef, sign);
    const name = formatNote(note.note, { naming: 'solfege' });
    return { note, ...(sign ? { sign } : {}), ...(room?.textLines ? { label: name, upperLabel: ROMAN[i % 8]! } : {}) };
  };
  newPage().render(
    staves.map((steps) => (
      <div key={steps.join()} data-steps={steps.join(' ')} style={{ width }}>
        <Staff
          clef={clef}
          label={`staff ${steps.join(' ')}`}
          notes={steps.map((step, i) => ({
            ...written(step, i),
            ...(labels ? { label: String(i + 1) } : {}),
            ...(stem ? { stem: { direction: stem, side: stem === 'up' ? 'right' : 'left' } as const } : {}),
          }))}
          {...(option ? { option } : {})}
          {...(oneNote ? { oneNote } : {})}
          {...(tall ? { tall } : {})}
          {...(keySigns ? { keySigns } : {})}
          {...(compact ? { compact } : {})}
          {...(together ? { together } : {})}
          {...(room ? { room } : {})}
          {...(row ? { row } : {})}
          {...(narrow ? { narrow } : {})}
          {...(between
            ? { between: steps.slice(1).map((_, i) => ({ text: i === 5 ? 'T+ST' : 'ST', low: i === 5 })) }
            : {})}
          {...(bare ? { bare } : {})}
        />
      </div>
    )),
  );
}

/** Draws one bar for each list of places: a note with its sign, or a chord when there are more. */
function showBars(clef: Clef, sign: PrintedSign, staves: number[][]) {
  const score = ([first, ...above]: number[]): MeterScore => ({
    clef,
    time: { beats: 4, unit: 4 },
    notes: [
      {
        figure: 'whole',
        rest: false,
        pitch: signed(first!, clef, sign),
        sign,
        ...(above.length > 0 ? { above: above.map((step) => signed(step, clef, sign)) } : {}),
      },
    ],
    bars: [],
    end: 'final',
  });
  newPage().render(
    staves.map((steps) => (
      <div key={steps.join()} data-steps={steps.join(' ')}>
        <MeterScoreView option size="card" score={score(steps)} label="" />
      </div>
    )),
  );
}

const FIGURES = ['whole', 'half', 'quarter', 'eighth', 'sixteenth'] as const;

/** Draws one bar for each rest: after a note, and the rest of a whole bar. */
function showRests(clef: Clef) {
  const note = { figure: 'quarter', rest: false, pitch: noteAtStep(4, clef), sign: 'none' } as const;
  const bars = [
    ...FIGURES.map((figure) => ({ name: figure, notes: [note, { figure, rest: true }] })),
    { name: 'full', notes: [{ figure: 'whole' as const, rest: true }], fullRest: true },
  ];
  newPage().render(
    bars.map(({ name, ...bar }) => (
      <div key={name} data-rest={name}>
        <MeterScoreView option size="card" score={{ clef, bars: [], end: 'final', ...bar }} label="" />
      </div>
    )),
  );
}

/** An empty page, with its drawings far enough apart to see what goes out of each one. */
function newPage() {
  const root = document.createElement('div');
  root.style.cssText = 'display:flex;flex-wrap:wrap;gap:60px;padding:60px;background:#fff;color:#14213d';
  document.body.replaceChildren(root);
  return createRoot(root);
}

declare global {
  interface Window {
    showStaves: typeof show;
    showBars: typeof showBars;
    showRests: typeof showRests;
  }
}
window.showStaves = show;
window.showBars = showBars;
window.showRests = showRests;
