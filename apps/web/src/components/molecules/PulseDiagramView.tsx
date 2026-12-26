import type { PulseDiagram, PulseMark } from '@clube/games';

/** Radius and fill of each weight: the size and the symbol tell it, never the color alone. */
const MARK: Readonly<Record<PulseMark, { r: number; fill: 'full' | 'half' | 'none' | 'soft' }>> = {
  strong: { r: 11, fill: 'full' },
  medium: { r: 8.5, fill: 'half' },
  weak: { r: 6, fill: 'none' },
  plain: { r: 6, fill: 'soft' },
};
const STEP = 30;
const GROUP_GAP = 14;
const HEIGHT = 64;

/**
 * T6 · Marks of the pulse, all the same distance apart (T6.1, T6.2, T6.8): forte a big full circle,
 * meio-forte a half-full one, fraco a small empty one, plain marks all alike. Groups are apart, with
 * a bar line between them or the counting 1, 2, 3 over each; numbered places (B3) under the line.
 */
export function PulseDiagramView({
  diagram,
  label,
  option = false,
}: {
  diagram: PulseDiagram;
  label: string;
  option?: boolean;
}) {
  const { marks, group, bars, numbers, slots } = diagram;
  // with numbered places (B3), every mark the same distance apart: a wider gap would tell the answer
  const gapsBefore = (i: number) => (group && !slots ? Math.floor(i / group) : 0);
  const xOf = (i: number) => 16 + i * STEP + gapsBefore(i) * GROUP_GAP;
  const width = xOf(marks.length - 1) + 16;
  const y = numbers ? 38 : 28;
  const height = HEIGHT + (slots ? 26 : 0) - (numbers ? 0 : 10);
  const color = 'currentColor';
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      className={`${option ? 'w-full' : 'w-full max-w-md'} h-auto`}
      style={{ maxHeight: option ? 72 : 110 }}
    >
      {marks.map((m, i) => {
        const { r, fill } = MARK[m];
        const x = xOf(i);
        return (
          <g key={i}>
            {numbers && group && (
              <text x={x} y={14} textAnchor="middle" fontSize={16} fontWeight={800} fill={color}>
                {(i % group) + 1}
              </text>
            )}
            {fill === 'half' && <path d={`M ${x - r} ${y} A ${r} ${r} 0 0 0 ${x + r} ${y} Z`} fill={color} />}
            <circle
              cx={x}
              cy={y}
              r={r}
              fill={fill === 'full' || fill === 'soft' ? color : 'none'}
              fillOpacity={fill === 'soft' ? 0.5 : 1}
              stroke={color}
              strokeWidth={fill === 'soft' ? 0 : 2.5}
            />
          </g>
        );
      })}
      {bars &&
        group &&
        Array.from({ length: Math.floor((marks.length - 1) / group) }, (_, g) => {
          const x = (xOf((g + 1) * group - 1) + xOf((g + 1) * group)) / 2;
          return <line key={g} x1={x} x2={x} y1={y - 18} y2={y + 18} stroke={color} strokeWidth={2.5} />;
        })}
      {slots?.map((after, i) => {
        const x = (xOf(after - 1) + xOf(after)) / 2;
        return (
          <g key={`s${i}`}>
            <line x1={x} x2={x} y1={y - 14} y2={y + 14} stroke={color} strokeWidth={1.5} strokeDasharray="3 3" />
            <circle cx={x} cy={y + 30} r={11} fill="none" stroke={color} strokeWidth={2} />
            <text x={x} y={y + 36} textAnchor="middle" fontSize={16} fontWeight={800} fill={color}>
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
