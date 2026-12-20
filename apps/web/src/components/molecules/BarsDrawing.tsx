/**
 * Lengths as bars from one start (T1 v2.0, T1.4): a bar as long as a sound lasts, the first heard
 * on top. Drawn with the text color; the bars of one screen share a scale through `longest`.
 */
export function BarsDrawing({
  lengths,
  label,
  longest,
}: {
  lengths: readonly number[];
  label: string;
  /** The longest length of all the drawings shown together. */
  longest?: number | undefined;
}) {
  const width = 132;
  const bar = 14;
  const gap = 10;
  const height = lengths.length * bar + (lengths.length - 1) * gap + 8;
  const top = Math.max(longest ?? 0, ...lengths);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={label}>
      {/* the start the bars share */}
      <line x1={4} y1={1} x2={4} y2={height - 1} stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      {lengths.map((length, i) => (
        <rect
          key={i}
          x={8}
          y={4 + i * (bar + gap)}
          width={(length / top) * (width - 12)}
          height={bar}
          rx={4}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

/** After the answer (T1.4): each sound with its bar, "Som 1" to "Som 3", in one scale. */
export function HeardLengths({
  lengths,
  names,
  label,
}: {
  lengths: readonly number[];
  /** "Som 1", "Som 2"... */
  names: readonly string[];
  label: string;
}) {
  const top = Math.max(...lengths);
  return (
    <ul aria-label={label} className="flex flex-col gap-2">
      {lengths.map((length, i) => (
        <li key={names[i]} className="flex items-center gap-3 text-lg leading-6 font-bold">
          <span className="w-16 shrink-0">{names[i]}</span>
          <span className="h-4 rounded bg-texto" style={{ width: `${(length / top) * 70}%` }} aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}
