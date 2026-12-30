import type { ListenOption as Option } from '@clube/games';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/atoms';
import { noteName } from '../../game-text/note-name';
import {
  AttacksDrawing,
  BarsDrawing,
  KeyStaffView,
  PianoKeyboard,
  StepsDiagram,
  ContourDrawing,
  MeterScoreView,
  PulseDiagramView,
  RhythmLine,
  Staff,
  WayArrows,
} from '../../components/molecules';

/** Kinds of answers drawn (a staff, arrows, bars, a contour, an instrument) rather than written. */
const DRAWN = new Set<Option['kind']>([
  'instrument',
  'contour',
  'bars',
  'staff',
  'arrow',
  'figure',
  'rhythm',
  'pulses',
  'score',
  'leap',
  'steps',
  'keys',
  'keyStaff',
  'keySignature',
  'timeline',
  'attacks',
]);

/** True for an answer drawn inside its button (`ListenOption`); the others show their label. */
export const isDrawn = (option: Option) => DRAWN.has(option.kind);

/**
 * One answer of Ouça e responda drawn inside its button: a staff (lit note by note when the right
 * melody plays again), arrows, bars, a contour or an instrument (only for `isDrawn` answers).
 */
export function ListenOption({
  options,
  index,
  label,
  right,
  chosenWrong,
  litNote,
  wide,
  numbered,
  compactArrows,
}: {
  options: readonly Option[];
  index: number;
  label: string;
  /** This is the right answer, after the answer (✓). */
  right: boolean;
  /** This is the wrong answer chosen (✗). */
  chosenWrong: boolean;
  /** The note of this staff sounding now (the others fade). */
  litNote: number | undefined;
  /** Long staves, one under the other (T3 v2.0 AM/AX). */
  wide: boolean;
  /** The number alone under each staff (T3 v2.0); else "Pauta 1". */
  numbered: boolean;
  compactArrows: boolean;
}): ReactNode {
  const { t } = useTranslation();
  const o = options[index]!;
  if (o.kind === 'staff') {
    return (
      <span className="flex w-full flex-col items-center gap-1" aria-hidden="true">
        <Staff
          option
          wide={wide}
          label=""
          clef={o.clefSign ?? 'treble'}
          {...(o.clefSign ? { tall: o.clefSign === 'bass' ? ('above' as const) : ('below' as const) } : {})}
          notes={o.value.map((note, n) => ({ note, tone: litNote === undefined || litNote === n ? 'plain' : 'faded' }))}
        />
        <span className="flex items-center gap-1 text-lg leading-6">
          {right && <Icon name="check" size={20} />}
          {chosenWrong && <Icon name="cross" size={20} />}
          {/* the full label is the button's name */}
          {numbered ? index + 1 : t('listen.staffOption', { number: index + 1 })}
        </span>
      </span>
    );
  }
  // T5: a figure or a line of figures, with its mark after the answer
  if (o.kind === 'figure' || o.kind === 'rhythm') {
    const groups = o.kind === 'figure' ? [{ figure: o.value, rest: false, count: 1 }] : o.value;
    return (
      <span className="flex w-full flex-col items-center gap-1" aria-hidden="true">
        <RhythmLine option size={o.kind === 'rhythm' ? 'piece' : 'option'} groups={groups} label="" />
        {(right || chosenWrong || o.kind === 'rhythm') && (
          <span className="flex items-center gap-1 text-lg leading-6">
            {right && <Icon name="check" size={20} />}
            {chosenWrong && <Icon name="cross" size={20} />}
            {o.kind === 'rhythm' && index + 1}
          </span>
        )}
      </span>
    );
  }
  // T6: marks of the pulse or a written bar, numbered, with its mark after the answer
  if (o.kind === 'pulses' || o.kind === 'score') {
    return (
      <span className="flex w-full flex-col items-center gap-1" aria-hidden="true">
        {o.kind === 'pulses' ? (
          <PulseDiagramView option diagram={o.value} label="" />
        ) : (
          <MeterScoreView option size="piece" score={o.value} label="" />
        )}
        <span className="flex items-center gap-1 text-lg leading-6">
          {right && <Icon name="check" size={20} />}
          {chosenWrong && <Icon name="cross" size={20} />}
          {index + 1}
        </span>
      </span>
    );
  }
  // T7 (D2): a short or a long way up, two dots and a line; the same size of drawing for both
  if (o.kind === 'leap') {
    const [x1, y1, x2, y2] = o.value === 'short' ? [44, 40, 76, 28] : [16, 44, 104, 8];
    const [from, to] = o.direction === 'up' ? [y1, y2] : [y2, y1];
    return (
      <span className="flex w-full flex-col items-center gap-1" aria-hidden="true">
        <svg viewBox="0 0 120 52" className="h-14 w-32" fill="currentColor" stroke="currentColor">
          <line x1={x1} y1={from} x2={x2} y2={to} strokeWidth={3} strokeLinecap="round" />
          <circle cx={x1} cy={from} r={6} />
          <circle cx={x2} cy={to} r={6} />
        </svg>
        <span className="flex items-center gap-1 text-lg leading-6">
          {right && <Icon name="check" size={20} />}
          {chosenWrong && <Icon name="cross" size={20} />}
          {index + 1}
        </span>
      </span>
    );
  }
  // T10 (IN03): two notes in a row or together, still, with no names and no height
  if (o.kind === 'timeline') {
    const notes =
      o.value === 'sequence' ? [[12, 24] as const, [64, 24] as const] : [[38, 9] as const, [38, 39] as const];
    return (
      <span className="flex w-full flex-col items-center gap-1" aria-hidden="true">
        <svg viewBox="0 0 120 60" className="h-14 w-28" fill="currentColor" stroke="none">
          {notes.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={44} height={12} rx={6} />
          ))}
        </svg>
        <span className="flex items-center gap-1 text-lg leading-6">
          {right && <Icon name="check" size={20} />}
          {chosenWrong && <Icon name="cross" size={20} />}
          {index + 1}
        </span>
      </span>
    );
  }
  if (o.kind === 'attacks') {
    return (
      <span className="flex w-full flex-col items-center gap-1" aria-hidden="true">
        <AttacksDrawing heights={o.value} together={o.together} />
        <span className="flex items-center gap-1 text-lg leading-6">
          {right && <Icon name="check" size={20} />}
          {chosenWrong && <Icon name="cross" size={20} />}
          {index + 1}
        </span>
      </span>
    );
  }
  // T8 (EM50): a still diagram of steps, T and ST, each as wide as its size; (EM51) a keyboard lit
  if (o.kind === 'steps' || o.kind === 'keys') {
    return (
      <span className="flex w-full flex-col items-center gap-1" aria-hidden="true">
        {o.kind === 'steps' ? (
          <StepsDiagram steps={o.value} />
        ) : (
          <PianoKeyboard view={o.value} fit mini label="" noteName={(n) => noteName(n.note)} />
        )}
        <span className="flex items-center gap-1 text-lg leading-6">
          {right && <Icon name="check" size={20} />}
          {chosenWrong && <Icon name="cross" size={20} />}
          {index + 1}
        </span>
      </span>
    );
  }
  // T9 (AC59, AC60): a staff with its key signature, or a key signature alone, numbered
  if (o.kind === 'keyStaff' || o.kind === 'keySignature') {
    return (
      <span className="flex w-full flex-col items-center gap-1" aria-hidden="true">
        <KeyStaffView
          option
          staff={o.kind === 'keyStaff' ? o.value : { clef: o.value.clef, signs: o.value.signs, notes: [] }}
          label=""
        />
        <span className="flex items-center gap-1 text-lg leading-6">
          {right && <Icon name="check" size={20} />}
          {chosenWrong && <Icon name="cross" size={20} />}
          {index + 1}
        </span>
      </span>
    );
  }
  if (o.kind === 'arrow') return <WayArrows way={o.value} label={label} compact={compactArrows} />;
  if (o.kind === 'bars') {
    // T1 v2.0 (TD): one scale for both drawings
    const longest = Math.max(...options.flatMap((c) => (c.kind === 'bars' ? c.value : [])));
    return <BarsDrawing lengths={o.value} label={label} longest={longest} />;
  }
  if (o.kind === 'contour') {
    // one scale for all the drawings: they start at the same height (T1 v2.0)
    const top = Math.max(...options.flatMap((c) => (c.kind === 'contour' ? c.value : [])));
    return <ContourDrawing heights={o.value} label={label} top={top} />;
  }
  if (o.kind === 'instrument') {
    return (
      <span className="flex flex-col items-center gap-1" aria-hidden="true">
        <Icon name={o.value} size={36} />
        {label}
      </span>
    );
  }
  return undefined;
}
