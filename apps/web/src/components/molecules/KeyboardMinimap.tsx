import { type PitchedNote, diatonicShift, midiOf, parsePitchedNote } from '@clube/theory';
import { useTranslation } from 'react-i18next';

/** The whole keyboard the map shows: Dó2 to Dó6, 29 white keys. */
const FROM = parsePitchedNote('C2');
const WHITES = 29;
const MIDDLE_C = 60;
/** Letters with a black key above them. */
const WITH_BLACK = new Set(['C', 'D', 'F', 'G', 'A']);

const KEY_W = 10;
const KEY_H = 32;

export interface KeyboardMinimapProps {
  /** First white key of the stretch the question shows. */
  first: PitchedNote;
  /** White keys of the stretch. */
  whiteKeys: number;
}

/**
 * A small map of the keyboard with the stretch of the question outlined and a dot on the Dó
 * central, for a stretch without the Dó central: the octave of the lit key can be told. No names
 * and no numbers, and never the lit key (the map does not answer).
 */
export function KeyboardMinimap({ first, whiteKeys }: KeyboardMinimapProps) {
  const { t } = useTranslation();
  const keys = Array.from({ length: WHITES }, (_, i) => diatonicShift(FROM, i));
  const start = keys.findIndex((k) => midiOf(k) === midiOf(first));
  const middle = keys.findIndex((k) => midiOf(k) === MIDDLE_C);
  const side = start > middle ? 'above' : 'below';
  const width = WHITES * KEY_W;

  return (
    <svg
      role="img"
      aria-label={t(`keyboard.minimap.${side}`)}
      viewBox={`-2 -2 ${width + 4} ${KEY_H + 4}`}
      className="mx-auto block h-9 w-full max-w-[340px] text-texto"
      data-minimap
    >
      {keys.map((_, i) => (
        <rect
          key={`w${i}`}
          x={i * KEY_W}
          y={0}
          width={KEY_W}
          height={KEY_H}
          className="fill-tecla-branca stroke-fora-borda"
          strokeWidth={0.8}
        />
      ))}
      {keys
        .slice(0, -1)
        .map((k, i) =>
          WITH_BLACK.has(k.note.letter) ? (
            <rect
              key={`b${i}`}
              x={(i + 1) * KEY_W - KEY_W * 0.3}
              y={0}
              width={KEY_W * 0.6}
              height={KEY_H * 0.58}
              className="fill-tecla-preta"
            />
          ) : null,
        )}
      <circle cx={middle * KEY_W + KEY_W / 2} cy={KEY_H - 6} r={2.6} className="fill-current" />
      <rect
        x={start * KEY_W}
        y={-1}
        width={whiteKeys * KEY_W}
        height={KEY_H + 2}
        rx={2}
        className="fill-none stroke-destaque"
        strokeWidth={2.5}
      />
    </svg>
  );
}
