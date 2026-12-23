import type { StageId } from '@clube/games';
import { STAMP_SYMBOLS } from './stamp-symbols';

/** The 24 short marks between the two rings, like a postmark. */
const MARKS = Array.from({ length: 24 }, (_, i) => {
  const a = (i * 15 * Math.PI) / 180;
  const at = (r: number) => `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`;
  return `M${at(41.5)}L${at(44.5)}`;
}).join('');

/**
 * A stamp of a finished part (gamificação v1): a round seal with a double ring and marks, slightly
 * tilted (always the same angle), in the primary color, with the stage's symbol and the part's
 * code under it; a stage without a symbol shows the code alone. Stroke drawing in `currentColor`,
 * from the brand tokens; never the answer colors.
 *
 * `label` is what a screen reader says ("Carimbo da parte 3, Toque a nota"); the symbol is
 * decorative. The code stays at 16px or more at 96px: smaller only for codes of 6 characters
 * (T12.11) under a symbol, so it never touches the ring.
 */
export function Stamp({
  substage,
  size,
  label,
  className = '',
}: {
  /** "T2.3". */
  substage: string;
  size: number;
  label: string;
  className?: string;
}) {
  const symbol = STAMP_SYMBOLS[substage.split('.')[0] as StageId];
  const long = substage.length >= 6;
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 text-primaria ${className}`}
    >
      <g transform="rotate(-7 50 50)">
        <circle cx="50" cy="50" r="47" strokeWidth="3" />
        <circle cx="50" cy="50" r="39" strokeWidth="1.8" />
        <path d={MARKS} strokeWidth="1.6" />
        {symbol && (
          <path
            aria-hidden="true"
            d={symbol.d}
            transform={symbol.transform}
            {...(symbol.kind === 'fill'
              ? { fill: 'currentColor', stroke: 'none' }
              : { strokeWidth: symbol.strokeWidth ?? 2 })}
          />
        )}
        <text
          x="50"
          y={symbol ? 73 : long ? 57 : 58.5}
          textAnchor="middle"
          fontSize={symbol ? (long ? 16.7 : 17.5) : long ? 20 : 25}
          fontWeight={800}
          fill="currentColor"
          stroke="none"
        >
          {substage}
        </text>
      </g>
    </svg>
  );
}
