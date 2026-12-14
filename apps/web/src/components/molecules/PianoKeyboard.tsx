import { type PitchedNote, keyboard } from '@clube/theory';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../atoms';

/** How a key shows after a tap or an answer. */
export type KeyMark = 'chosen' | 'correct' | 'wrong';

export interface KeyboardViewProps {
  first: PitchedNote;
  whiteKeys: number;
  /** Note names written on the white keys. */
  labels: boolean;
  /** Keys lit by the question (MIDI numbers). */
  lit: readonly number[];
}

/** Widest a white key gets, and the narrowest before the keyboard scrolls sideways (token tecla-piano). */
const MAX_WHITE = 64;
const MIN_WHITE = 44;

const KEY_FACE: Record<KeyMark | 'lit' | 'plain', { white: string; black: string }> = {
  plain: { white: 'bg-tecla-branca text-texto', black: 'bg-tecla-preta' },
  lit: { white: 'bg-destaque text-texto-sobre-destaque', black: 'bg-destaque' },
  chosen: { white: 'bg-borda text-texto', black: 'bg-primaria-hover' },
  correct: { white: 'bg-acerto text-texto-sobre-acerto', black: 'bg-acerto text-texto-sobre-acerto' },
  wrong: { white: 'bg-fora text-texto-sobre-fora', black: 'bg-fora text-texto-sobre-fora' },
};

/**
 * A piano keyboard of 1 or 2 octaves, from any white key. With `onTap` the keys are buttons
 * (each tap also sounds, see the caller); without it the keyboard is a picture of the
 * question, such as a lit key. Marks show ✓ and ✗ next to the color, never color alone.
 * Two octaves on a phone are too narrow for a finger: the keyboard scrolls sideways,
 * starting with the lit key in view.
 */
export function PianoKeyboard({
  view,
  marks = {},
  onTap,
  disabled = false,
  noteName,
  label,
}: {
  view: KeyboardViewProps;
  marks?: Readonly<Record<number, KeyMark>>;
  onTap?: ((midi: number) => void) | undefined;
  disabled?: boolean;
  /** Name of a white key's note, for labels and screen readers. */
  noteName: (note: PitchedNote) => string;
  /** Accessible name of the keyboard as a picture (no `onTap`). */
  label?: string;
}) {
  const { t } = useTranslation();
  const keys = useMemo(() => keyboard(view.first, view.whiteKeys), [view.first, view.whiteKeys]);
  const whites = keys.filter((k) => k.color === 'white');
  const blacks = keys.filter((k) => k.color === 'black');
  const scroller = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const litKey = view.lit[0];

  // show the lit key (or the start) and say when the keyboard can be dragged
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const check = () => setScrolls(box.scrollWidth > box.clientWidth + 1);
    check();
    const target = litKey !== undefined ? box.querySelector<HTMLElement>(`[data-midi="${litKey}"]`) : null;
    box.scrollLeft = target ? target.offsetLeft + target.offsetWidth / 2 - box.clientWidth / 2 : 0;
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [litKey, view.first, view.whiteKeys]);

  const n = whites.length;
  const interactive = Boolean(onTap);

  const face = (midi: number) => marks[midi] ?? (view.lit.includes(midi) ? 'lit' : 'plain');
  const markIcon = (midi: number) => {
    const mark = marks[midi];
    return mark === 'correct' ? 'check' : mark === 'wrong' ? 'cross' : undefined;
  };

  const whiteName = (i: number) => {
    const note = whites[i]!.note!;
    return view.labels ? t('keyboard.namedKey', { note: noteName(note) }) : t('keyboard.whiteKey', { number: i + 1 });
  };

  const keyProps = (midi: number, name: string) =>
    interactive
      ? {
          type: 'button' as const,
          'aria-label': `${name}${view.lit.includes(midi) ? ` (${t('keyboard.lit')})` : ''}`,
          disabled,
          onClick: () => onTap?.(midi),
        }
      : { 'aria-hidden': true };

  const Key = interactive ? 'button' : 'div';

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={scroller}
        className="overflow-x-auto overscroll-x-contain rounded-xl"
        role={interactive ? 'group' : 'img'}
        aria-label={
          interactive
            ? t('keyboard.label', { count: n })
            : (label ?? t(view.lit.length > 0 ? 'keyboard.litLabel' : 'keyboard.label', { count: n }))
        }
      >
        <div
          className="relative mx-auto flex h-[196px] md:h-[220px]"
          style={{ minWidth: n * MIN_WHITE, maxWidth: n * MAX_WHITE }}
        >
          {whites.map((key, i) => {
            const icon = markIcon(key.midi);
            return (
              <Key
                key={key.midi}
                data-midi={key.midi}
                {...keyProps(key.midi, whiteName(i))}
                className={[
                  'flex h-full flex-1 flex-col items-center justify-end gap-1 rounded-b-xl border border-fora-borda pb-3 text-base font-bold transition-[background-color,transform]',
                  KEY_FACE[face(key.midi)].white,
                  interactive && !disabled ? 'active:scale-y-[0.98]' : '',
                ].join(' ')}
              >
                {icon && <Icon name={icon} size={22} />}
                {view.labels && <span>{noteName(key.note!)}</span>}
              </Key>
            );
          })}
          {blacks.map((key, i) => {
            const icon = markIcon(key.midi);
            return (
              <Key
                key={key.midi}
                data-midi={key.midi}
                {...keyProps(key.midi, t('keyboard.blackKey', { number: i + 1 }))}
                className={[
                  'absolute top-0 flex h-[58%] -translate-x-1/2 flex-col items-center justify-end rounded-b-lg pb-2 text-texto-sobre-primaria',
                  KEY_FACE[face(key.midi)].black,
                ].join(' ')}
                style={{ left: `${((key.whiteIndex + 1) / n) * 100}%`, width: `${(0.58 / n) * 100}%` }}
              >
                {icon && <Icon name={icon} size={18} />}
              </Key>
            );
          })}
        </div>
      </div>
      {interactive && scrolls && <p className="text-base text-texto-secundario">{t('keyboard.drag')}</p>}
    </div>
  );
}
