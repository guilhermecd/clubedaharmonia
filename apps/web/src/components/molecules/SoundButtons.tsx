import { useTranslation } from 'react-i18next';
import { useListen } from '../../settings/sound-notice';
import { Icon } from '../atoms';

/**
 * The sounds of a listen question. One sound: a big round button ("Ouvir de novo"). Two or
 * three: a button per sound ("Som 1", "Som 2", "Som 3"). The one playing is marked, and any
 * can be played again.
 */
export function SoundButtons({
  count,
  playing,
  onPlay,
  reference = false,
}: {
  count: number;
  /** T1 v2.0 (BR): the first sound is "Referência"; the others count from 1 after it. */
  reference?: boolean | undefined;
  /** The sound playing now, if any. */
  playing?: number | undefined;
  onPlay: (index: number) => void;
}) {
  const { t } = useTranslation();
  const listen = useListen();
  if (count === 1) {
    return (
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => listen(() => onPlay(0))}
          aria-label={t('listen.listenAgain')}
          aria-pressed={playing === 0}
          className={[
            'flex size-[88px] items-center justify-center rounded-full bg-primaria text-texto-sobre-primaria transition-transform active:scale-95',
            playing === 0 ? 'ring-4 ring-destaque ring-offset-2 ring-offset-fundo' : '',
          ].join(' ')}
        >
          <Icon name="speaker" size={40} />
        </button>
        <span className="text-base font-semibold text-texto-secundario">{t('listen.hint.one')}</span>
      </div>
    );
  }
  const button = (i: number) => (
    <button
      key={i}
      type="button"
      onClick={() => listen(() => onPlay(i))}
      aria-label={
        reference && i === 0 ? t('listen.playReference') : t('listen.playSound', { number: reference ? i : i + 1 })
      }
      aria-pressed={playing === i}
      className={[
        'flex h-16 max-w-40 flex-1 items-center justify-center gap-2 rounded-2xl text-lg font-extrabold transition-[transform,background-color] active:scale-95',
        playing === i
          ? 'bg-primaria text-texto-sobre-primaria ring-4 ring-destaque ring-offset-2 ring-offset-fundo'
          : 'border-2 border-primaria bg-fundo text-primaria',
      ].join(' ')}
    >
      <Icon name="speaker" size={26} />
      {reference && i === 0 ? t('listen.referenceSound') : t('listen.sound', { number: reference ? i : i + 1 })}
    </button>
  );
  const all = Array.from({ length: count }, (_, i) => i);
  return (
    <div className="flex flex-col items-center gap-2">
      {/* T1 v2.0 (BR): the reference on its own line, above the two to compare */}
      {reference && <div className="flex w-full justify-center">{button(0)}</div>}
      <div className="flex w-full justify-center gap-3">{(reference ? all.slice(1) : all).map(button)}</div>
      <span className="text-base font-semibold text-texto-secundario">{t('listen.hint.many')}</span>
    </div>
  );
}
