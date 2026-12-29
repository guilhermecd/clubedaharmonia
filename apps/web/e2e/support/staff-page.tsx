import { type Clef, type KeySignSymbol, type Stem, noteAtStep } from '@clube/theory';
import { createRoot } from 'react-dom/client';
import { Staff } from '../../src/components/molecules/Staff';
import type { TallStaff } from '../../src/components/molecules/staff-drawing';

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
  /** Notes by place: steps above the bottom line. One staff for each list. */
  staves: number[][];
}

/** Draws every staff of a case, one under the other, far enough apart to see what goes out of each one. */
function show(
  clef: Clef,
  { width, option, oneNote, tall, labels, stem, keySigns, compact, together, staves }: StaffCase,
) {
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
            note: noteAtStep(step, clef),
            ...(labels ? { label: String(i + 1) } : {}),
            ...(stem ? { stem: { direction: stem, side: stem === 'up' ? 'right' : 'left' } as const } : {}),
          }))}
          {...(option ? { option } : {})}
          {...(oneNote ? { oneNote } : {})}
          {...(tall ? { tall } : {})}
          {...(keySigns ? { keySigns } : {})}
          {...(compact ? { compact } : {})}
          {...(together ? { together } : {})}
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
