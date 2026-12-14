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
  // instruments of Ouça e responda (figure next to the name)
  piano: ['M3 5h18v14H3z', 'M8 5v8h2.5V5', 'M13.5 5v8H16V5', 'M9.25 13v6', 'M14.75 13v6'],
  flute: ['M2 10.5h20v3H2z', 'M7.5 12h.01', 'M11 12h.01', 'M14.5 12h.01', 'M18 12h.01'],
  guitar: [
    'M13.5 10.5l6-6',
    'M18 3l3 3',
    'M11.5 8.5a3.5 3.5 0 00-5 .5l-.7.9a4.6 4.6 0 00-1.8 1.4 4.5 4.5 0 006.3 6.3 4.6 4.6 0 001.4-1.8l.9-.7a3.5 3.5 0 00.5-5z',
    'M9 15h.01',
  ],
  violin: [
    'M12 2v4',
    'M9.5 6h5',
    'M9.5 6c-1.5 1.5.5 3.5-1 5.5S7.5 20 12 20s4.5-6.5 3.5-8.5-1-4-1-5.5',
    'M10.5 12.5v2M13.5 12.5v2',
    'M4 21L20 9',
  ],
  voice: [
    'M5.5 8.5a3.5 3.5 0 107 0 3.5 3.5 0 10-7 0',
    'M3 20a6 6 0 0112 0',
    'M16.5 6a4 4 0 010 5',
    'M19 4a7 7 0 010 9',
  ],
  xylophone: ['M4 7h16', 'M5 11h14', 'M6 15h12', 'M7 19h10', 'M8 7v12M16 7v12'],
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
