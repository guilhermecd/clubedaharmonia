import type { MeterScore } from '@clube/games';
import { useEffect, useRef } from 'react';
import { spelledName } from '../../game-text/note-name';
import { useIsDark } from '../../settings/useSettings';
import { drawMeter, meterHeight, meterView, meterWidth } from './meter-drawing';

/** Height on the screen, in px, by where it is drawn (the question, an answer button, a small piece). */
const HEIGHT = { card: 130, option: 84, piece: 64 } as const;
export type MeterSize = keyof typeof HEIGHT;

function cssColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'currentColor';
}

/**
 * T6 · A written stretch (VexFlow): bars, time signature, ties and dots. As the question it sits on a
 * card; with `option` it is drawn inside an answer button, in the color of its text. Every bar fits
 * whole: a long stretch gets smaller, never cut. The label says what it is to screen readers (never
 * the answer before the answer).
 */
export function MeterScoreView({
  score,
  label,
  option = false,
  size = option ? 'option' : 'card',
  barAt,
}: {
  score: MeterScore;
  label: string;
  option?: boolean;
  size?: MeterSize;
  /** E4: the bar line drawn at a numbered place. */
  barAt?: number | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dark = useIsDark();
  const width = meterWidth(score);
  // a sign past the staff makes the drawing taller, never the notes smaller
  const scale = HEIGHT[size] / meterHeight(score);
  const key = JSON.stringify([score, option, size, dark, barAt]);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let cancelled = false;
    const target = document.createElement('div');
    drawMeter(target, {
      score,
      color: option ? 'currentColor' : cssColor('--cor-pauta'),
      markColor: option ? 'currentColor' : cssColor('--cor-destaque'),
      width,
      barAt,
      nameOf: spelledName,
    })
      .then(() => {
        if (!cancelled) container.replaceChildren(...target.childNodes);
      })
      .catch((error: unknown) => console.error('Meter drawing failed', error));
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
      data-notes={score.notes.length}
      style={{ aspectRatio: `${width} / ${meterView(score).height}`, width: `${scale * width}px` }}
      className="max-w-full shrink"
    />
  );
  if (option) return drawing;
  return (
    <div className="flex justify-center rounded-2xl bg-superficie px-3 py-2 md:rounded-3xl md:px-6 md:py-3">
      {drawing}
    </div>
  );
}
