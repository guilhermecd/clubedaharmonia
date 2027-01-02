/** Stroke icons drawn with the text color (currentColor). Never emoji. */
const PATHS = {
  close: ['M6.5 6.5l11 11M17.5 6.5l-11 11'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  cross: ['M6.5 6.5l11 11M17.5 6.5l-11 11'],
  // ~ for a partly right answer
  partial: ['M5 13.5c2.3-3 4.4-3 7-.8s4.7 2.2 7-.7'],
  speaker: ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', 'M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11'],
  settings: [
    'M12 8.8a3.2 3.2 0 110 6.4 3.2 3.2 0 010-6.4z',
    'M10.3 3h3.4l.5 2.6 1.7 1 2.5-.9 1.7 2.9-2 1.8v3.2l2 1.8-1.7 2.9-2.5-.9-1.7 1-.5 2.6h-3.4l-.5-2.6-1.7-1-2.5.9-1.7-2.9 2-1.8v-3.2l-2-1.8 1.7-2.9 2.5.9 1.7-1z',
  ],
  logout: ['M10 4.5H5v15h5', 'M14.5 8l4 4-4 4M18.5 12H10'],
  menu: ['M4 6.5h16M4 12h16M4 17.5h16'],
  // the teacher's menu (with `task` and `trail`)
  home: ['M4 11.5L12 4.5l8 7', 'M6 10v9.5h12V10', 'M10 19.5v-5.5h4v5.5'],
  people: [
    'M9 4.5a3.25 3.25 0 110 6.5 3.25 3.25 0 010-6.5z',
    'M3 19.5a6 6 0 0112 0',
    'M16 5a3 3 0 010 5.7',
    'M17.5 14.2a6 6 0 013.5 5.3',
  ],
  report: ['M4 20h16', 'M7 16v-4', 'M12 16V5', 'M17 16V9'],
  back: ['M15 5l-7 7 7 7'],
  down: ['M6 9.5l6 6 6-6'],
  'arrow-down': ['M12 5v14', 'M6 13l6 6 6-6'],
  'arrow-up': ['M12 19V5', 'M6 11l6-6 6 6'],
  plus: ['M12 5v14M5 12h14'],
  search: ['M11 4a7 7 0 110 14 7 7 0 010-14z', 'M20 20l-4-4'],
  copy: ['M9 9h11v11H9z', 'M5.5 15H4V4h11v1.5'],
  forward: ['M9 5l7 7-7 7'],
  lock: ['M7 11V8a5 5 0 0110 0v3', 'M5.5 11h13v9h-13z'],
  'lock-open': ['M7 11V8a5 5 0 019.6-2', 'M5.5 11h13v9h-13z'],
  task: ['M8 4h8v3H8z', 'M6 5.5H5v15h14v-15h-1', 'M8.5 13l2.5 2.5 4.5-5'],
  trail: ['M5 16a2 2 0 110 4 2 2 0 010-4zM19 4a2 2 0 110 4 2 2 0 010-4z', 'M7 18h6a3 3 0 000-6h-2a3 3 0 010-6h6'],
  // the student's paths on the start screen
  practice: ['M4 6h10', 'M18 6h2', 'M4 12h4', 'M12 12h8', 'M4 18h12', 'M20 18h0', 'M16 4v4M10 10v4M18 16v4'],
  review: ['M4 12a8 8 0 1 0 2.3-5.6', 'M4 4v4h4'],
  challenge: ['M8 4h8v5a4 4 0 01-8 0z', 'M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4', 'M12 13v4M8 20h8'],
  calendar: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v5M16 3v5'],
  info: ['M12 3a9 9 0 110 18 9 9 0 010-18z', 'M12 11v6', 'M12 7.5v.01'],
  // a phone turning to lie down
  rotate: ['M4 7.5h9.5v13H4z', 'M13 3.5a6.5 6.5 0 016.5 6.5', 'M17.5 8.5l2 1.5 1.5-2'],
  clock: ['M12 3a9 9 0 110 18 9 9 0 010-18z', 'M12 7.5V12l3 2'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v5M14 11v5'],
  // a laboratory flask
  lab: ['M9 3.5h6', 'M10 3.5v6L4.8 18a1.7 1.7 0 001.5 2.5h11.4a1.7 1.7 0 001.5-2.5L14 9.5v-6', 'M7.5 15h9'],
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

/** The strokes of each icon (24×24), for drawings that place an icon themselves (the stickers). */
export const ICON_PATHS: Readonly<Record<IconName, readonly string[]>> = PATHS;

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
