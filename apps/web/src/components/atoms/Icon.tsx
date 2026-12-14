/** Stroke icons drawn with the text color (currentColor). Never emoji. */
const PATHS = {
  close: ['M6.5 6.5l11 11M17.5 6.5l-11 11'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  cross: ['M6.5 6.5l11 11M17.5 6.5l-11 11'],
  // ~ for a partly right answer
  partial: ['M5 13.5c2.3-3 4.4-3 7-.8s4.7 2.2 7-.7'],
  speaker: ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', 'M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11'],
  back: ['M15 5l-7 7 7 7'],
  forward: ['M9 5l7 7-7 7'],
  lock: ['M7 11V8a5 5 0 0110 0v3', 'M5.5 11h13v9h-13z'],
  trail: ['M5 16a2 2 0 110 4 2 2 0 010-4zM19 4a2 2 0 110 4 2 2 0 010-4z', 'M7 18h6a3 3 0 000-6h-2a3 3 0 010-6h6'],
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'speaker' ? 2.2 : 2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
