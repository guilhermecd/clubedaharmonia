import type { RhythmGroup } from '@clube/theory';
import { useEffect, useRef } from 'react';
import { useIsDark } from '../../settings/useSettings';
import { RHYTHM_HEIGHT, drawRhythm, rhythmWidth } from './rhythm-drawing';

/**
 * Height on the screen, in px: every figure the same size whatever the length of the line (a
 * line too long for its room gets smaller, never cut). `place`: inside a place or a card of a bank of a
 * board to build (T5.6, T5.7); `piece`: inside a card of Pares or a written option by ear.
 */
const HEIGHT = { card: 150, option: 84, place: 72, piece: 52 } as const;
export type RhythmSize = keyof typeof HEIGHT;

function cssColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'currentColor';
}

/**
 * T5 · A figure, a rest or a line of them (VexFlow): as a card it is the question; with `option`
 * it is drawn inside an answer button, in the color of its text. The label says what it is to
 * screen readers (never the answer before the answer).
 */
export function RhythmLine({
  groups,
  label,
  option = false,
  size = option ? 'option' : 'card',
  stem = 'up',
  faded,
}: {
  groups: readonly RhythmGroup[];
  label: string;
  /** Drawn inside a button, in the color of its text, without a frame. */
  option?: boolean;
  size?: RhythmSize;
  stem?: 'up' | 'down';
  /** Places of the figures that step back (while another one sounds). */
  faded?: ReadonlySet<number> | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dark = useIsDark();
  const width = rhythmWidth(groups);
  const figures = groups.reduce((n, g) => n + g.count, 0);
  const key = JSON.stringify([groups, option, size, stem, dark, faded ? [...faded] : null]);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let cancelled = false;
    const target = document.createElement('div');
    drawRhythm(target, { groups, color: option ? 'currentColor' : cssColor('--cor-pauta'), stem, width, faded })
      .then(() => {
        if (!cancelled) container.replaceChildren(...target.childNodes);
      })
      .catch((error: unknown) => console.error('Rhythm drawing failed', error));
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
      data-figures={figures}
      style={{
        aspectRatio: `${width} / ${RHYTHM_HEIGHT}`,
        width: `${(HEIGHT[size] * width) / RHYTHM_HEIGHT}px`,
      }}
      className="max-w-full shrink"
    />
  );
  if (option) return drawing;
  return (
    <div className="flex justify-center rounded-2xl bg-superficie px-4 py-2 md:rounded-3xl md:px-6 md:py-4">
      {drawing}
    </div>
  );
}
