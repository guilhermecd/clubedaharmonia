import type { Clef, PitchedNote } from '@clube/theory';
import { useEffect, useRef } from 'react';
import { drawStaff } from './staff-drawing';

function cssColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'currentColor';
}

/**
 * A staff with a clef and one note (VexFlow). Lines and note in `--cor-pauta`;
 * after a right answer the note can turn `--cor-acerto`, the only answer color on the staff.
 * The label must name the note only after the answer.
 */
export function Staff({
  note,
  clef = 'treble',
  highlight,
  label,
}: {
  note: PitchedNote;
  clef?: Clef;
  highlight?: 'correct' | undefined;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const key = `${note.note.letter}${note.note.accidental}${note.octave}${clef}${highlight ?? ''}`;

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let cancelled = false;
    const lineColor = cssColor('--cor-pauta');
    const noteColor = highlight === 'correct' ? cssColor('--cor-acerto') : lineColor;
    const target = document.createElement('div');
    drawStaff(target, { note, clef, lineColor, noteColor })
      .then(() => {
        if (!cancelled) container.replaceChildren(...target.childNodes);
      })
      .catch((error: unknown) => console.error('Staff drawing failed', error));
    return () => {
      cancelled = true;
    };
    // key sums up note, clef and highlight
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div className="flex justify-center rounded-2xl bg-superficie px-4 py-2 md:rounded-3xl md:px-6 md:py-4">
      <div ref={ref} role="img" aria-label={label} className="aspect-[180/84] w-full max-w-[324px] md:max-w-[420px]" />
    </div>
  );
}
