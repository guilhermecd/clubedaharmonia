import { useListen } from '../../settings/sound-notice';
import { Icon } from './Icon';

/**
 * Plays the sound of the question.
 * - round: big 88px button, the stimulus of "Ouça e responda".
 * - inline: small button with icon (and the word on computers), used in the feedback panel.
 */
export function ListenButton({
  label,
  onListen,
  variant = 'inline',
  playing = false,
  showLabel = false,
  className = '',
}: {
  /** Accessible name, such as "Ouvir a nota". */
  label: string;
  onListen: () => void;
  variant?: 'round' | 'inline';
  /** Shows a light ring while the sound plays (no blinking). */
  playing?: boolean;
  /** Text shown next to the icon on computers (inline variant). */
  showLabel?: string | false;
  className?: string;
}) {
  const listen = useListen();
  if (variant === 'round') {
    return (
      <button
        type="button"
        aria-label={label}
        onClick={() => listen(onListen)}
        className={[
          'flex size-botao-ouvir items-center justify-center rounded-full bg-primaria text-texto-sobre-primaria hover:bg-primaria-hover',
          playing ? 'ring-4 ring-borda ring-offset-2 ring-offset-fundo' : '',
          className,
        ].join(' ')}
      >
        <Icon name="speaker" size={40} />
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => listen(onListen)}
      className={`flex min-h-toque-min min-w-toque-min items-center justify-center gap-2 rounded-xl px-3 text-lg font-bold text-link hover:bg-superficie ${className}`}
    >
      <Icon name="speaker" size={22} />
      {showLabel && <span className="hidden md:inline">{showLabel}</span>}
    </button>
  );
}
