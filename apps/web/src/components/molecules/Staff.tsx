import {
  type Clef,
  type Figure,
  type KeySignSymbol,
  type TimeSignature,
  type PitchedNote,
  PRINTED_SIGNS,
  type PrintedSign,
  type Stem,
  staffPosition,
  toScientificPitch,
} from '@clube/theory';
import { useEffect, useRef } from 'react';
import { useIsDark } from '../../settings/useSettings';
import { headerWidth } from './key-drawing';
import {
  type BetweenNotes,
  type PlacedSign,
  type StaffNumbers,
  type StaffRegions,
  type StaffRoom,
  type TallStaff,
  drawStaff,
  roomView,
  staffView,
} from './staff-drawing';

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
  /** T11: a bar line after it. */
  barAfter?: boolean | undefined;
  /** The note asked about, with an outline around its head. */
  outlined?: boolean | undefined;
  /** With `room`: a second line of text, above the label. */
  upperLabel?: string | undefined;
  /** With `room`: a frame around its lines of text. */
  framed?: boolean | undefined;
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

/** T9: a sign of the key signature, in the tone of a note (the one moved, the right one). */
export interface StaffKeySign extends KeySignSymbol {
  tone?: NoteTone | undefined;
}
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
/** A row of up to 8 notes, each with its name under it. */
const ROW_WIDTH = 318;
/** Two notes side by side in less than half of a phone. */
const NARROW_WIDTH = 138;

/** The room notes past the 1st ledger line need: on the side where they are, or on both. */
function roomFor(notes: readonly StaffNote[], clef: Clef | null, keySigns: readonly KeySignSymbol[] = []): TallStaff {
  const steps = notes.map(({ note }) => staffPosition(note, clef ?? 'treble').step);
  // T9: a sign of the key signature on the space above or below the staff reaches past it
  const above = steps.some((step) => step > 10) || keySigns.some((s) => s.step > 8);
  const below = steps.some((step) => step < -2) || keySigns.some((s) => s.step < 0);
  return above && below ? true : above ? 'above' : below ? 'below' : false;
}

/** The sign an accidental draws, for its height: a 𝄫 is as tall as a ♭, and a double sharp no taller than a head. */
const signReaching = (accidental: number): PrintedSign =>
  accidental < 0 ? 'flat' : accidental === 1 ? 'sharp' : 'none';

