import { type KeyboardKey, type PitchedNote, keyboard } from '@clube/theory';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '../../hooks';
import { Icon } from '../atoms';

/**
 * How a key shows after a tap or an answer. `missed`: a right key the student did not tap ("faltou um
 * Dó"): green outline and a small ✓. `inside`: a key of what is on the screen (a scale), not one chosen.
 */
export type KeyMark = 'chosen' | 'inside' | 'correct' | 'wrong' | 'missed';

export interface KeyboardViewProps {
  first: PitchedNote;
  whiteKeys: number;
  /** Note names written on the white keys. */
  labels: boolean;
  /** Keys lit by the question (MIDI numbers). */
  lit: readonly number[];
}

/**
 * What a key says inside, besides its name (the Laboratório): a dot (marked) or its degrees, two when
 * two notes share the key (uníssono, 2ª diminuta), and an outline for the note that gives a mode its color.
 */
export type KeyInfo = {
  outlined?: boolean;
  /** Its name here, in place of the one of the white key: Mi♯ on the key of Fá. */
  name?: string;
} & ({ kind: 'dot' } | { kind: 'degrees'; degrees: readonly string[] });

/** Widest a white key gets, and the narrowest before the keyboard scrolls sideways (token tecla-piano). */
const MAX_WHITE = 64;
const MIN_WHITE = 44;
/** Half of the dot on the Dó central (`size-3`). */
const DOT = 6;
/** MIDI number of the Dó central. */
const MIDDLE_C = 60;

/** The black keys of each whole group on a keyboard, from the left (a group cut by an edge is left out). */
function wholeGroups(blacks: readonly KeyboardKey[]): KeyboardKey[][] {
  const groups: KeyboardKey[][] = [];
  for (const key of blacks) {
    const last = groups.at(-1);
    const same = last?.[0]?.group?.size === key.group?.size && last?.[0]?.group?.octave === key.group?.octave;
    if (last && same) last.push(key);
    else groups.push([key]);
  }
  return groups.filter((g) => g.length === g[0]!.group!.size);
}

/** Where the Dó central is: on the screen, or past one end of what shows of the keyboard. */
export type MiddleCPlace = 'inView' | 'left' | 'right';

const KEY_FACE: Record<KeyMark | 'lit' | 'plain', { white: string; black: string }> = {
  // the keys are light in both themes: the names on them are always dark
  plain: { white: 'bg-tecla-branca text-tecla-preta', black: 'bg-tecla-preta' },
  lit: { white: 'bg-destaque text-texto-sobre-destaque', black: 'bg-destaque' },
  // a tap not yet graded: the blue of a chosen place (as in Monte a sequência), never a result color
  chosen: { white: 'bg-item-ativo text-texto ring-4 ring-primaria ring-inset', black: 'bg-primaria-hover' },
  inside: { white: 'bg-item-ativo text-texto', black: 'bg-primaria-hover' },
  correct: { white: 'bg-acerto text-texto-sobre-acerto', black: 'bg-acerto text-texto-sobre-acerto' },
  wrong: { white: 'bg-erro text-texto-sobre-erro', black: 'bg-erro text-texto-sobre-erro' },
  missed: {
    white: 'bg-tecla-branca text-acerto ring-4 ring-acerto ring-inset',
    black: 'bg-tecla-preta text-acerto ring-4 ring-acerto',
  },
};

/**
 * A piano keyboard of 1 or 2 octaves, from any white key. With `onTap` the keys are buttons
 * (each tap also sounds, see the caller); without it the keyboard is a picture of the
 * question, such as a lit key. Marks show ✓ and ✗ next to the color, never color alone.
 * Two octaves on a phone are too narrow for a finger: the keyboard scrolls sideways,
 * starting with the lit key in view. With `fit` (an answered question, no more taps) it
 * shrinks to show every key at once: 44px is the size for a finger, not for the eye.
 * `middleC` puts a dot on the Dó central, so the octave of a lit key can be told.
 * `numbers` writes "1" and "2" under two lit keys, for "Qual delas é o Mi?".
 */
