/**
 * One choice of a group, as a card: a radio button with a name and a line under it (a game of
 * the Treino livre, a level to try). `size="small"` is the teacher panel's (16px name).
 */
export function RadioCard({
  group,
  title,
  line,
  checked,
  disabled = false,
  value,
  size = 'large',
  onChoose,
}: {
  /** The `name` of the radio group. */
  group: string;
  title: string;
  line?: string | undefined;
  checked: boolean;
  disabled?: boolean;
  value?: string | number;
  size?: 'large' | 'small';
  onChoose?: () => void;
}) {
  const large = size === 'large';
  return (
    <label
      className={[
        'grid grid-cols-[auto_1fr] items-center gap-x-3 rounded-2xl border-2 px-4',
        large ? 'min-h-toque-min py-3' : 'min-h-15 py-1.5',
        checked ? 'border-primaria bg-superficie' : 'border-borda',
        disabled ? 'cursor-not-allowed border-transparent bg-superficie' : 'cursor-pointer',
      ].join(' ')}
    >
      <input
        type="radio"
        name={group}
        value={value}
        className="row-span-2 size-5 accent-primaria"
        checked={checked}
        disabled={disabled}
        onChange={onChoose}
      />
      <span
        className={[
          'col-start-2 font-bold',
          large ? 'text-lg leading-7' : 'text-base leading-6',
          disabled ? 'text-texto-secundario' : '',
        ].join(' ')}
      >
        {title}
      </span>
      <span className="col-start-2 text-base leading-6 text-texto-secundario">{line}</span>
    </label>
  );
}
