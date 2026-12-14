import type { ArrowWay } from '@clube/games';

const UP = 'M16 42V8M4 20L16 8l12 12';
const DOWN = 'M16 6v34M4 28l12 12 12-12';
const SAME = 'M4 24h34M26 12l12 12-12 12';

/** One arrow per direction; "subiu e desceu" has two, in order. */
const ARROWS: Record<ArrowWay, readonly string[]> = {
  up: [UP],
  down: [DOWN],
  same: [SAME],
  upDown: [UP, DOWN],
  downUp: [DOWN, UP],
};

/**
 * The way a sound goes, as big arrows with the words under them (T1.3 and T2.7). `compact` puts
 * small arrows beside the words: after the answer, when 4 of them meet the feedback.
 */
export function WayArrows({ way, label, compact = false }: { way: ArrowWay; label: string; compact?: boolean }) {
  const height = compact ? 28 : 48;
  return (
    <span
      className={
        compact ? 'flex items-center gap-2 text-left text-base leading-5' : 'flex flex-col items-center gap-1 pt-1 pb-2'
      }
      aria-hidden="true"
    >
      <span className="flex gap-1">
        {ARROWS[way].map((path) => (
          <svg
            key={path}
            className="shrink-0"
            width={((way === 'same' ? 42 : 32) * height) / 48}
            height={height}
            viewBox={way === 'same' ? '0 0 42 48' : '0 0 32 48'}
            fill="none"
            stroke="currentColor"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={path} />
          </svg>
        ))}
      </span>
      {label}
    </span>
  );
}