export function PianoKeyboard({
  view,
  marks = {},
  onTap,
  disabled = false,
  noteName,
  label,
  fit = false,
  reveal,
  numbers,
  middleC = false,
  dot,
  onMiddleC,
  short = false,
  mini = false,
  groupAreas = false,
  way,
  keyInfo,
  sounding,
  keyName,
  narrowestKey = MIN_WHITE,
  follow = false,
  lowOnWide = false,
}: {
  view: KeyboardViewProps;
  /** T7 (T6): an arrow under the keys, from the start of a way to its arrival, over the real keys. */
  way?: { readonly from: number; readonly to: number } | undefined;
  marks?: Readonly<Record<number, KeyMark>>;
  onTap?: ((midi: number) => void) | undefined;
  disabled?: boolean;
  /** Name of a white key's note, for labels and screen readers. */
  noteName: (note: PitchedNote) => string;
  /** Accessible name of the keyboard as a picture (no `onTap`). */
  label?: string | undefined;
  /** Shrink to the width of the screen, without scrolling. */
  fit?: boolean;
  /**
   * A key that must be in view at the start. The keyboard goes to one end or the other, never
   * centers on the key: that would tell the answer (T3.6).
   */
  reveal?: number | undefined;
  /** A number under each of these white keys, in order: 1, 2. */
  numbers?: readonly number[] | undefined;
  /** Marks the Dó central with a dot. */
  middleC?: boolean;
  /**
   * T3 v2.0: marks this white key with the dot instead, the reference of register; `onMiddleC`
   * then tells where it is.
   */
  dot?: number | undefined;
  /**
   * Told where its dot is, at the start and when the keyboard is dragged. The caller then says which
   * way to drag, so the line under the keyboard does not say it again.
   */
  onMiddleC?: ((place: MiddleCPlace) => void) | undefined;
  /** Lower on phones: an answered question with a tall staff above it. */
  short?: boolean;
  /**
   * A small picture inside an answer button (T3 v2.0, CT: two keyboards to choose from); with
   * `fit`, only to look at.
   */
  mini?: boolean;
  /**
   * T2 v2.0 (G1): a strip above each whole group of black keys, as wide as the group, that taps
   * the group: a bigger target than the narrow black keys, above the keyboard so it never covers a
   * white key. Every group has one, so none tells the answer.
   */
  groupAreas?: boolean;
  /** A dot or degrees inside these keys, by MIDI number. */
  keyInfo?: Readonly<Record<number, KeyInfo>> | undefined;
  /** Keys sounding now: lit over any mark, which comes back after the sound. */
  sounding?: readonly number[] | undefined;
  /** Name of any key for screen readers, black ones too, where naming a key gives no answer away. */
  keyName?: ((midi: number) => string) | undefined;
  /** How narrow a white key gets, in px, before the keyboard scrolls sideways. */
  narrowestKey?: number;
  /** While it scrolls, the keyboard goes by itself to the key sounding. */
  follow?: boolean;
  /** On a computer, as low as `short` is on a phone: what is under or over it stays on the screen. */
  lowOnWide?: boolean;
}) {
  const { t } = useTranslation();
  const keys = useMemo(() => keyboard(view.first, view.whiteKeys), [view.first, view.whiteKeys]);
  const whites = keys.filter((k) => k.color === 'white');
  const blacks = keys.filter((k) => k.color === 'black');
  const scroller = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  // keys hidden past each end, for the arrows over the edges
  const [hidden, setHidden] = useState({ left: false, right: false });
  const portrait = useMediaQuery('(orientation: portrait)');
  const findHidden = () => {
    const box = scroller.current;
    if (!box) return;
    const left = box.scrollLeft > 1;
    const right = box.scrollLeft + box.clientWidth < box.scrollWidth - 1;
    if (left !== hidden.left || right !== hidden.right) setHidden({ left, right });
  };
  const litKey = view.lit[0];
  // two keys lit (Tecla 1 or 2): the middle between them, so both are whole on a narrow screen
  const lastLit = view.lit.at(-1);
  const [middleCPlace, setMiddleCPlace] = useState<MiddleCPlace>();
  const findMiddleC = () => {
    const box = scroller.current;
    const key = box?.querySelector<HTMLElement>(`[data-midi="${dot ?? MIDDLE_C}"]`);
    if (!box?.clientWidth || !key || !onMiddleC) return;
    // the whole dot, in the middle of the key
    const center = key.offsetLeft + key.offsetWidth / 2;
    const place =
      center - DOT < box.scrollLeft ? 'left' : center + DOT > box.scrollLeft + box.clientWidth ? 'right' : 'inView';
    if (place === middleCPlace) return;
    setMiddleCPlace(place);
    onMiddleC(place);
  };

  // show the lit key (or the start) and say when the keyboard can be dragged
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const check = () => setScrolls(box.scrollWidth > box.clientWidth + 1);
    check();
    const target = litKey !== undefined ? box.querySelector<HTMLElement>(`[data-midi="${litKey}"]`) : null;
    const last = lastLit !== undefined ? box.querySelector<HTMLElement>(`[data-midi="${lastLit}"]`) : null;
    if (reveal !== undefined) {
      const key = box.querySelector<HTMLElement>(`[data-midi="${reveal}"]`);
      const inView = !key || key.offsetLeft + key.offsetWidth <= box.clientWidth;
      box.scrollLeft = inView ? 0 : box.scrollWidth;
    } else if (target) {
      const right = (last ?? target).offsetLeft + (last ?? target).offsetWidth;
      box.scrollLeft = (target.offsetLeft + right) / 2 - box.clientWidth / 2;
    } else box.scrollLeft = 0;
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [litKey, lastLit, reveal, view.first, view.whiteKeys, fit]);
  // one key at a time: with two at once there is no single place to go to
  const followed = follow && sounding?.length === 1 ? sounding[0] : undefined;
  useEffect(() => {
    const box = scroller.current;
    const key = followed === undefined ? null : box?.querySelector<HTMLElement>(`[data-midi="${followed}"]`);
    if (!box || !key) return;
    const inView =
      key.offsetLeft >= box.scrollLeft && key.offsetLeft + key.offsetWidth <= box.scrollLeft + box.clientWidth;
    if (!inView) box.scrollLeft = key.offsetLeft + key.offsetWidth / 2 - box.clientWidth / 2;
  }, [followed]);
  // after the effect above, which moves the keyboard; each only sets what changed
  useEffect(() => {
    const look = () => {
      findMiddleC();
      findHidden();
    };
    look();
    window.addEventListener('resize', look);
    return () => window.removeEventListener('resize', look);
  });

  const n = whites.length;
  const interactive = Boolean(onTap);
  // the whole groups of black keys on the keyboard, from the left
  const groups = groupAreas ? wholeGroups(blacks) : [];

  const face = (midi: number) =>
    sounding?.includes(midi) ? 'lit' : (marks[midi] ?? (view.lit.includes(midi) ? 'lit' : 'plain'));
  // a black key with something written in it stays black in both themes: what it says marks it
  const blackFace = (midi: number) =>
    keyInfo?.[midi] && (face(midi) === 'chosen' || face(midi) === 'inside')
      ? 'bg-tecla-preta'
      : KEY_FACE[face(midi)].black;
  const outline = (midi: number) => (keyInfo?.[midi]?.outlined ? ['ring-4 ring-destaque ring-inset'] : []);
  const markIcon = (midi: number) => {
    const mark = marks[midi];
    return mark === 'correct' || mark === 'missed' ? 'check' : mark === 'wrong' ? 'cross' : undefined;
  };

  const whiteName = (i: number) => {
    const note = whites[i]!.note!;
    if (keyName) return keyName(whites[i]!.midi);
    return view.labels ? t('keyboard.namedKey', { note: noteName(note) }) : t('keyboard.whiteKey', { number: i + 1 });
  };

  const keyProps = (midi: number, name: string) =>
    interactive
      ? {
          type: 'button' as const,
          'aria-label': `${name}${view.lit.includes(midi) ? ` (${t('keyboard.lit')})` : ''}${midi === dot ? ` (${t('keyboard.dotted')})` : ''}`,
          disabled,
          'aria-pressed': marks[midi] === 'chosen' ? true : undefined,
          onClick: () => onTap?.(midi),
        }
      : { 'aria-hidden': true };

  const Key = interactive ? 'button' : 'div';

  return (
    // `fit` and `mini` take the width they are given: inside a centered column, keys with no width of
    // their own would shrink to nothing
    <div className={`flex flex-col ${mini || fit ? 'w-full' : ''} ${mini ? 'gap-1' : 'gap-2'}`}>
      <div className="relative">
        <div
          ref={scroller}
          onScroll={() => {
            findMiddleC();
            findHidden();
          }}
          className="overflow-x-auto overscroll-x-contain rounded-xl"
          role={interactive ? 'group' : 'img'}
          aria-label={
            interactive
              ? t('keyboard.label', { count: n })
              : (label ?? t(view.lit.length > 0 ? 'keyboard.litLabel' : 'keyboard.label', { count: n }))
          }
        >
          {groups.length > 0 && (
            <div
              className="relative mx-auto h-12"
              style={{ minWidth: fit ? 0 : n * narrowestKey, maxWidth: n * MAX_WHITE }}
            >
              {groups.map((group, i) => {
                const first = group[0]!;
                const last = group.at(-1)!;
                return (
                  <button
                    key={first.midi}
                    type="button"
                    data-group-area={first.midi}
                    aria-label={t('keyboard.groupArea', { number: i + 1 })}
                    disabled={disabled}
                    onClick={() => onTap?.(first.midi)}
                    className="absolute inset-y-0 rounded-t-xl border-2 border-b-0 border-borda bg-superficie"
                    style={{
                      left: `${((first.whiteIndex + 1 - 0.29) / n) * 100}%`,
                      width: `${((last.whiteIndex - first.whiteIndex + 0.58) / n) * 100}%`,
                    }}
                  />
                );
              })}
            </div>
          )}
          <div
            className={`relative mx-auto flex ${mini ? 'h-[64px] md:h-[96px]' : `${short ? 'h-[160px]' : 'h-[196px]'} deitado:h-[128px] md:h-[220px]${lowOnWide ? ' lg:h-[160px]' : ''}`}`}
            style={{ minWidth: fit ? 0 : n * narrowestKey, maxWidth: n * MAX_WHITE }}
          >
            {whites.map((key, i) => {
              const icon = markIcon(key.midi);
              return (
                <Key
                  key={key.midi}
                  data-midi={key.midi}
                  data-mark={marks[key.midi]}
                  {...keyProps(key.midi, whiteName(i))}
                  className={[
                    'flex h-full flex-1 flex-col items-center justify-end gap-1 rounded-b-xl border border-fora-borda pb-3 text-base font-bold transition-[background-color,transform]',
                    KEY_FACE[face(key.midi)].white,
                    interactive && !disabled ? 'active:scale-y-[0.98]' : '',
                    ...outline(key.midi),
                  ].join(' ')}
                >
                  {icon && <Icon name={icon} size={marks[key.midi] === 'missed' ? 16 : 22} />}
                  {((middleC && key.midi === MIDDLE_C) || key.midi === dot) && (
                    <span data-middle-c className="size-3 rounded-full bg-current" />
                  )}
                  {keyInfo?.[key.midi] && <KeyText info={keyInfo[key.midi]!} />}
                  {view.labels && <span>{keyInfo?.[key.midi]?.name ?? noteName(key.note!)}</span>}
                </Key>
              );
            })}
            {blacks.map((key, i) => {
              const icon = markIcon(key.midi);
              return (
                <Key
                  key={key.midi}
                  data-midi={key.midi}
                  data-mark={marks[key.midi]}
                  {...keyProps(key.midi, keyName?.(key.midi) ?? t('keyboard.blackKey', { number: i + 1 }))}
                  className={[
                    // the outline in the white of the keys is the gap of a real piano: a black key never
                    // melts into a white one of the same color (two lit keys side by side, T7)
                    'absolute top-0 flex h-[58%] -translate-x-1/2 flex-col items-center justify-end rounded-b-lg border-t-0 border-tecla-branca pb-2 text-texto-sobre-primaria',
                    mini ? 'border' : 'border-2',
                    blackFace(key.midi),
                    ...outline(key.midi),
                  ].join(' ')}
                  style={{ left: `${((key.whiteIndex + 1) / n) * 100}%`, width: `${(0.58 / n) * 100}%` }}
                >
                  {icon && <Icon name={icon} size={18} />}
                  {keyInfo?.[key.midi] && <KeyText info={keyInfo[key.midi]!} black={face(key.midi) !== 'lit'} />}
                </Key>
              );
            })}
          </div>
          {way && <WayArrow keys={keys} whites={n} way={way} />}
          {numbers && (
            <div
              className={`mx-auto flex font-extrabold ${mini ? 'text-xl leading-6' : 'pt-1 text-2xl leading-7 text-texto'}`}
              style={{ minWidth: fit ? 0 : n * narrowestKey, maxWidth: n * MAX_WHITE }}
              aria-hidden="true"
            >
              {whites.map((key) => (
                <span key={key.midi} className="flex-1 text-center">
                  {numbers.includes(key.midi) ? numbers.indexOf(key.midi) + 1 : ''}
                </span>
              ))}
            </div>
          )}
        </div>
        {interactive && scrolls && !fit && (
          <>
            {hidden.left && <EdgeArrow side="left" />}
            {hidden.right && <EdgeArrow side="right" />}
          </>
        )}
      </div>
      {interactive && scrolls && !fit && (
        // keeps its place when the caller says it: the keys never move under the finger. A phone
        // held upright is told to turn: lying down, 15 white keys fit without dragging
        <p
          className={`flex items-center gap-2 text-base ${portrait ? 'font-semibold text-texto' : 'text-texto-secundario'} ${middleCPlace === 'left' || middleCPlace === 'right' ? 'invisible' : ''}`}
        >
          {portrait && <Icon name="rotate" size={22} />}
          {t(portrait ? 'keyboard.turn' : 'keyboard.drag')}
        </p>
      )}
    </div>
  );
}

