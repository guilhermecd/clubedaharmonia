import { type Clef, type KeySignSymbol, type Stem, formatNote, noteAtStep } from '@clube/theory';
import { createRoot } from 'react-dom/client';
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
  bare?: boolean;
  /** Every note with a ♯: the longest names. */
  sharps?: boolean;
  /** Notes by place: steps above the bottom line. One staff for each list. */
  staves: number[][];
}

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
    bare,
    sharps,
    staves,
  }: StaffCase,
) {
  const written = (step: number, i: number) => {
    const natural = noteAtStep(step, clef);
    const note = sharps ? { ...natural, note: { ...natural.note, accidental: 1 as const } } : natural;
    const name = formatNote(note.note, { naming: 'solfege' });
    return { note, ...(room?.textLines ? { label: name, upperLabel: ROMAN[i % 8]! } : {}) };
  };
  const root = document.createElement('div');
  root.style.cssText = 'display:flex;flex-wrap:wrap;gap:60px;padding:60px;background:#fff;color:#14213d';
  document.body.replaceChildren(root);
  createRoot(root).render(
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
          {...(bare ? { bare } : {})}
        />
      </div>
    )),
  );
}

declare global {
  interface Window {
    showStaves: typeof show;
  }
}
window.showStaves = show;
