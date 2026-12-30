import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Icon } from '../atoms';

const PLACE =
  'flex w-full items-center justify-center gap-1 rounded-xl text-[22px] leading-7 font-extrabold md:text-2xl';
/** The height of a place and of a card: taller for drawings (T5: figures to read), as tall as a word otherwise. */
const HEIGHT = { word: { place: 'h-14 md:h-16', card: 'h-16' }, drawn: { place: 'h-20', card: 'h-20' } } as const;

/**
 * Monte a sequência: empty places and cards with words, some of them extra. A card tapped goes
 * to the first empty place, the one in orange; a place tapped gives its card back. "Pronto"
 * waits for every place. It knows nothing about notes: T4.7 orders names of notes, T8 will build
 * scales. With `reusable` (T3 v2.0), the cards are a bank: a name goes to several places. The
 * places and the cards come apart, so the screen says where each one goes. Keeps
 * what was put: use it in a component with a `key` per question.
 */
export function useSequenceBoard({
  cards,
  places,
  disabled = false,
  reusable = false,
  fixed,
  answer,
  onReady,
  renderWord = (word) => word,
  cardsLabel,
  drawn = false,
  given,
  wrap,
  rightPlaces,
  captions,
  filled,
}: {
  /** The words on the cards, shuffled. */
  cards: readonly string[];
  /** How many places there are to fill. */
  places: number;
  disabled?: boolean;
  /** A bank of words: each card goes to as many places as needed, and none is ever used up. */
  reusable?: boolean;
  /**
   * T2 v2.0 (V5): a word already in a first place of its own, before the `places` to fill; it
   * cannot be taken out, and after the answer it is neither ✓ nor ✗ (it is not graded).
   */
  fixed?: string | undefined;
  /** The right word of each place, once graded: it shows under each one missed. */
  answer?: readonly string[] | undefined;
  /** The position of the card in each place, in order. */
  onReady: (order: number[]) => void;
  /** T1 v2.0 (DO): how a word shows, wherever it is (an arrow beside it); the word alone without it. */
  renderWord?: ((word: string) => ReactNode) | undefined;
  /** What the cards are, for screen readers ("Nomes para escolher" without it). */
  cardsLabel?: string | undefined;
  /** T5: the words show as drawings (figures), in taller places and cards. */
  drawn?: boolean;
  /**
   * T8: the whole row, a given word where it is fixed and `null` where a card goes (the given ones
   * anywhere: the first, the last, both). Then `places` is the number of `null`s and `fixed` is not used.
   */
  given?: readonly (string | null)[] | undefined;
  /** T8: at most this many places and cards on a line (a scale of 8 on a 360px phone). */
  wrap?: number | undefined;
  /**
   * T8 (EM61): whether each place is right, once graded, when more than one answer is right: the
   * places are marked by it and no word shows under them (`answer` is then one right example only).
   */
  rightPlaces?: readonly boolean[] | undefined;
  /** T11: a few words over each empty place, in order (the degrees it may hold). */
  captions?: readonly string[] | undefined;
  /**
   * The card each place starts with: a row to change, not to fill. As it comes it is never the answer,
   * so "Pronto" waits for a change.
   */
  filled?: readonly number[] | undefined;
}): {
  places: ReactNode;
  cards: ReactNode;
  /** T8 (EM25): puts a card in the first empty place, for a screen that draws its own cards. */
  choose: (card: number) => void;
  /** True while a card can still be put (a place is empty and nothing is locked). */
  canChoose: boolean;
  /** Every place is filled and nothing is locked: "Pronto" can send. */
  full: boolean;
  /** Sends the answer ("Pronto"). */
  send: () => void;
} {
  const { t } = useTranslation();
  // the card in each place
  const [put, setPut] = useState<readonly (number | undefined)[]>(() =>
    Array.from({ length: places }, (_, i) => filled?.[i]),
  );
  const locked = disabled || Boolean(answer);
  const order = put.filter((card) => card !== undefined);
  const next = put.indexOf(undefined);
  const set = (place: number, card: number | undefined) => setPut(put.map((c, i) => (i === place ? card : c)));

  // the row: the given words where they are fixed, `null` where a card goes
  const layout: readonly (string | null)[] = given ?? [
    ...(fixed === undefined ? [] : [fixed]),
    ...Array.from({ length: places }, () => null),
  ];
  // the empty place each position of the row is (undefined for a given word)
  const placeAt = layout.map((word, i) =>
    word === null ? layout.slice(0, i).filter((w) => w === null).length : undefined,
  );
  const isRight = (i: number) => (rightPlaces ? rightPlaces[i] === true : cards[put[i] ?? -1] === answer?.[i]);
  // a word shows under a place missed only when one answer is right (never with `rightPlaces`)
  const missed = !rightPlaces && answer?.some((_, i) => !isRight(i));
  const columns = (count: number) => ({
    gridTemplateColumns: `repeat(${Math.min(count, wrap ?? count)}, minmax(0, 1fr))`,
  });
  const height = HEIGHT[drawn ? 'drawn' : 'word'];
  const placeClass = `${PLACE} ${height.place}`;

  const row = (
    <ol aria-label={t('sequence.places')} className="grid gap-2" style={columns(layout.length)}>
      {layout.map((fixedWord, position) => {
        const number = position + 1;
        const i = placeAt[position];
        const caption = captions && (
          <span className="text-center text-lg leading-6 font-bold text-texto-secundario">
            {i === undefined ? '\u00a0' : captions[i]}
          </span>
        );
        if (i === undefined)
          return (
            <li key={position} className="flex flex-col gap-1.5" data-given>
              {caption}
              {/* looks like a place already filled, not like a card to tap */}
              <span className={`${placeClass} border-2 border-primaria bg-item-ativo text-texto`}>
                <span aria-hidden="true">{renderWord(fixedWord ?? '')}</span>
                <span className="sr-only">{t('sequence.givenPlace', { word: fixedWord ?? '', number })}</span>
              </span>
              {/* under it, only its room: the row keeps one height */}
              {missed && <span className={`${placeClass} invisible`} aria-hidden="true" />}
            </li>
          );
        const card = put[i];
        const word = card === undefined ? undefined : cards[card]!;
        if (answer) {
          const right = isRight(i);
          return (
            <li key={position} className="flex flex-col gap-1.5" data-result={right ? 'correct' : 'wrong'}>
              {caption}
              <span
                className={`${placeClass} ${right ? 'bg-acerto text-texto-sobre-acerto' : 'bg-erro text-texto-sobre-erro'}`}
              >
                {renderWord(word ?? '')}
                <Icon name={right ? 'check' : 'cross'} size={18} />
                <span className="sr-only">{t(right ? 'sequence.right' : 'sequence.wrong')}</span>
              </span>
              {missed && (
                <span
                  // under a right name, only its room: the row keeps one height
                  className={`${placeClass} border-2 ${right ? 'invisible' : 'border-acerto bg-fundo text-texto'}`}
                  aria-hidden={right}
                >
                  <span className="sr-only">{t('sequence.was')}</span>
                  {renderWord(answer[i]!)}
                </span>
              )}
            </li>
          );
        }
        return (
          <li key={position} className={captions ? 'flex flex-col gap-1.5' : undefined}>
            {caption}
            {word === undefined ? (
              <span
                className={`${placeClass} bg-fundo ${i === next ? 'border-[3px] border-destaque' : 'border-2 border-dashed border-vazio-borda'}`}
              >
                <span className="sr-only">{t('sequence.empty', { number })}</span>
              </span>
            ) : (
              <button
                type="button"
                aria-label={t('sequence.filled', { number, word })}
                disabled={locked}
                onClick={() => set(i, undefined)}
                className={`${placeClass} border-2 border-primaria bg-item-ativo text-texto transition-transform enabled:active:scale-[0.97]`}
              >
                {renderWord(word)}
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );

  const controls = !answer && (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        aria-label={cardsLabel ?? t('sequence.cards')}
        className="grid gap-2"
        style={columns(reusable ? Math.min(4, cards.length) : cards.length)}
      >
        {cards.map((word, card) => {
          const used = !reusable && put.includes(card);
          return (
            <button
              key={card}
              type="button"
              disabled={locked || used || next < 0}
              onClick={() => set(next, card)}
              className={[
                `flex ${height.card} items-center justify-center rounded-xl border-2 text-2xl leading-7 font-extrabold transition-transform enabled:active:scale-[0.97]`,
                // the card left its room empty, where it goes back to
                used
                  ? 'border-dashed border-borda text-transparent'
                  : 'border-borda bg-superficie text-texto enabled:hover:border-primaria',
              ].join(' ')}
            >
              {renderWord(word)}
            </button>
          );
        })}
      </div>
      <Button fullWidth disabled={locked || order.length < places} onClick={() => onReady(order)}>
        {t('sequence.ready')}
      </Button>
    </div>
  );
  const canChoose = !locked && next >= 0;
  const untouched = filled !== undefined && filled.every((card, i) => put[i] === card);
  const full = !locked && order.length === places && !untouched;
  return {
    places: row,
    cards: controls,
    choose: (card) => {
      if (canChoose) set(next, card);
    },
    canChoose,
    full,
    send: () => {
      if (full) onReady(order);
    },
  };
}
