import type { ReactNode } from 'react';

/** One choice in a row of choices, on or off: as big as a finger, and small enough for three in a row. */
export function OptionButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={[
        'min-h-toque-min rounded-xl border-2 px-1 text-base font-bold transition-colors',
        selected
          ? 'border-primaria bg-primaria text-texto-sobre-primaria'
          : 'border-borda bg-fundo text-texto hover:border-primaria',
      ].join(' ')}
    >
      {children}
    </button>
  );
}
