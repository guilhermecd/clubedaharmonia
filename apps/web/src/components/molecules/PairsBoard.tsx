import type { PairCard } from '@clube/games';
import { type Letter, samePitchedNote } from '@clube/theory';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { clefName, placeInClef } from '../../game-text/clef-text';
import { letterName } from '../../game-text/keyboard-text';
import { Button, Icon } from '../atoms';
import { Staff } from './Staff';

type Side = 'note' | 'name';

/** T5: a card drawn by the game (a figure, a group, a rest), with what screen readers say. */
export interface PairDrawing {
  content: ReactNode;
  label: string;
}

/** How a card shows: alone, waiting for its pair, linked; and after the answer. */
const LOOKS = {
  idle: 'border-borda bg-superficie text-texto enabled:hover:border-primaria',
  chosen: 'border-destaque bg-superficie text-texto ring-2 ring-destaque',
  linked: 'border-primaria bg-item-ativo text-texto',
  correct: 'border-acerto bg-acerto text-texto-sobre-acerto',
  // a note the student linked to another name
  wrong: 'border-erro bg-erro text-texto-sobre-erro',
  // its right name
  missed: 'border-acerto bg-superficie text-texto ring-2 ring-acerto',
} as const;
type Look = keyof typeof LOOKS;

/** Height of the middle of a row, in % of the board. */
const middle = (row: number, rows: number) => (100 * (row + 0.5)) / rows;

/**
 * Pares: notes on the left, names (or the same notes on the other clef) on the right. Tap one of each side to link them; tap a linked
 * card to undo it. Each pair has a line and the same number on its two cards, never only a
 * color. "Pronto" waits for every pair. Use a `key` per question: it keeps the links.
 */
