import type { ReactNode } from 'react';

/** One choice in a row of choices, on or off: as big as a finger, and small enough for three in a row. */
export function OptionButton({
  selected,
  onClick,
  children,
  detail,
  label,
  muted = false,
  disabled = false,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  /** A second line, under the first: what this choice gives. */
  detail?: string;
  /** What a screen reader says, when the text is short or has signs. */
  label?: string;
  /** Looks put away, and still answers a tap, to say why. */
  muted?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={[
        'min-h-toque-min rounded-xl border-2 px-1 text-base font-bold transition-colors',
        selected
          ? 'border-primaria bg-primaria text-texto-sobre-primaria'
          : disabled
            ? 'cursor-not-allowed border-borda bg-superficie text-texto-desabilitado'
            : muted
              ? 'border-borda border-dashed bg-superficie text-texto-secundario hover:border-primaria'
              : 'border-borda bg-fundo text-texto hover:border-primaria',
      ].join(' ')}
    >
      {children}
      {detail !== undefined && <span className="block pb-1 leading-5 font-medium">{detail}</span>}
    </button>
  );
}
