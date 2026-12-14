import { type Clef, type PitchedNote, toScientificPitch } from '@clube/theory';
import { useEffect, useRef } from 'react';
import { drawStaff, staffHeight } from './staff-drawing';

/**
 * How a note shows: `plain` as the lines; `correct` green (the right answer); `lit` orange,
 * sounding now; `tapped` grey, the key tapped by mistake; `faded` while another note sounds.
 */
export type NoteTone = 'plain' | 'correct' | 'lit' | 'tapped' | 'faded';

export interface StaffNote {
  note: PitchedNote;
  tone?: NoteTone | undefined;
  /** A word or a number under the note. */
  label?: string | undefined;
}

const TONE_COLOR: Record<NoteTone, string> = {
  plain: '--cor-pauta',
  correct: '--cor-acerto',
  lit: '--cor-destaque',
  tapped: '--cor-vazio-borda',
  faded: '--cor-pauta',
};
const FADED = 0.35;
const CARD_WIDTH = 180;
const OPTION_WIDTH = 150;

function cssColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'currentColor';
}

/**
 * A staff with 0 to 7 whole notes (VexFlow), with or without the treble clef. As a card it is
 * the question on the screen; with `option` it is drawn inside an answer button, in the color
 * of the button's text. The label must name the note only after the answer.
 */
export function Staff({
  notes,
  clef = 'treble',
  label,
  option = false,
  numbers,
  litLine,
}: {
  notes: readonly StaffNote[];
  /** null: no clef yet (T3.1). */
  clef?: Clef | null;
  label: string;
  option?: boolean;
  /** Numbers the 5 lines and the 4 spaces, with a word for each side. */
  numbers?: { lines: string; spaces: string } | undefined;
  /** A line in orange, from 1 (the bottom one). */
  litLine?: number | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const width = option ? OPTION_WIDTH : CARD_WIDTH;
  const withText = Boolean(numbers) || notes.some((n) => n.label);
  const key = JSON.stringify([
    notes.map((n) => [toScientificPitch(n.note), n.tone, n.label]),
    clef,
    option,
    numbers,
    litLine,
  ]);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let cancelled = false;
    const target = document.createElement('div');
    drawStaff(target, {
      notes: notes.map(({ note, tone = 'plain', label: text }) => ({
        note,
        color: option ? 'currentColor' : cssColor(TONE_COLOR[tone]),
        label: text,
        ...(tone === 'faded' ? { opacity: FADED } : {}),
      })),
      clef,
      lineColor: option ? 'currentColor' : cssColor('--cor-pauta'),
      width,
      screenWidth: container.clientWidth,
      numbers,
      litLine: litLine === undefined ? undefined : { number: litLine, color: cssColor('--cor-destaque') },
    })
      .then(() => {
        if (!cancelled) container.replaceChildren(...target.childNodes);
      })
      .catch((error: unknown) => console.error('Staff drawing failed', error));
    return () => {
      cancelled = true;
    };
    // key sums up everything that is drawn
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const drawing = (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      style={{ aspectRatio: `${width} / ${staffHeight(withText)}` }}
      className={option ? 'w-full max-w-[210px]' : 'w-full max-w-[324px] md:max-w-[420px]'}
    />
  );
  if (option) return drawing;
  return (
    <div className="flex justify-center rounded-2xl bg-superficie px-4 py-2 md:rounded-3xl md:px-6 md:py-4">
      {drawing}
    </div>
  );
}
