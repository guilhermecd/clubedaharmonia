/**
 * The path of a sound as a line (T1.3 level 4): one dot per note, higher notes higher. Drawn
 * with the text color; no staff yet.
 */
export function ContourDrawing({
  heights,
  label,
  top: shared,
}: {
  heights: readonly number[];
  label: string;
  /** The highest height of all the drawings shown together, so they share one scale (T1 v2.0). */
  top?: number | undefined;
}) {
  const width = 120;
  const height = 56;
  const top = Math.max(shared ?? 0, ...heights, 1);
  const points = heights.map((h, i) => ({
    x: 12 + (i * (width - 24)) / Math.max(heights.length - 1, 1),
    y: height - 10 - (h / top) * (height - 20),
  }));
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={label}>
      <polyline
        points={points.map((p) => `${p.x},${p.y}`).join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map((p) => (
        <circle key={`${p.x}`} cx={p.x} cy={p.y} r={6} fill="currentColor" />
      ))}
    </svg>
  );
}
