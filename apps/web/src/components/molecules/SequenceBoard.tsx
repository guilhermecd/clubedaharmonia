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
}): { places: ReactNode; cards: ReactNode } {
  const { t } = useTranslation();
  // the card in each place
  const [put, setPut] = useState<readonly (number | undefined)[]>(() =>
    Array.from({ length: places }, () => undefined),
  );
  const locked = disabled || Boolean(answer);
  const order = put.filter((card) => card !== undefined);
  const next = put.indexOf(undefined);
  const set = (place: number, card: number | undefined) => setPut(put.map((c, i) => (i === place ? card : c)));

  const missed = answer?.some((word, i) => cards[put[i] ?? -1] !== word);
  const columns = (count: number) => ({ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` });
  const shift = fixed === undefined ? 0 : 1;
  const height = HEIGHT[drawn ? 'drawn' : 'word'];
  const placeClass = `${PLACE} ${height.place}`;

  const row = (
    <ol aria-label={t('sequence.places')} className="grid gap-2" style={columns(places + shift)}>
      {fixed !== undefined && (
        <li className="flex flex-col gap-1.5" data-given>
          {/* looks like a place already filled, not like a card to tap */}
          <span className={`${placeClass} border-2 border-primaria bg-item-ativo text-texto`}>
            <span aria-hidden="true">{fixed}</span>
            <span className="sr-only">{t('sequence.givenPlace', { word: fixed })}</span>
          </span>
          {/* under it, only its room: the row keeps one height */}
          {missed && <span className={`${placeClass} invisible`} aria-hidden="true" />}
        </li>
      )}
      {put.map((card, i) => {
        const word = card === undefined ? undefined : cards[card]!;
        const number = i + 1 + shift;
        if (answer) {
          const right = word === answer[i];
          return (
            <li key={i} className="flex flex-col gap-1.5" data-result={right ? 'correct' : 'wrong'}>
              <span
                className={`${placeClass} ${right ? 'bg-acerto text-texto-sobre-acerto' : 'bg-fora text-texto-sobre-fora'}`}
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
          <li key={i}>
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
        style={columns(reusable ? 4 : cards.length)}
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
  return { places: row, cards: controls };
}
