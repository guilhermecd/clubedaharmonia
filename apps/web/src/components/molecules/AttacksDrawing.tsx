/** The drawing, in units: a column for each instant and a row for each height. */
const COLUMN = 32;
const ROW = 14;
const RADIUS = 6;
const ROWS = 5;

/**
 * Notes as points in time, with no names: from left to right the instant, from bottom to top the height.
 * Points in one column start together. Always as wide as three instants, so the size tells nothing.
 */
export function AttacksDrawing({ heights, together }: { heights: readonly number[]; together: boolean }) {
  const columns = together ? 1 : heights.length;
  const x = (i: number) => (3 * COLUMN) / 2 + ((together ? 0 : i) - (columns - 1) / 2) * COLUMN;
  return (
    <svg
      viewBox={`0 0 ${3 * COLUMN} ${ROWS * ROW}`}
      className="h-auto w-full max-w-28"
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
    >
      {heights.map((h, i) => (
        <circle key={i} cx={x(i)} cy={(ROWS - h - 0.5) * ROW} r={RADIUS} />
      ))}
    </svg>
  );
}