/** The dot or the degrees inside a key; two degrees go one over the other, so they fit a black key. */
function KeyText({ info, black = false }: { info: KeyInfo; black?: boolean }) {
  const color = black ? 'text-tecla-branca' : '';
  if (info.kind === 'dot') return <span data-key-dot className={`size-3 rounded-full bg-current ${color}`} />;
  return (
    <span
      data-key-degrees
      className={`flex flex-col items-center text-base leading-5 font-extrabold tracking-tighter ${color}`}
    >
      {info.degrees.map((degree, i) => (
        <span key={i}>{degree}</span>
      ))}
    </span>
  );
}

/**
 * Over an end of a keyboard that goes on past it: the keys fade into the page under an arrow, so
 * the hidden keys are seen to be there. It lets taps through, and never points at the answer:
 * it is there whenever keys are hidden on that side.
 */
function EdgeArrow({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      aria-hidden="true"
      data-edge={side}
      className={`pointer-events-none absolute inset-y-0 flex w-10 items-center text-texto ${
        side === 'left'
          ? 'left-0 justify-start rounded-l-xl bg-gradient-to-r'
          : 'right-0 justify-end rounded-r-xl bg-gradient-to-l'
      } from-fundo to-transparent`}
    >
      <Icon name={side === 'left' ? 'back' : 'forward'} size={28} />
    </div>
  );
}