/** The signs drawn, and every sign at both ends of where the student may put one. */
function placedSigns(
  notes: readonly StaffNote[],
  clef: Clef | null,
  between: { minStep: number; maxStep: number } | undefined,
): PlacedSign[] {
  const drawn = notes.map(({ note, sign }) => ({
    step: staffPosition(note, clef ?? 'treble').step,
    sign: sign ?? signReaching(note.note.accidental),
  }));
  const possible = between
    ? PRINTED_SIGNS.flatMap((sign) => [between.minStep, between.maxStep].map((step) => ({ step, sign })))
    : [];
  return [...drawn, ...possible];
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
  signsBetween,
  keySigns,
  time,
  regions,
  compact = false,
  together = false,
  room,
  row = false,
  narrow = false,
  between,
  bare = false,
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
  /**
   * Places where the student may write a sign (Ponha na pauta): room for any of them from the start,
   * so the staff does not jump while the note moves.
   */
  signsBetween?: { minStep: number; maxStep: number } | undefined;
  /** T9: the key signature after the clef (empty: none drawn, but the header is the T9 one). */
  keySigns?: readonly StaffKeySign[] | undefined;
  /** T9 (AC01): the time signature after the key signature. */
  time?: TimeSignature | undefined;
  /** T9 (AC01, AC03): numbers under the parts of the staff. */
  regions?: StaffRegions | undefined;
  /** A smaller staff, for one with only its header (T9: a key signature to read, not to write on). */
  compact?: boolean;
  /** T10: the notes sound at the same time: one over the other, on the same place of the line. */
  together?: boolean | undefined;
  /** Ledger lines and lines of text to leave room for, whatever the notes (the Laboratório). */
  room?: StaffRoom | undefined;
  /** A longer staff, for a row of up to 8 notes with their names. */
  row?: boolean;
  /** A short staff for two notes, next to something else. */
  narrow?: boolean;
  /** Words between each note and the next, with `room.between`. */
  between?: readonly BetweenNotes[] | undefined;
  /** Without the card around it: the screen has its own. */
  bare?: boolean;
}) {
  const tall = alwaysTall || roomFor(notes, clef, keySigns);
  const ref = useRef<HTMLDivElement>(null);
  // the colors are read when it is drawn: another theme, another drawing
  const dark = useIsDark();
  const baseWidth = numbers
    ? NUMBERED_WIDTH
    : clefOnly
      ? CLEF_WIDTH
      : oneNote
        ? ONE_NOTE_WIDTH
        : option
          ? wide
            ? WIDE_OPTION_WIDTH
            : OPTION_WIDTH
          : row
            ? ROW_WIDTH
            : narrow
              ? NARROW_WIDTH
              : CARD_WIDTH;
  // T9: the header takes its room after the clef, so the notes keep theirs
  const width =
    keySigns || time
      ? baseWidth + headerWidth(keySigns?.length ?? 0, Boolean(time)) + 14 * Math.max(0, notes.length - 3)
      : baseWidth;
  const withText = notes.some((n) => n.label) || Boolean(regions);
  // with stems, the same height in every question
  const stems = notes.some((n) => n.stem !== undefined);
  const view = room
    ? roomView(room)
    : staffView({ withText, numbers, tall, stems, clef, signs: placedSigns(notes, clef, signsBetween) });
  const key = JSON.stringify([
    notes.map((n) => [
      toScientificPitch(n.note),
      n.tone,
      n.label,
      n.stem,
      n.oldStem,
      n.figure,
      n.sign,
      n.barAfter,
      n.outlined,
      n.upperLabel,
      n.framed,
    ]),
    clef,
    option,
    wide,
    numbers,
    litLine,
    clefOnly,
    oneNote,
    tall,
    dark,
    keySigns,
    time,
    regions,
    together,
    room,
    row,
    narrow,
    between,
    view.top,
    view.height,
  ]);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let cancelled = false;
    const target = document.createElement('div');
    drawStaff(target, {
      notes: notes.map(
        ({
          note,
          tone = 'plain',
          label: text,
          stem,
          oldStem,
          figure,
          sign,
          barAfter,
          outlined,
          upperLabel,
          framed,
        }) => ({
          note,
          color: option ? 'currentColor' : cssColor(TONE_COLOR[tone]),
          label: text,
          stem,
          oldStem,
          figure,
          sign,
          barAfter,
          outlined,
          upperLabel,
          framed,
          ...(tone === 'faded' ? { opacity: FADED } : tone === 'gap' ? { opacity: 0 } : {}),
        }),
      ),
      clef,
      lineColor: option ? 'currentColor' : cssColor('--cor-pauta'),
      outlineColor: option ? 'currentColor' : cssColor('--cor-destaque'),
      width,
      view,
      screenWidth: container.clientWidth,
      numbers,
      tall,
      stems,
      key: keySigns?.map(({ sign, step, tone = 'plain' }) => ({
        sign,
        step,
        color: option ? 'currentColor' : cssColor(TONE_COLOR[tone]),
      })),
      time,
      regions,
      together,
      room,
      between,
      betweenColor: cssColor('--cor-texto-secundario'),
      textFont: getComputedStyle(container).fontFamily,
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
      style={{ aspectRatio: `${width} / ${view.height}` }}
      className={
        clefOnly
          ? 'w-[84px]'
          : option
            ? wide
              ? 'w-full max-w-[324px]'
              : 'w-full max-w-[210px]'
            : compact
              ? 'w-full max-w-[220px] md:max-w-[300px]'
              : row
                ? 'w-full max-w-[580px]'
                : `w-full max-w-[324px] ${numbers ? '' : 'md:max-w-[420px]'}`
      }
    />
  );
  if (option || bare) return drawing;
  return (
    <div className="flex justify-center rounded-2xl bg-superficie px-4 py-2 md:rounded-3xl md:px-6 md:py-4">
      {drawing}
    </div>
  );
}
