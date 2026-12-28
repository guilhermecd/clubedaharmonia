import {
  type Clef,
  type Figure,
  type PitchedNote,
  type PrintedSign,
  type Stem,
  staffPosition,
  toScientificPitch,
} from '@clube/theory';
import { useEffect, useRef } from 'react';
import { useIsDark } from '../../settings/useSettings';
import { type StaffNumbers, type TallStaff, drawStaff, staffHeight } from './staff-drawing';

/**
 * How a note shows: `plain` as the lines; `correct` green (the right answer); `lit` orange,
 * sounding now; `moving` blue, the note the student moves; `tapped` red, given by mistake; `faded` while another note sounds;
 * `gap` an empty place in a row of notes (T8): only its label shows, the note itself is not drawn.
 */
export type NoteTone = 'plain' | 'correct' | 'lit' | 'moving' | 'tapped' | 'faded' | 'gap';

export interface StaffNote {
  note: PitchedNote;
  tone?: NoteTone | undefined;
  /** A word or a number under the note. */
  label?: string | undefined;
  /** T4.8: a note with a filled head and this stem; null for no stem yet. */
  stem?: Stem | null | undefined;
  /** The wrong stem, dashed, next to the right one. */
  oldStem?: Stem | undefined;
  /** T5: the figure (open or filled head, flags); with `stem: null`, its head alone. */
  figure?: Figure | undefined;
  /** T7: the sign printed before it (a bequadro shows on a natural). */
  sign?: PrintedSign | undefined;
}

const TONE_COLOR: Record<NoteTone, string> = {
  plain: '--cor-pauta',
  correct: '--cor-acerto',
  lit: '--cor-destaque',
  moving: '--cor-nota-movel',
  tapped: '--cor-erro',
  faded: '--cor-pauta',
  gap: '--cor-pauta',
};
const FADED = 0.35;
const CARD_WIDTH = 180;
const OPTION_WIDTH = 150;
/** An answer staff alone on its line (T3.7 v2.0): 4–5 notes spread out, no taller than two side by side. */
const WIDE_OPTION_WIDTH = 240;
/** One note in a card of Ache o erro: shorter, so its lines stand further apart. */
const ONE_NOTE_WIDTH = 110;
/** Only the clef, in an answer button. */
const CLEF_WIDTH = 60;
/** Narrower, so the lines stand further apart: 18px or more (`--pauta-espaco`) on a 360px phone. */
const NUMBERED_WIDTH = 130;

/** The room notes past the 1st ledger line need: on the side where they are, or on both. */
function roomFor(notes: readonly StaffNote[], clef: Clef | null): TallStaff {
  const steps = notes.map(({ note }) => staffPosition(note, clef ?? 'treble').step);
  const above = steps.some((step) => step > 10);
  const below = steps.some((step) => step < -2);
  return above && below ? true : above ? 'above' : below ? 'below' : false;
}

function cssColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'currentColor';
}

/**
 * A staff with 0 to 7 whole notes (VexFlow), on either clef or on none. As a card it is
 * the question on the screen; with `option` it is drawn inside an answer button, in the color
 * of the button's text. The label must name the note only after the answer.
 */
export function Staff({
  notes,
  clef = 'treble',
  label,
  option = false,
  wide = false,
  numbers,
  litLine,
  clefOnly = false,
  oneNote = false,
  tall: alwaysTall = false,
}: {
  notes: readonly StaffNote[];
  /** null: no clef yet (T3.1). */
  clef?: Clef | null;
  label: string;
  option?: boolean;
  /** With `option`: a longer staff, alone on its line, for 4–5 notes. */
  wide?: boolean;
  /** Numbers the 5 lines or the 4 spaces, from the bottom. */
  numbers?: StaffNumbers | undefined;
  /** A line in orange, from 1 (the bottom one). */
  litLine?: number | undefined;
  /** A short staff with only its clef, for "Qual é a clave?" (with `option`). */
  clefOnly?: boolean;
  /** A short staff for one note (with `option`). */
  oneNote?: boolean;
  /** Room for 2 ledger lines, on both sides or on one, even when this note has none: the screen does not jump. */
  tall?: TallStaff;
}) {
  const tall = alwaysTall || roomFor(notes, clef);
  const ref = useRef<HTMLDivElement>(null);
  // the colors are read when it is drawn: another theme, another drawing
  const dark = useIsDark();
  const width = numbers
    ? NUMBERED_WIDTH
    : clefOnly
      ? CLEF_WIDTH
      : oneNote
        ? ONE_NOTE_WIDTH
        : option
          ? wide
            ? WIDE_OPTION_WIDTH
            : OPTION_WIDTH
          : CARD_WIDTH;
  const withText = notes.some((n) => n.label);
  // with stems, the same height in every question
  const stems = notes.some((n) => n.stem !== undefined);
  const key = JSON.stringify([
    notes.map((n) => [toScientificPitch(n.note), n.tone, n.label, n.stem, n.oldStem, n.figure, n.sign]),
    clef,
    option,
    wide,
    numbers,
    litLine,
    clefOnly,
    oneNote,
    tall,
    dark,
  ]);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let cancelled = false;
    const target = document.createElement('div');
    drawStaff(target, {
      notes: notes.map(({ note, tone = 'plain', label: text, stem, oldStem, figure, sign }) => ({
        note,
        color: option ? 'currentColor' : cssColor(TONE_COLOR[tone]),
        label: text,
        stem,
        oldStem,
        figure,
        sign,
        ...(tone === 'faded' ? { opacity: FADED } : tone === 'gap' ? { opacity: 0 } : {}),
      })),
      clef,
      lineColor: option ? 'currentColor' : cssColor('--cor-pauta'),
      width,
      screenWidth: container.clientWidth,
      numbers,
      tall,
      stems,
      litLine: litLine === undefined ? undefined : { number: litLine, color: cssColor('--cor-destaque') },
    })
      .then(() => {
        if (!cancelled) container.replaceChildren(...target.childNodes);
      })
      .catch((error: unknown) => console.error('Staff drawing failed', error));
    return () => {
      cancelled = true;
    };
    // key sums up everything that is drawn
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const drawing = (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      style={{ aspectRatio: `${width} / ${staffHeight(withText, numbers, tall, stems, clef)}` }}
      className={
        clefOnly
          ? 'w-[84px]'
          : option
            ? wide
              ? 'w-full max-w-[324px]'
              : 'w-full max-w-[210px]'
            : `w-full max-w-[324px] ${numbers ? '' : 'md:max-w-[420px]'}`
      }
    />
  );
  if (option) return drawing;
  return (
    <div className="flex justify-center rounded-2xl bg-superficie px-4 py-2 md:rounded-3xl md:px-6 md:py-4">
      {drawing}
    </div>
  );
}