/**
 * The arrow of a way (T7, T6 "setas de percurso"): a dot under the start key and an arrow head under
 * the arrival, at the center of each key (a black key sits on the line between two whites). Drawn
 * the same for one key or two away, so only the keys it covers tell the distance.
 */
function WayArrow({
  keys,
  whites,
  way,
}: {
  keys: readonly { midi: number; color: string; whiteIndex: number }[];
  whites: number;
  way: { readonly from: number; readonly to: number };
}) {
  const at = (midi: number) => {
    const key = keys.find((k) => k.midi === midi);
    if (!key) return 50;
    return ((key.color === 'white' ? key.whiteIndex + 0.5 : key.whiteIndex + 1) / whites) * 100;
  };
  const [x1, x2] = [at(way.from), at(way.to)];
  const head = x2 > x1 ? -1 : 1;
  return (
    <svg
      className="mx-auto block h-5 w-full overflow-visible text-texto"
      style={{ maxWidth: whites * MAX_WHITE }}
      aria-hidden="true"
      data-way
    >
      <line x1={`${x1}%`} y1="10" x2={`${x2}%`} y2="10" stroke="currentColor" strokeWidth="2" />
      <circle cx={`${x1}%`} cy="10" r="3" fill="currentColor" />
      <svg x={`${x2}%`} y="10" overflow="visible">
        <path d={`M0 0 L${head * 6} -5 L${head * 6} 5 Z`} fill="currentColor" />
      </svg>
    </svg>
  );
}