export function PairsBoard({
  cards,
  names,
  partners,
  disabled = false,
  matches,
  sounding,
  drawings,
  words = false,
  onReady,
}: {
  cards: readonly PairCard[];
  /**
   * T5: the two columns drawn by the game instead of notes and names (`cards` and `names` empty):
   * figures on the left, groups or rests of the same length on the right.
   */
  /** T10: the `drawings` are words: the number and its mark go under them, never over. */
  words?: boolean;
  drawings?: { cards: readonly PairDrawing[]; partners: readonly PairDrawing[] } | undefined;
  names: readonly Letter[];
  /** Instead of the names: the same notes on the other clef. */
  partners?: readonly PairCard[] | undefined;
  disabled?: boolean;
  /** The name of each card, once graded. */
  matches?: readonly number[] | undefined;
  /** The card sounding now: the others step back. */
  sounding?: number | undefined;
  onReady: (pairs: number[]) => void;
}) {
  const { t } = useTranslation();
  // the name linked to each card
  const rows = drawings?.cards.length ?? cards.length;
  const [links, setLinks] = useState<readonly (number | undefined)[]>(() =>
    Array.from({ length: rows }, () => undefined),
  );
  /** A card tapped and still without a pair. */
  const [chosen, setChosen] = useState<{ side: Side; index: number }>();
  const locked = disabled || Boolean(matches);
  const pairs = links.filter((name) => name !== undefined);
  const shown = matches ?? links;
  const isRight = (card: number) => matches !== undefined && links[card] === matches[card];

  const tap = (side: Side, index: number) => {
    const card = side === 'note' ? index : links.indexOf(index);
    if (card >= 0 && links[card] !== undefined) {
      setLinks(links.map((name, i) => (i === card ? undefined : name)));
      setChosen(undefined);
    } else if (!chosen || chosen.side === side) {
      setChosen(chosen?.index === index ? undefined : { side, index });
    } else {
      const [from, to] = side === 'note' ? [index, chosen.index] : [chosen.index, index];
      setLinks(links.map((name, i) => (i === from ? to : name)));
      setChosen(undefined);
    }
  };

  const lookOf = (side: Side, index: number, card: number): Look => {
    if (matches) return isRight(card) ? 'correct' : side === 'note' ? 'wrong' : 'missed';
    if (card >= 0 && links[card] !== undefined) return 'linked';
    return chosen?.side === side && chosen.index === index ? 'chosen' : 'idle';
  };

  const column = (side: Side, buttons: ReactNode) => (
    <div key={side} className="grid" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
      {buttons}
    </div>
  );
  const button = (side: Side, index: number, label: string, content: ReactNode) => {
    const card = side === 'note' ? index : shown.indexOf(index);
    const look = lookOf(side, index, card);
    const badge = (
      <span
        aria-hidden="true"
        // two staves leave less room: the number goes over the end of the lines
        className={
          words
            ? 'flex h-7 shrink-0 items-center gap-1'
            : `flex w-7 shrink-0 flex-col items-center gap-1 ${partners || drawings ? 'absolute right-1 bg-inherit' : ''}`
        }
      >
        {card >= 0 && shown[card] !== undefined && (
          <span className="flex size-7 items-center justify-center rounded-full border-2 border-current text-base font-extrabold">
            {card + 1}
          </span>
        )}
        {look === 'correct' && <Icon name="check" size={20} />}
        {look === 'wrong' && <Icon name="cross" size={20} />}
      </span>
    );
    return (
      // the space between the rows is inside them, so the lines start at the middle of the cards
      <div key={index} className="flex py-1">
        <button
          type="button"
          aria-label={label}
          aria-pressed={look === 'chosen'}
          data-look={look}
          disabled={locked}
          onClick={() => tap(side, index)}
          className={`relative flex w-full min-w-0 items-center gap-1 rounded-xl border-2 px-2 py-1 ${words ? 'flex-col' : ''} ${LOOKS[look]}`}
        >
          {side === 'name' && !words && badge}
          {content}
          {(side === 'note' || words) && badge}
        </button>
      </div>
    );
  };

  const staff = ({ note, clefSign = 'treble' }: PairCard, card: number) => (
    <span aria-hidden="true" className="flex min-w-0 flex-1 justify-center">
      <Staff
        option
        oneNote
        // these notes are under the treble clef and over the bass clef
        tall={partners ? (clefSign === 'treble' ? 'below' : 'above') : false}
        clef={clefSign}
        label=""
        notes={[{ note, tone: sounding === undefined || sounding === card ? 'plain' : 'faded' }]}
      />
    </span>
  );
  const placeWords = ({ note, clefSign = 'treble' }: PairCard, i: number) => ({
    number: i + 1,
    place: placeInClef(t, note, clefSign),
    clef: clefName(t, clefSign),
  });
  const columns =
    partners || drawings
      ? 'grid-cols-[minmax(0,1fr)_2rem_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_4rem_minmax(0,1fr)]'
      : 'grid-cols-[minmax(0,1.6fr)_2.5rem_minmax(0,1fr)] md:grid-cols-[minmax(0,1.6fr)_4rem_minmax(0,1fr)]';

  return (
    <div className="flex flex-col gap-2">
      <div className={`grid ${columns}`}>
        {column(
          'note',
          drawings?.cards.map((drawn, i) => {
            const name = shown[i];
            const label =
              name === undefined ? drawn.label : t('rhythm.labels.linked', { item: drawn.label, number: i + 1 });
            return button(
              'note',
              i,
              label,
              <span aria-hidden="true" className="flex min-w-0 flex-1 justify-center">
                {drawn.content}
              </span>,
            );
          }) ??
            cards.map((pairCard, i) => {
              const name = shown[i];
              const words = placeWords(pairCard, i);
              return button(
                'note',
                i,
                name === undefined
                  ? t('staff.pairs.card', words)
                  : partners
                    ? t('staff.pairs.cardWithPartner', { ...words, partner: name + 1 })
                    : t('staff.pairs.cardLinked', { ...words, note: letterName(names[name]!) }),
                staff(pairCard, i),
              );
            }),
        )}
        {/* absolute: the drawing never makes the board taller */}
        <div className="relative">
          <svg
            aria-hidden="true"
            className="absolute inset-0 size-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {shown.map((name, card) =>
              name === undefined ? null : (
                <line
                  key={card}
                  data-link={card + 1}
                  x1="0"
                  y1={middle(card, rows)}
                  x2="100"
                  y2={middle(name, rows)}
                  className={matches ? 'stroke-acerto' : 'stroke-primaria'}
                  strokeWidth={4}
                  strokeDasharray={matches && !isRight(card) ? '7 6' : undefined}
                  vectorEffect="non-scaling-stroke"
                />
              ),
            )}
          </svg>
        </div>
        {column(
          'name',
          drawings?.partners.map((drawn, i) => {
            const card = shown.indexOf(i);
            const label = card < 0 ? drawn.label : t('rhythm.labels.linked', { item: drawn.label, number: card + 1 });
            return button(
              'name',
              i,
              label,
              <span aria-hidden="true" className="flex min-w-0 flex-1 justify-center">
                {drawn.content}
              </span>,
            );
          }) ??
            partners?.map((partner, i) => {
              const card = shown.indexOf(i);
              const words = placeWords(partner, i);
              const label =
                card < 0
                  ? t('staff.pairs.partner', words)
                  : t('staff.pairs.partnerLinked', { ...words, note: card + 1 });
              // it lights with its own note, also before the links are graded
              const note = cards.findIndex((c) => samePitchedNote(c.note, partner.note));
              return button('name', i, label, staff(partner, note));
            }) ??
            names.map((letter, i) => {
              const card = shown.indexOf(i);
              const note = letterName(letter);
              return button(
                'name',
                i,
                card < 0 ? note : t('staff.pairs.nameLinked', { note, number: card + 1 }),
                <span aria-hidden="true" className="flex-1 pr-3 text-center text-[26px] leading-[30px] font-extrabold">
                  {note}
                </span>,
              );
            }),
        )}
      </div>
      {!matches && (
        <Button fullWidth disabled={locked || pairs.length < rows} onClick={() => onReady(pairs)}>
          {t('staff.pairs.ready')}
        </Button>
      )}
    </div>
  );
}
